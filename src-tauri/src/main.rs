#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod auth;
mod cache;
mod config;
mod gallery;
mod library;
mod net;
#[cfg(test)]
mod tests;

use auth::{BrowserSyncInfo, SyncServerState};
use cache::{CacheStats, ImageCacheEngine};
use config::{AppSettings, ConfigStore, SessionSummary};
use gallery::{
    Catalog, Detail, Gallery, ImageLimits, PRIVATE, PUBLIC, gallery_url, parse_gallery_id_token,
    site_url,
};
use library::{DownloadItem, DownloadManager, Entry, Library};
use net::{ExProbeResult, Network};
use std::{collections::HashMap, path::PathBuf, sync::Arc};
use tauri::{AppHandle, Emitter, Manager, State, Theme, WindowEvent};
use url::Url;

#[cfg(target_os = "windows")]
mod win_chrome {
    use core::ffi::c_void;

    #[link(name = "dwmapi")]
    unsafe extern "system" {
        fn DwmSetWindowAttribute(
            hwnd: *mut c_void,
            dw_attribute: u32,
            pv_attribute: *const c_void,
            cb_attribute: u32,
        ) -> i32;
    }

    const DWMWA_USE_IMMERSIVE_DARK_MODE: u32 = 20;
    const DWMWA_CAPTION_COLOR: u32 = 35;
    const DWMWA_TEXT_COLOR: u32 = 36;

    pub fn apply(window: &tauri::WebviewWindow, dark: bool, reader_active: bool) {
        let Ok(hwnd) = window.hwnd() else { return };
        let raw_hwnd = hwnd.0 as *mut c_void;
        let effective_dark = dark || reader_active;
        let dark_flag: u32 = if effective_dark { 1 } else { 0 };
        // Win32 COLORREF is 0x00BBGGRR:
        // Reader: #0a0b0e -> 0x000E0B0A
        // Dark:   #101216 -> 0x00161210
        // Light:  #f4f5f8 -> 0x00F8F5F4
        let caption_color: u32 = if reader_active {
            0x000E_0B0A
        } else if dark {
            0x0016_1210
        } else {
            0x00F8_F5F4
        };
        // Match caption text color to caption background so the top-left titlebar shows
        // ONLY the clean app icon (while keeping "EhViewer Desktop" intact in Taskbar/Alt+Tab).
        let text_color: u32 = caption_color;

        unsafe {
            let _ = DwmSetWindowAttribute(
                raw_hwnd,
                DWMWA_USE_IMMERSIVE_DARK_MODE,
                (&dark_flag as *const u32).cast(),
                std::mem::size_of::<u32>() as u32,
            );
            let _ = DwmSetWindowAttribute(
                raw_hwnd,
                DWMWA_CAPTION_COLOR,
                (&caption_color as *const u32).cast(),
                std::mem::size_of::<u32>() as u32,
            );
            let _ = DwmSetWindowAttribute(
                raw_hwnd,
                DWMWA_TEXT_COLOR,
                (&text_color as *const u32).cast(),
                std::mem::size_of::<u32>() as u32,
            );
        }
    }
}

fn apply_window_theme(app: &AppHandle, theme_pref: &str, reader_active: bool) {
    let Some(win) = app.get_webview_window("main") else {
        return;
    };
    let tauri_theme = if reader_active {
        Some(Theme::Dark)
    } else {
        match theme_pref {
            "light" => Some(Theme::Light),
            "dark" => Some(Theme::Dark),
            _ => None, // Follow OS system theme
        }
    };
    let _ = win.set_theme(tauri_theme);
    let is_dark = match tauri_theme {
        Some(Theme::Dark) => true,
        Some(Theme::Light) => false,
        None => matches!(win.theme().unwrap_or(Theme::Dark), Theme::Dark),
        _ => true,
    };
    #[cfg(target_os = "windows")]
    win_chrome::apply(&win, is_dark, reader_active);
    if !reader_active && theme_pref == "system" {
        let _ = app.emit("os-theme-changed", if is_dark { "dark" } else { "light" });
    }
}

struct AppState {
    data_dir: PathBuf,
    config: Arc<ConfigStore>,
    network: Arc<Network>,
    cache: Arc<ImageCacheEngine>,
    library: Arc<Library>,
    downloads: Arc<DownloadManager>,
    sync_server: Arc<SyncServerState>,
}

fn checked_gallery(url: &str) -> Result<Url, String> {
    Url::parse(url).ok().and_then(gallery_url).ok_or_else(|| {
        "请输入有效的 E-Hentai 或 ExHentai 画廊地址，例如 https://e-hentai.org/g/123456/abcdef1234/。"
            .into()
    })
}

#[tauri::command]
async fn catalog(
    state: State<'_, AppState>,
    site: String,
    feed: Option<String>,
    query: String,
    cats: Option<u32>,
    cursor: Option<String>,
) -> Result<Catalog, String> {
    let host = match site.as_str() {
        "public" => PUBLIC,
        "private" => PRIVATE,
        _ => return Err("未知的站点。".into()),
    };

    let mut base = if let Some(cursor_str) = cursor.filter(|s| !s.is_empty()) {
        let mut parsed = Url::parse(&cursor_str)
            .ok()
            .filter(|u| site_url(u) && u.host_str() == Some(host))
            .ok_or("无效的分页链接。")?;
        parsed.set_fragment(None);
        parsed
    } else {
        let path = match feed.as_deref().unwrap_or("front") {
            "popular" => "/popular",
            "watched" => "/watched",
            "favorites" => "/favorites.php",
            _ => "/",
        };
        let mut u = Url::parse(&format!("https://{host}{path}")).expect("static url");
        if let Some(mask) = cats.filter(|&m| m > 0) {
            if path == "/" || path == "/watched" {
                u.query_pairs_mut().append_pair("f_cats", &mask.to_string());
            }
        }
        if !query.trim().is_empty() {
            u.query_pairs_mut().append_pair("f_search", query.trim());
        }
        u
    };

    // Request compact/extended view consistently (avoid minimal mode missing covers)
    if base.path() == "/" && !base.query_pairs().any(|(k, _)| k == "inline_set") {
        // Keep user's default layout unless empty
        let _ = &mut base;
    }

    let document = state.network.html(base.clone()).await?;
    gallery::parse_catalog(&base, &document)
}

#[tauri::command]
async fn detail(
    state: State<'_, AppState>,
    url: String,
    overview_page: Option<usize>,
) -> Result<Detail, String> {
    let base = checked_gallery(&url)?;
    let p = overview_page.unwrap_or(0);
    let mut fetch_url = base.clone();
    if p > 0 {
        fetch_url.query_pairs_mut().append_pair("p", &p.to_string());
    }
    let document = state.network.html(fetch_url).await?;
    let parsed = gallery::parse_detail(&base, &document, p)?;
    state.cache.seed_detail(&parsed).await;

    // Immediately pre-warm the first 4 pages (or resume page + next 3) in background
    // while the user glances at the gallery detail page!
    if p == 0 && parsed.total > 0 {
        let resume_page = state
            .library
            .list()
            .ok()
            .and_then(|list| {
                list.into_iter()
                    .find(|e| e.gallery.url == parsed.gallery.url)
                    .map(|e| e.page)
            })
            .filter(|&pg| pg >= 1 && pg <= parsed.total)
            .unwrap_or(1);
        state
            .cache
            .prewarm_gallery(parsed.gallery.url.clone(), resume_page, parsed.total);
    }

    Ok(parsed)
}

#[tauri::command]
async fn prefetch_pages(
    state: State<'_, AppState>,
    url: String,
    page: usize,
    total: usize,
) -> Result<(), String> {
    let base = checked_gallery(&url)?;
    state
        .cache
        .prefetch_around(base.into(), page, total);
    Ok(())
}

#[tauri::command]
fn cached_pages(state: State<'_, AppState>, url: String, total: usize) -> Result<Vec<usize>, String> {
    let base = checked_gallery(&url)?;
    let (gid, _) = parse_gallery_id_token(&base).ok_or("无效的画廊地址")?;
    Ok(state.cache.cached_pages_list(gid, total))
}

#[tauri::command]
fn get_session(state: State<'_, AppState>) -> SessionSummary {
    state.config.get_session().public_summary()
}

#[tauri::command]
fn open_external(url: String) -> Result<(), String> {
    auth::open_in_default_browser(&url)
}

#[tauri::command]
async fn start_browser_sync(
    app: AppHandle,
    state: State<'_, AppState>,
    open_browser: Option<bool>,
) -> Result<BrowserSyncInfo, String> {
    auth::start_browser_sync_server(
        app,
        state.config.clone(),
        state.network.clone(),
        state.sync_server.clone(),
        open_browser.unwrap_or(true),
    )
    .await
}

#[tauri::command]
fn stop_browser_sync(state: State<'_, AppState>) {
    state.sync_server.stop();
}

#[tauri::command]
async fn open_login(
    app: AppHandle,
    state: State<'_, AppState>,
    clear_existing: Option<bool>,
) -> Result<(), String> {
    auth::open_login_window(
        app,
        state.config.clone(),
        state.network.clone(),
        state.data_dir.clone(),
        clear_existing.unwrap_or(false),
    )
    .await
}

#[tauri::command]
async fn refresh_igneous(
    state: State<'_, AppState>,
) -> Result<(SessionSummary, ExProbeResult), String> {
    auth::refresh_ex_igneous(&state.config, &state.network).await
}

#[tauri::command]
async fn import_cookies(
    state: State<'_, AppState>,
    raw_cookie: Option<String>,
    member_id: Option<String>,
    pass_hash: Option<String>,
    igneous: Option<String>,
) -> Result<SessionSummary, String> {
    auth::import_cookies(
        &state.config,
        &state.network,
        raw_cookie,
        member_id,
        pass_hash,
        igneous,
    )
    .await
}

#[tauri::command]
fn logout(state: State<'_, AppState>) -> Result<SessionSummary, String> {
    state.config.clear_session()?;
    Ok(state.config.get_session().public_summary())
}

#[tauri::command]
async fn get_image_limits(state: State<'_, AppState>) -> Result<Option<ImageLimits>, String> {
    let url = Url::parse("https://e-hentai.org/home.php").expect("static url");
    let html = state.network.html(url).await?;
    Ok(gallery::parse_home_limits(&html))
}

#[tauri::command]
fn get_settings(state: State<'_, AppState>) -> AppSettings {
    state.config.get_settings()
}

#[tauri::command]
fn save_settings(
    app: AppHandle,
    state: State<'_, AppState>,
    settings: AppSettings,
) -> Result<AppSettings, String> {
    let old_proxy = state.config.get_settings().proxy_url;
    let saved = state.config.save_settings(settings)?;
    if saved.proxy_url != old_proxy {
        state.network.rebuild_client()?;
    }
    apply_window_theme(&app, &saved.theme, false);
    Ok(saved)
}

#[tauri::command]
fn sync_reader_chrome(app: AppHandle, state: State<'_, AppState>, reader_active: bool) {
    let theme_pref = state.config.get_settings().theme;
    apply_window_theme(&app, &theme_pref, reader_active);
}

#[tauri::command]
fn cache_stats(state: State<'_, AppState>) -> CacheStats {
    state.cache.stats()
}

#[tauri::command]
fn clear_cache(state: State<'_, AppState>) -> Result<CacheStats, String> {
    state.cache.clear_cache()?;
    Ok(state.cache.stats())
}

#[tauri::command]
fn library_list(state: State<'_, AppState>) -> Result<Vec<Entry>, String> {
    state.library.list()
}

#[tauri::command]
fn library_update(
    state: State<'_, AppState>,
    gallery: Gallery,
    favorite: Option<bool>,
    page: Option<usize>,
    total: Option<usize>,
) -> Result<Entry, String> {
    state.library.update(gallery, favorite, page, total)
}

#[tauri::command]
fn library_remove_history(state: State<'_, AppState>, url: String) -> Result<(), String> {
    state.library.remove_history(&url)
}

#[tauri::command]
fn download_list(state: State<'_, AppState>) -> Vec<DownloadItem> {
    state.downloads.list()
}

#[tauri::command]
fn download_start(
    app: AppHandle,
    state: State<'_, AppState>,
    gallery: Gallery,
    total: usize,
) -> Result<DownloadItem, String> {
    state
        .downloads
        .start_download(app, state.cache.clone(), gallery, total)
}

#[tauri::command]
fn download_pause(app: AppHandle, state: State<'_, AppState>, gid: u64) -> Result<(), String> {
    state.downloads.pause(&app, gid)
}

#[tauri::command]
fn download_delete(app: AppHandle, state: State<'_, AppState>, gid: u64) -> Result<(), String> {
    state.downloads.delete(&app, gid)
}

fn parse_query_map(uri: &http::Uri) -> HashMap<String, String> {
    let Some(q) = uri.query() else {
        return HashMap::new();
    };
    url::form_urlencoded::parse(q.as_bytes())
        .map(|(k, v)| (k.into_owned(), v.into_owned()))
        .collect()
}

fn error_response(status: u16, msg: &str) -> http::Response<Vec<u8>> {
    http::Response::builder()
        .status(status)
        .header("Content-Type", "text/plain; charset=utf-8")
        .header("Access-Control-Allow-Origin", "*")
        .body(msg.as_bytes().to_vec())
        .unwrap()
}

fn image_response(bytes: Vec<u8>, mime: &str, cache_max_age: u32) -> http::Response<Vec<u8>> {
    http::Response::builder()
        .status(200)
        .header("Content-Type", mime)
        .header("Access-Control-Allow-Origin", "*")
        .header(
            "Cache-Control",
            if cache_max_age > 0 {
                format!("public, max-age={cache_max_age}")
            } else {
                "no-cache".to_string()
            },
        )
        .body(bytes)
        .unwrap()
}

fn main() {
    tauri::Builder::default()
        .register_asynchronous_uri_scheme_protocol("ehimg", |ctx, request, responder| {
            let app = ctx.app_handle().clone();
            let uri = request.uri().clone();
            let path = uri.path().to_string();
            let params = parse_query_map(&uri);

            tauri::async_runtime::spawn(async move {
                let state = app.state::<AppState>();
                let cache = state.cache.clone();

                match path.as_str() {
                    "/thumb" => {
                        let Some(thumb_url) = params.get("url") else {
                            responder.respond(error_response(400, "missing url"));
                            return;
                        };
                        let referer = params.get("ref").map(|s| s.as_str());
                        match cache.get_thumbnail(thumb_url, referer).await {
                            Ok(img) => {
                                responder.respond(image_response(
                                    img.bytes.as_ref().clone(),
                                    &img.mime,
                                    86400,
                                ));
                            }
                            Err(err) => responder.respond(error_response(502, &err)),
                        }
                    }
                    "/page" => {
                        let Some(gurl) = params.get("url") else {
                            responder.respond(error_response(400, "missing gallery url"));
                            return;
                        };
                        let page: usize = params
                            .get("index")
                            .and_then(|s| s.parse().ok())
                            .unwrap_or(0);
                        let force_reload = params.get("reload").is_some_and(|v| v == "1");
                        let total: usize = params
                            .get("total")
                            .and_then(|s| s.parse().ok())
                            .unwrap_or(0);

                        if page == 0 {
                            responder.respond(error_response(400, "invalid page index"));
                            return;
                        }

                        // Kick off background lookahead prefetching immediately!
                        if total > 0 {
                            cache.prefetch_around(gurl.clone(), page, total);
                        }

                        match cache.get_page(gurl, page, force_reload, false).await {
                            Ok(img) => {
                                responder.respond(image_response(
                                    img.bytes.as_ref().clone(),
                                    &img.mime,
                                    if force_reload { 0 } else { 86400 },
                                ));
                            }
                            Err(err) => responder.respond(error_response(502, &err)),
                        }
                    }
                    _ => responder.respond(error_response(404, "unknown ehimg route")),
                }
            });
        })
        .setup(|app| {
            let data_dir = app.path().app_local_data_dir()?;
            let config = Arc::new(
                ConfigStore::open(&data_dir).map_err(std::io::Error::other)?,
            );
            let network = Arc::new(
                Network::new(config.clone()).map_err(std::io::Error::other)?,
            );
            let cache = Arc::new(
                ImageCacheEngine::new(&data_dir, network.clone(), config.clone())
                    .map_err(std::io::Error::other)?,
            );
            let library = Arc::new(
                Library::open(data_dir.join("library.json")).map_err(std::io::Error::other)?,
            );
            let downloads = Arc::new(
                DownloadManager::open(&data_dir).map_err(std::io::Error::other)?,
            );

            // Background cache pruning on startup
            let cache_for_prune = cache.clone();
            tauri::async_runtime::spawn(async move {
                cache_for_prune.prune_disk_cache_if_needed();
            });

            let initial_theme = config.get_settings().theme;
            let config_for_theme = config.clone();
            let app_handle = app.handle().clone();

            app.manage(AppState {
                data_dir,
                config,
                network,
                cache,
                library,
                downloads,
                sync_server: Arc::new(SyncServerState::default()),
            });

            apply_window_theme(&app_handle, &initial_theme, false);
            if let Some(main_win) = app.get_webview_window("main") {
                let win_clone = main_win.clone();
                let handle_clone = app_handle.clone();
                main_win.on_window_event(move |event| {
                    if let WindowEvent::ThemeChanged(new_theme) = event {
                        let resolved = if matches!(new_theme, Theme::Dark) {
                            "dark"
                        } else {
                            "light"
                        };
                        if config_for_theme.get_settings().theme == "system" {
                            #[cfg(target_os = "windows")]
                            win_chrome::apply(&win_clone, resolved == "dark", false);
                        }
                        let _ = handle_clone.emit("os-theme-changed", resolved);
                    }
                });
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            catalog,
            detail,
            prefetch_pages,
            cached_pages,
            get_session,
            open_external,
            start_browser_sync,
            stop_browser_sync,
            open_login,
            refresh_igneous,
            import_cookies,
            logout,
            get_image_limits,
            get_settings,
            save_settings,
            sync_reader_chrome,
            cache_stats,
            clear_cache,
            library_list,
            library_update,
            library_remove_history,
            download_list,
            download_start,
            download_pause,
            download_delete,
        ])
        .run(tauri::generate_context!())
        .expect("failed to run EhViewer Desktop");
}
