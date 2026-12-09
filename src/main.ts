import { listen } from '@tauri-apps/api/event';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { api, pageSrc, thumbSrc } from './api';
import {
  EH_CATEGORIES,
  type AppSettings,
  type BrowserSyncInfo,
  type CacheStats,
  type Catalog,
  type Detail,
  type DownloadItem,
  type Entry,
  type Gallery,
  type PreviewItem,
  type Section,
  type SessionSummary,
  type Site,
  type View,
} from './types';
import './style.css';

const app = document.querySelector<HTMLDivElement>('#app')!;

const DISCOVER_ITEMS: Array<{ id: Section; label: string; icon: string }> = [
  { id: 'front', label: '首页画廊', icon: 'grid' },
  { id: 'popular', label: '热门排行', icon: 'flame' },
  { id: 'watched', label: '关注列表', icon: 'eye' },
];

const LIBRARY_ITEMS: Array<{ id: Section; label: string; icon: string }> = [
  { id: 'favorites', label: '我的收藏', icon: 'bookmark' },
  { id: 'downloads', label: '离线下载', icon: 'download' },
  { id: 'history', label: '阅读历史', icon: 'clock' },
];

// Unified 1.65px SF-Symbol-inspired vector icon set
const ICONS: Record<string, string> = {
  sidebar: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/>',
  flame: '<path d="M12 2.5c.6 4-3 6-3 9.7a5 5 0 0 0 10 0c0-3.1-1.9-5.3-3.1-6.8-.2 1.7-1.4 2.9-2.5 3.1.2-1.9-.1-4.3-1.4-6Z"/>',
  eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>',
  cloud: '<path d="M17.5 18.5H8.8a5.8 5.8 0 1 1 5.6-7.3h1.9a3.7 3.7 0 0 1 1.2 7.3Z"/>',
  bookmark: '<path d="M6.5 4.5h11v15.5l-5.5-3.8-5.5 3.8V4.5Z"/>',
  download: '<path d="M12 3.5v11.5m0 0-3.8-3.8M12 15l3.8-3.8M4.5 16.5v2a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-2"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v4.8l3 1.8"/>',
  sliders: '<path d="M4 7.5h16M4 16.5h16"/><circle cx="9" cy="7.5" r="2.1" fill="var(--canvas)"/><circle cx="15" cy="16.5" r="2.1" fill="var(--canvas)"/>',
  search: '<circle cx="10.5" cy="10.5" r="5.8"/><path d="m15 15 4.8 4.8"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  left: '<path d="m14.5 6.5-5.5 5.5 5.5 5.5"/>',
  right: '<path d="m9.5 6.5 5.5 5.5-5.5 5.5"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.7L20 8.5m0-4.5v4.5h-4.5"/>',
  book: '<path d="M4.5 19A2.5 2.5 0 0 1 7 16.5h12.5"/><path d="M7 3h12.5v18H7a2.5 2.5 0 0 1-2.5-2.5v-13A2.5 2.5 0 0 1 7 3Z"/>',
  expand: '<path d="M8.5 3.5H3.5v5m12-5h5v5m-17 7v5h5m12-5v5h-5"/>',
  lock: '<rect x="5.5" y="11" width="13" height="9.5" rx="2"/><path d="M8.5 11V7.5a3.5 3.5 0 0 1 7 0V11"/>',
  unlock: '<rect x="5.5" y="11" width="13" height="9.5" rx="2"/><path d="M8.5 11V7.5a3.5 3.5 0 0 1 6.7-1.3"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5a13 13 0 0 1 0 17M12 3.5a13 13 0 0 0 0 17"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  alert: '<circle cx="12" cy="12" r="8.5"/><path d="M12 8v4.5m0 3.2h.01"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  star: '<path d="m12 3.2 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.4 6.8 19.2l1-5.8-4.2-4.1 5.8-.8L12 3.2Z" fill="currentColor" stroke="none"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2m0 14.6v2.2M4.9 4.9l1.6 1.6m11 11 1.6 1.6M2.5 12h2.2m14.6 0h2.2M4.9 19.1l1.6-1.6m11-11 1.6-1.6"/>',
  moon: '<path d="M20.2 14.4A8.5 8.5 0 1 1 9.6 3.8a6.8 6.8 0 0 0 10.6 10.6Z"/>',
  monitor: '<rect x="3" y="4" width="18" height="12.5" rx="2"/><path d="M8.5 20h7M12 16.5V20"/>',
  eyeOff: '<path d="M3 3l18 18M10.6 10.6a2.8 2.8 0 0 0 3.8 3.8M9.9 5.3A9.7 9.7 0 0 1 12 5c6 0 9.5 7 9.5 7a17 17 0 0 1-3.3 4.3M6.2 6.8A16.8 16.8 0 0 0 2.5 12s3.5 7 9.5 7c1.4 0 2.7-.3 3.8-.8"/>',
  trash: '<path d="M4 7h16M9.5 7V5a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 14.5 5v2m-8 0 .8 11.5a2 2 0 0 0 2 1.8h5.4a2 2 0 0 0 2-1.8L17.5 7"/>',
  share: '<path d="M4 12v6.5A2 2 0 0 0 6 20.5h12a2 2 0 0 0 2-2V12M12 3.5v11.5m0-11.5-4 4m4-4 4 4"/>',
  archive: '<rect x="3.5" y="4" width="17" height="4.5" rx="1.2"/><path d="M5 8.5v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-10M10 13h4"/>',
  link: '<path d="M10.5 13.5a4.2 4.2 0 0 0 6 .3l2.3-2.3a4.2 4.2 0 0 0-6-6l-1.3 1.3M13.5 10.5a4.2 4.2 0 0 0-6-.3L5.2 12.5a4.2 4.2 0 0 0 6 6l1.3-1.3"/>',
  save: '<path d="M5 4.5h11.5L19.5 7.5V19a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 19V6A1.5 1.5 0 0 1 6 4.5Z"/><path d="M8 4.5v5h7v-5M8 20.5v-6h8v6"/>',
};

function icon(name: string, size = 16): string {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] ?? ''}</svg>`;
}

function esc(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[ch]!);
}

function errMsg(e: unknown): string {
  return typeof e === 'string' ? e : e instanceof Error ? e.message : '发生了未知错误。';
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function catColor(category: string): string {
  const found = EH_CATEGORIES.find((c) => c.key.toLowerCase() === category.toLowerCase());
  return found?.color ?? '#8e8e93';
}

function catLabel(category: string): string {
  const found = EH_CATEGORIES.find((c) => c.key.toLowerCase() === category.toLowerCase());
  return found ? found.label : category || '画廊';
}

// ---------- App State ----------
let section: Section = 'front';
let view: View = 'front';
let sidebarCollapsed = false;

let settings: AppSettings = {
  site: 'public',
  proxy_url: '',
  preload_count: 8,
  concurrency: 6,
  reader_mode: 'single',
  fit_mode: 'contain',
  theme: 'system',
  cache_limit_mb: 1024,
  mem_cache_mb: 96,
  meta_cache_minutes: 15,
};

let session: SessionSummary = {
  logged_in: false,
  member_id: '',
  has_pass_hash: false,
  has_igneous: false,
  igneous_preview: '',
  display_name: '',
  ex_status: 'none',
  ex_message: '',
};

let browserSync: BrowserSyncInfo | null = null;
let cacheStatsData: CacheStats = {
  disk_bytes: 0,
  disk_files: 0,
  memory_bytes: 0,
  memory_items: 0,
};
let excludedCats = new Set<number>();
let showScopeBar = false;

let query = '';
let cursor: string | null = null;
let catalog: Catalog | null = null;
let detail: Detail | null = null;
let detailUrl = '';
let loading = false;
let errorText = '';
let settingsNotice: { kind: 'ok' | 'warn' | 'error'; text: string } | null = null;
let statusMessage: string | null = null;
let statusTimer: number | null = null;
let armedDestructive: string | null = null;
let armedTimer: number | null = null;
let modalReturnFocusSelector: string | null = null;
let osTheme: 'light' | 'dark' = window.matchMedia('(prefers-color-scheme: dark)').matches
  ? 'dark'
  : 'light';
let lastViewKey = '';
let pendingProgress: { gallery: Gallery; page: number; total: number } | null = null;
let progressSaveTimer: number | null = null;
let hoverPrefetchTimer: number | null = null;
let skeletonTimer: number | null = null;
const prefetchedDetailUrls = new Set<string>();

function clearSkeletonTimer() {
  if (skeletonTimer !== null) {
    window.clearTimeout(skeletonTimer);
    skeletonTimer = null;
  }
}

let entries = new Map<string, Entry>();
let downloads = new Map<number, DownloadItem>();
let requestSeq = 0;
let savedScroll = 0;

// Reader state (in-place updates, never nuking DOM on page flips)
let readerPage = 1;
let readerHudHidden = false;
let readerFullscreen = false;
let readerCachedCount = 0;
let readerCacheTimer: number | null = null;
let webtoonObserver: IntersectionObserver | null = null;
const predecodedUrls = new Set<string>();
const pageReloadNonces = new Map<number, number>();
let progressQueue = Promise.resolve();

function clearStatusTimer() {
  if (statusTimer !== null) {
    window.clearTimeout(statusTimer);
    statusTimer = null;
  }
}

function scheduleStatusDismiss(ms = 4200) {
  clearStatusTimer();
  statusTimer = window.setTimeout(() => {
    dismissStatus();
  }, ms);
}

function showStatus(text: string) {
  statusMessage = text;
  renderStatusToast();
  scheduleStatusDismiss();
}

function dismissStatus() {
  clearStatusTimer();
  statusMessage = null;
  document.querySelector('.status-toast')?.remove();
}

function armDestructive(key: string) {
  armedDestructive = key;
  if (armedTimer !== null) window.clearTimeout(armedTimer);
  armedTimer = window.setTimeout(() => {
    armedDestructive = null;
    armedTimer = null;
    if (view !== 'reader') renderShell();
  }, 4000);
}

function clearArmedDestructive() {
  armedDestructive = null;
  if (armedTimer !== null) {
    window.clearTimeout(armedTimer);
    armedTimer = null;
  }
}

function renderStatusToast() {
  document.querySelector('.status-toast')?.remove();
  if (!statusMessage) return;
  const el = document.createElement('div');
  el.className = 'status-toast';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.setAttribute('aria-atomic', 'true');
  el.innerHTML = `<span>${esc(statusMessage)}</span><button type="button" class="status-toast-close" aria-label="关闭提示">${icon('close', 13)}</button>`;
  el.addEventListener('pointerenter', clearStatusTimer);
  el.addEventListener('focusin', clearStatusTimer);
  el.addEventListener('pointerleave', () => scheduleStatusDismiss(2500));
  el.addEventListener('focusout', () => scheduleStatusDismiss(2500));
  el.querySelector('button')?.addEventListener('click', dismissStatus);
  document.body.appendChild(el);
}

function isFeedSection(s: Section): boolean {
  return s === 'front' || s === 'popular' || s === 'watched' || s === 'cloud_favorites';
}

function feedParam(s: Section): string {
  if (s === 'popular') return 'popular';
  if (s === 'watched') return 'watched';
  if (s === 'cloud_favorites') return 'favorites';
  return 'front';
}

function currentViewTitle(): string {
  if (view === 'detail') return detail ? detail.gallery.title : '画廊详情';
  if (view === 'settings') return '账号与设置';
  const titles: Record<Section, string> = {
    front: query ? `搜索 · ${query}` : '首页画廊',
    popular: '热门排行',
    watched: '关注列表',
    cloud_favorites: '我的收藏',
    favorites: '我的收藏',
    downloads: '离线下载',
    history: '阅读历史',
    settings: '账号与设置',
  };
  return titles[section];
}

function syncWindowTitle() {
  // Keep static app name in Taskbar / Alt+Tab; caption bar text is hidden via DWM so top-left stays icon-only.
  try {
    void getCurrentWindow().setTitle('EhViewer Desktop');
  } catch {
    // ignore
  }
}

function excludedCatMask(): number {
  let mask = 0;
  for (const bit of excludedCats) mask |= bit;
  return mask;
}

// ---------- Data Loaders (Zero-flicker deferred skeleton on fast cache hits) ----------
async function loadCatalog(nextCursor: string | null = null, forceRefresh = false) {
  const seq = ++requestSeq;
  clearSkeletonTimer();
  if (!isFeedSection(section)) section = 'front';
  view = section;
  cursor = nextCursor;
  errorText = '';
  // Defer skeleton 140ms so cached/fast loads swap in one single smooth frame with zero flash
  skeletonTimer = window.setTimeout(() => {
    if (seq === requestSeq) {
      loading = true;
      renderShell(false, false);
    }
  }, 140);
  try {
    const data = await api.catalog({
      site: settings.site,
      feed: feedParam(section),
      query,
      cats: excludedCatMask(),
      cursor: nextCursor,
      forceRefresh,
    });
    if (seq !== requestSeq) return;
    catalog = data;
  } catch (e) {
    if (seq !== requestSeq) return;
    errorText = errMsg(e);
  } finally {
    if (seq === requestSeq) {
      clearSkeletonTimer();
      loading = false;
      renderShell(false, true);
    }
  }
}

async function openDetail(url: string, overviewPage = 0, forceRefresh = false) {
  const seq = ++requestSeq;
  clearSkeletonTimer();
  if (view !== 'detail' && view !== 'reader') {
    savedScroll = document.querySelector('#content-scroller')?.scrollTop ?? 0;
  }
  detailUrl = url;
  if (overviewPage === 0) detail = null;
  view = 'detail';
  errorText = '';
  skeletonTimer = window.setTimeout(() => {
    if (seq === requestSeq) {
      loading = true;
      renderShell(false, false);
    }
  }, 140);
  try {
    const data = await api.detail(url, overviewPage, forceRefresh);
    if (seq !== requestSeq) return;
    detail = data;
  } catch (e) {
    if (seq !== requestSeq) return;
    errorText = errMsg(e);
  } finally {
    if (seq === requestSeq) {
      clearSkeletonTimer();
      loading = false;
      renderShell(false, overviewPage === 0);
    }
  }
}

function applyTheme(theme: AppSettings['theme'], resolvedOverride?: 'light' | 'dark') {
  const resolved: 'light' | 'dark' = resolvedOverride ?? (theme === 'system' ? osTheme : theme);
  const root = document.documentElement;
  if (root.dataset.theme === resolved) return;
  root.classList.add('theme-switching');
  root.dataset.theme = resolved;
  // Flush styles while transitions are disabled so titlebar, toolbar, sidebar, canvas & text flip in 1 frame
  void root.offsetHeight;
  requestAnimationFrame(() => {
    root.classList.remove('theme-switching');
  });
}

function themeButtonMeta(): { iconName: string; title: string; label: string } {
  if (settings.theme === 'system') {
    const cur = osTheme === 'dark' ? '深色' : '浅色';
    return {
      iconName: 'monitor',
      title: `主题：跟随系统（当前${cur}，点击切换至浅色）`,
      label: '当前跟随系统主题，点击切换至浅色',
    };
  }
  if (settings.theme === 'light') {
    return {
      iconName: 'sun',
      title: '主题：浅色模式（点击切换至深色）',
      label: '当前浅色主题，点击切换至深色',
    };
  }
  return {
    iconName: 'moon',
    title: '主题：深色模式（点击切换至跟随系统）',
    label: '当前深色主题，点击切换至跟随系统',
  };
}

async function persistSettingPatch(patch: Partial<AppSettings>) {
  const themeChanged = patch.theme !== undefined && patch.theme !== settings.theme;
  settings = { ...settings, ...patch };
  if (themeChanged) {
    // Flip Windows DWM titlebar FIRST (<0.5ms, zero disk I/O), then flip CSS & UI controls in the exact same frame!
    try {
      const resolved = await api.applyThemeNow(settings.theme);
      if (settings.theme === 'system') osTheme = resolved;
      applyTheme(settings.theme, resolved);
    } catch {
      applyTheme(settings.theme);
    }
    syncThemeUiInPlace();
  }
  try {
    settings = await api.saveSettings(settings);
  } catch (e) {
    showStatus(`保存设置失败：${errMsg(e)}`);
  }
}

function flushReadProgress() {
  if (progressSaveTimer !== null) {
    window.clearTimeout(progressSaveTimer);
    progressSaveTimer = null;
  }
  const job = pendingProgress;
  if (!job) return;
  pendingProgress = null;
  progressQueue = progressQueue.then(async () => {
    try {
      const updated = await api.libraryUpdate({
        gallery: job.gallery,
        favorite: null,
        page: job.page,
        total: job.total,
      });
      entries.set(job.gallery.url, updated);
    } catch {
      // non-fatal
    }
  });
}

function saveReadProgress(gallery: Gallery, page: number, total: number) {
  pendingProgress = { gallery, page, total };
  if (progressSaveTimer !== null) window.clearTimeout(progressSaveTimer);
  progressSaveTimer = window.setTimeout(flushReadProgress, 1200);
}

const galleryIndex = new Map<string, Gallery>();

async function shareGallery(gallery: Gallery, urlOnly = false) {
  const payload = urlOnly ? gallery.url : `《${gallery.title}》\n${gallery.url}`;
  try {
    await navigator.clipboard.writeText(payload);
    showStatus(urlOnly ? '已复制画廊链接。' : '已复制画廊标题与链接，可直接粘贴分享。');
  } catch {
    showStatus('复制失败，请检查剪贴板权限。');
  }
}

function openOfflineReader(item: DownloadItem) {
  const entry = entries.get(item.gallery.url);
  const startPage = entry && entry.page > 0 && entry.page <= item.total ? entry.page : 1;
  detailUrl = item.gallery.url;
  detail = {
    gallery: item.gallery,
    original_title: '',
    file_size: '',
    rating_count: '',
    favorited_count: '',
    total: item.total,
    page_size: 20,
    tag_groups: [],
    previews: {},
    current_overview_page: 0,
    total_overview_pages: 1,
  };
  openReader(startPage);
}

async function handleExportZip(gid: number) {
  showStatus('正在选择保存位置并打包压缩包…');
  try {
    const res = await api.exportDownloadZip(gid);
    if (!res) {
      dismissStatus();
      return;
    }
    const fileName = res.path.split(/[\\/]/).pop() ?? res.path;
    showStatus(`已导出 ${res.pages} 页（${formatBytes(res.bytes)}）至 ${fileName}`);
  } catch (e) {
    showStatus(`导出压缩包失败：${errMsg(e)}`);
  }
}

async function handleSaveReaderPage(url: string, page: number, title: string) {
  try {
    const saved = await api.saveReaderPage(url, page, title);
    if (!saved) return;
    const fileName = saved.split(/[\\/]/).pop() ?? saved;
    showStatus(`已保存第 ${page} 页至 ${fileName}`);
  } catch (e) {
    showStatus(`保存图片失败：${errMsg(e)}`);
  }
}

// ---------- View Renderers ----------
function renderCards(items: Gallery[], eagerCount = 16, removableHistory = false): string {
  for (const g of items) galleryIndex.set(g.url, g);
  return `<div class="gallery-grid">${items
    .map((item, idx) => {
      const entry = entries.get(item.url);
      const dl = downloads.get(item.gid);
      const imgUrl = item.cover ? thumbSrc(item.cover, item.url) : '';
      const loadAttr = idx < eagerCount ? 'loading="eager"' : 'loading="lazy"';
      const pct =
        entry && entry.page > 0 && item.pages > 0
          ? Math.min(100, Math.round((entry.page / item.pages) * 100))
          : 0;
      const cardBtn = `<button type="button" class="gallery-card" data-open="${esc(item.url)}">
        <span class="cover-plate">
          ${imgUrl ? `<img src="${esc(imgUrl)}" alt="" ${loadAttr} decoding="async" />` : icon('book', 26)}
          ${dl && dl.status === 'completed' ? `<span class="cover-offline-badge">已离线</span>` : ''}
          ${item.pages ? `<span class="cover-pill">${item.pages} 页</span>` : ''}
          ${pct > 0 ? `<span class="cover-progress-track"><span class="cover-progress-fill" style="width:${pct}%"></span></span>` : ''}
        </span>
        <span class="card-info">
          <span class="card-title" title="${esc(item.title)}">${esc(item.title)}</span>
          <span class="card-sub">
            <span class="card-cat-dot" style="background:${catColor(item.category)}"></span>
            <span>${esc(catLabel(item.category))}${item.language ? ` · ${esc(item.language)}` : ''}</span>
            ${item.rating > 0 ? `<span class="card-rating">${icon('star', 11)}<span>${item.rating.toFixed(1)}</span></span>` : ''}
          </span>
        </span>
      </button>`;
      if (!removableHistory) return cardBtn;
      return `<div class="gallery-card-wrap">
        ${cardBtn}
        <button type="button" class="card-remove-btn" data-remove-history="${esc(item.url)}" aria-label="从阅读历史移除 ${esc(item.title)}" title="移出阅读历史">${icon('close', 13)}</button>
      </div>`;
    })
    .join('')}</div>`;
}

function renderScopeBar(): string {
  if (!showScopeBar || !isFeedSection(view as Section)) return '';
  return `<div class="scope-bar" role="region" aria-label="分类筛选">
    <span style="font-size:12px;color:var(--secondary);margin-right:4px">点击排除分类：</span>
    ${EH_CATEGORIES.map(
      (c) => `<button type="button" class="scope-chip ${excludedCats.has(c.bit) ? 'excluded' : ''}" data-cat-bit="${c.bit}" aria-pressed="${excludedCats.has(c.bit)}">
        <span class="scope-swatch" aria-hidden="true" style="background:${c.color}"></span><span>${c.label}</span>
      </button>`,
    ).join('')}
    <span style="margin-inline-start:auto;display:inline-flex;gap:6px">
      ${excludedCats.size ? `<button type="button" class="btn plain" data-action="clear-cats">全部恢复</button>` : ''}
      <button type="button" class="btn prominent" data-action="apply-cats">应用筛选</button>
    </span>
  </div>`;
}

function renderCatalogView(): string {
  const siteLabel = settings.site === 'public' ? 'E-Hentai 表站' : 'ExHentai 里站';
  const favSwitch =
    section === 'cloud_favorites'
      ? `<div class="segmented" role="tablist" aria-label="收藏来源">
          <button type="button" role="tab" aria-selected="false" class="seg-btn" data-nav="favorites">本地收藏</button>
          <button type="button" role="tab" aria-selected="true" class="seg-btn active" data-nav="cloud_favorites">云端收藏</button>
        </div>`
      : '';
  const head = `<div class="page-header">
    <div>
      <h1>${esc(currentViewTitle())}</h1>
      <p class="page-subtitle">${esc(siteLabel)}${catalog?.total_hint ? ` · ${esc(catalog.total_hint)}` : ''}</p>
    </div>
    ${favSwitch}
  </div>${renderScopeBar()}`;

  if (loading) {
    const skeletons = Array.from(
      { length: 15 },
      () => `<div class="gallery-card" aria-hidden="true"><div class="skel skel-plate"></div><div class="skel skel-line"></div><div class="skel skel-line-sm"></div></div>`,
    ).join('');
    return `${head}<div class="gallery-grid" role="status" aria-label="正在加载画廊">${skeletons}</div>`;
  }
  if (errorText) {
    return `${head}<div class="empty-state">
      <h2>无法加载画廊</h2>
      <p>${esc(errorText)}</p>
      <div class="actions">
        <button type="button" class="btn prominent" data-action="refresh-catalog">重试</button>
        ${settings.site === 'private' ? `<button type="button" class="btn" data-action="open-settings">打开账号设置</button>` : ''}
      </div>
    </div>`;
  }
  if (!catalog || catalog.galleries.length === 0) {
    return `${head}<div class="empty-state">
      <h2>没有找到匹配的画廊</h2>
      <p>尝试更换关键词、恢复已排除的分类，或直接在右上角搜索框粘贴画廊网址。</p>
    </div>`;
  }

  return `${head}${renderCards(catalog.galleries)}
    <nav class="pagination" aria-label="画廊分页">
      ${catalog.previous ? `<button type="button" class="btn" data-action="page-prev-cat">${icon('left', 15)}<span>上一页</span></button>` : ''}
      ${catalog.next ? `<button type="button" class="btn prominent" data-action="page-next-cat"><span>下一页</span>${icon('right', 15)}</button>` : ''}
    </nav>`;
}

function renderDetailView(): string {
  if (loading && !detail) {
    return `<div class="detail-hero" role="status" aria-label="正在加载画廊详情">
      <div class="skel skel-plate" style="border-radius:14px"></div>
      <div class="detail-copy">
        <div class="skel" style="height:28px;width:72%"></div>
        <div class="skel" style="height:15px;width:48%"></div>
        <div class="skel" style="height:15px;width:60%;margin-top:8px"></div>
        <div class="actions" style="margin-top:12px">
          <div class="skel" style="height:34px;width:112px"></div>
          <div class="skel" style="height:34px;width:96px"></div>
          <div class="skel" style="height:34px;width:120px"></div>
        </div>
      </div>
    </div>`;
  }
  if (errorText && !detail) {
    return `<div class="empty-state">
      <h2>画廊打开失败</h2>
      <p>${esc(errorText)}</p>
      <button type="button" class="btn prominent" data-action="retry-detail">重试</button>
    </div>`;
  }
  if (!detail) return '';

  const d = detail;
  const g = d.gallery;
  const entry = entries.get(g.url);
  const dl = downloads.get(g.gid);
  const resumePage = entry && entry.page > 0 && entry.page <= d.total ? entry.page : 1;
  const coverUrl = g.cover ? thumbSrc(g.cover, g.url) : '';
  const previewsList = Object.values(d.previews).sort((a, b) => a.page - b.page);

  const dlButton = !dl
    ? `<button type="button" class="btn" data-action="start-download">${icon('download', 15)}<span>离线下载全本</span></button>`
    : dl.status === 'downloading'
      ? `<button type="button" class="btn" data-action="pause-download" data-gid="${g.gid}">下载中 ${dl.completed}/${dl.total} · 暂停</button>`
      : dl.status === 'completed'
        ? `<button type="button" class="btn" disabled>${icon('check', 15)}<span>已离线保存 (${dl.total} 页)</span></button>`
        : `<button type="button" class="btn" data-action="start-download">${icon('download', 15)}<span>继续下载 (${dl.completed}/${dl.total})</span></button>`;

  const renderPreview = (item: PreviewItem, idx: number) => {
    let media = `<span class="preview-index">#${item.page}</span>`;
    if (item.thumb_url) {
      const tUrl = thumbSrc(item.thumb_url, g.url);
      if (item.sprite_x !== null && item.sprite_y !== null && item.width && item.height) {
        media = `<div class="preview-sprite" style="width:${item.width}px;height:${item.height}px;background-image:url('${esc(tUrl)}');background-position:${item.sprite_x}px ${item.sprite_y}px"></div>`;
      } else {
        const loadAttr = idx < 20 ? 'loading="eager"' : 'loading="lazy"';
        media = `<img src="${esc(tUrl)}" alt="第 ${item.page} 页" ${loadAttr} decoding="async" />`;
      }
    }
    return `<button type="button" class="preview-tile" data-read-page="${item.page}">
      <span class="preview-box">${media}</span>
      <span class="preview-index">${item.page}</span>
    </button>`;
  };

  return `<div class="centered-column detail-col"><article class="detail-hero">
      <div class="detail-cover">
        ${coverUrl ? `<img src="${esc(coverUrl)}" alt="" fetchpriority="high" />` : ''}
      </div>
      <div class="detail-copy">
        <h1>${esc(g.title)}</h1>
        ${d.original_title && d.original_title !== g.title ? `<p class="detail-orig">${esc(d.original_title)}</p>` : ''}
        <div class="meta-strip">
          <span class="meta-cat"><span class="card-cat-dot" style="background:${catColor(g.category)}"></span><span>${esc(catLabel(g.category))}</span></span>
          ${g.language ? `<span>${esc(g.language)}</span>` : ''}
          <span>${d.total} 页</span>
          ${d.file_size ? `<span>${esc(d.file_size)}</span>` : ''}
          ${g.rating > 0 ? `<span class="meta-rating">${icon('star', 12)}<span>${g.rating.toFixed(2)}${d.rating_count ? ` (${esc(d.rating_count)})` : ''}</span></span>` : ''}
          ${d.favorited_count ? `<span>收藏 ${esc(d.favorited_count)}</span>` : ''}
          ${g.posted ? `<span>${esc(g.posted)}</span>` : ''}
          ${g.uploader ? `<span>上传者 <button type="button" class="meta-link" data-search-tag="uploader:&quot;${esc(g.uploader)}&quot;">${esc(g.uploader)}</button></span>` : ''}
        </div>
        <div class="actions" style="margin-top:6px">
          ${d.total > 0 ? `<button type="button" class="btn prominent" data-read-page="${resumePage}">${icon('book', 15)}<span>${resumePage > 1 ? `继续阅读 · 第 ${resumePage} 页` : '开始阅读'}</span></button>` : ''}
          ${resumePage > 1 ? `<button type="button" class="btn" data-read-page="1">从第 1 页读</button>` : ''}
          <button type="button" class="btn" data-action="toggle-favorite">${icon('bookmark', 15)}<span>${entry?.favorite ? '已收藏' : '加入收藏'}</span></button>
          ${d.total > 0 ? dlButton : ''}
          ${dl && dl.completed > 0 ? `<button type="button" class="btn" data-action="export-zip" data-gid="${g.gid}">${icon('archive', 14)}<span>导出压缩包</span></button>` : ''}
          <button type="button" class="btn plain" data-action="share-detail">${icon('share', 14)}<span>分享</span></button>
          <button type="button" class="btn plain" data-open-external="${esc(g.url)}">${icon('globe', 14)}<span>在浏览器打开</span></button>
        </div>
      </div>
    </article>

    ${d.tag_groups.length ? `<section class="detail-section">
      <div class="detail-section-head"><h2>标签</h2></div>
      <div class="tag-groups">
        ${d.tag_groups
          .map(
            (group) => `<div class="tag-group-row">
            <span class="tag-ns">${esc(group.label)}</span>
            <div class="tag-chips">
              ${group.tags
                .map((tag) => {
                  const full = group.namespace ? `${group.namespace}:"${tag}$"` : `"${tag}$"`;
                  return `<button type="button" class="tag-chip" data-search-tag="${esc(full)}">${esc(tag)}</button>`;
                })
                .join('')}
            </div>
          </div>`,
          )
          .join('')}
      </div>
    </section>` : ''}

    <section class="detail-section">
      <div class="detail-section-head">
        <h2>预览（第 ${d.current_overview_page + 1} / ${Math.max(1, d.total_overview_pages)} 组${loading ? ' · 加载中…' : ''}）</h2>
        <div class="actions">
          ${d.current_overview_page > 0 ? `<button type="button" class="btn" data-overview-page="${d.current_overview_page - 1}">上一组</button>` : ''}
          ${d.current_overview_page + 1 < d.total_overview_pages ? `<button type="button" class="btn" data-overview-page="${d.current_overview_page + 1}">下一组</button>` : ''}
        </div>
      </div>
      <div class="preview-grid">${previewsList.map(renderPreview).join('')}</div>
    </section></div>`;
}

function renderLocalCollection(kind: 'favorites' | 'history'): string {
  const list = [...entries.values()]
    .filter((e) => (kind === 'favorites' ? e.favorite : e.page > 0))
    .sort((a, b) => b.visited - a.visited);
  const headerAction =
    kind === 'favorites'
      ? `<div class="segmented" role="tablist" aria-label="收藏来源">
          <button type="button" role="tab" aria-selected="true" class="seg-btn active" data-nav="favorites">本地收藏</button>
          <button type="button" role="tab" aria-selected="false" class="seg-btn" data-nav="cloud_favorites">云端收藏</button>
        </div>`
      : list.length > 0
        ? `<button type="button" class="btn destructive ${armedDestructive === 'clear-history' ? 'armed' : ''}" data-action="clear-history">${icon('trash', 14)}<span>${
            armedDestructive === 'clear-history' ? '确认清空历史？' : '清空历史'
          }</span></button>`
        : '';
  const head = `<div class="page-header">
    <div>
      <h1>${kind === 'favorites' ? '我的收藏' : '阅读历史'}</h1>
      <p class="page-subtitle">共 ${list.length} 部画廊${kind === 'history' && list.length > 0 ? ' · 悬停卡片左上角可单条移除（不影响收藏）' : ''}</p>
    </div>
    ${headerAction}
  </div>`;
  if (!list.length) {
    return `${head}<div class="empty-state">
      <h2>${kind === 'favorites' ? '暂无本地收藏' : '暂无阅读记录'}</h2>
      <p>${kind === 'favorites' ? '在任意画廊详情页点击「加入收藏」，即可随时在这里继续浏览。' : '开始阅读后，阅读进度会自动记录在这里。'}</p>
      <button type="button" class="btn prominent" data-nav="front">浏览首页画廊</button>
    </div>`;
  }
  return `${head}${renderCards(list.map((e) => e.gallery), 16, kind === 'history')}`;
}

function renderDownloadsView(): string {
  const list = [...downloads.values()].sort((a, b) => b.updated_at - a.updated_at);
  const head = `<div class="centered-column wide"><div class="page-header">
    <div>
      <h1>离线下载</h1>
      <p class="page-subtitle">支持直接在阅读器离线秒开，也可导出 ZIP / CBZ 压缩包本地备份</p>
    </div>
  </div>`;
  if (!list.length) {
    return `${head}<div class="empty-state">
      <h2>还没有离线下载</h2>
      <p>在画廊详情页或右键菜单点击「离线下载全本」，即可离线阅读并随时导出压缩包备份。</p>
      <button type="button" class="btn prominent" data-nav="front">浏览画廊</button>
    </div></div>`;
  }
  const statusMap: Record<string, string> = {
    downloading: '正在下载',
    completed: '已完成',
    paused: '已暂停',
    failed: '下载失败',
    queued: '排队中',
  };
  return `${head}<div class="download-list">${list
    .map((item) => {
      galleryIndex.set(item.gallery.url, item.gallery);
      const pct = item.total > 0 ? Math.min(100, Math.round((item.completed / item.total) * 100)) : 0;
      const cov = item.gallery.cover ? thumbSrc(item.gallery.cover, item.gallery.url) : '';
      return `<div class="download-row">
        <div class="download-thumb">${cov ? `<img src="${esc(cov)}" alt="" loading="lazy" />` : ''}</div>
        <div class="download-meta">
          <div class="download-title" title="${esc(item.gallery.title)}">${esc(item.gallery.title)}</div>
          <div class="progress-bar"><div class="progress-bar-fill" style="width:${pct}%"></div></div>
          <div class="card-sub">
            <span>${esc(statusMap[item.status] ?? item.status)} · ${item.completed}/${item.total} 页 (${pct}%)</span>
            ${item.error ? `<span style="color:var(--danger)">${esc(item.error)}</span>` : ''}
          </div>
        </div>
        <div class="actions">
          ${item.completed > 0 ? `<button type="button" class="btn prominent" data-action="read-offline" data-gid="${item.gallery.gid}">${icon('book', 14)}<span>阅读</span></button>` : ''}
          ${item.completed > 0 ? `<button type="button" class="btn" data-action="export-zip" data-gid="${item.gallery.gid}">${icon('archive', 14)}<span>导出压缩包</span></button>` : ''}
          <button type="button" class="btn" data-open="${esc(item.gallery.url)}">详情</button>
          ${
            item.status === 'downloading'
              ? `<button type="button" class="btn" data-action="pause-download" data-gid="${item.gallery.gid}">暂停</button>`
              : item.status !== 'completed'
                ? `<button type="button" class="btn" data-action="resume-download" data-gid="${item.gallery.gid}">继续</button>`
                : ''
          }
          <button type="button" class="btn destructive ${armedDestructive === `del-${item.gallery.gid}` ? 'armed' : ''}" data-action="delete-download" data-gid="${item.gallery.gid}">${
            armedDestructive === `del-${item.gallery.gid}` ? '确认删除？' : '删除'
          }</button>
        </div>
      </div>`;
    })
    .join('')}</div></div>`;
}

function renderSettingsView(): string {
  const noticeHtml = settingsNotice
    ? `<div class="callout ${settingsNotice.kind}" role="status">${icon(settingsNotice.kind === 'ok' ? 'check' : 'alert', 16)}<span>${esc(settingsNotice.text)}</span></div>`
    : '';

  const ehBadge = session.logged_in
    ? `<span class="status-badge ok">${icon('check', 13)}<span>已登录 · ID ${esc(session.member_id)}</span></span>`
    : `<span class="status-badge off">未登录</span>`;
  const exBadge =
    session.ex_status === 'unlocked'
      ? `<span class="status-badge ok">${icon('check', 13)}<span>已解锁 (${esc(session.igneous_preview)})</span></span>`
      : session.ex_status === 'mystery'
        ? `<span class="status-badge warn">${icon('alert', 13)}<span>IP 受限 (mystery)</span></span>`
        : `<span class="status-badge off">未解锁</span>`;

  const syncGuide = browserSync
    ? `<div class="sync-band">
        <div class="row-copy">
          <span class="row-title">已在默认浏览器打开 E-Hentai（本地端口 ${browserSync.port} 等待中）</span>
          <span class="row-desc">在默认浏览器的 <code>e-hentai.org</code> 页面，拖动书签到书签栏点一下，或按 <code>F12</code> 在控制台粘贴下方指令回车即可 1 秒完成同步：</span>
        </div>
        <div class="actions">
          <button type="button" class="btn prominent" data-action="copy-sync-snippet">${icon('copy', 14)}<span>复制 1 行同步指令</span></button>
          <a class="bookmarklet-pill" href="${esc(browserSync.bookmarklet)}" title="拖动到浏览器书签栏">${icon('bookmark', 14)}<span>拖到书签栏同步</span></a>
          <button type="button" class="btn plain" data-action="stop-browser-sync">取消</button>
        </div>
      </div>`
    : '';

  return `<div class="centered-column"><div class="page-header">
    <div>
      <h1>账号与设置</h1>
      <p class="page-subtitle">登录表站/里站、配置代理节点与极速预加载缓存</p>
    </div>
  </div>
  <div class="settings-wrap">
    ${noticeHtml}

    <section class="group-section">
      <div class="group-label">账号与里站</div>
      <div class="inset-card">
        <div class="inset-row">
          <div class="row-copy">
            <span class="row-title">表站 · E-Hentai</span>
            <span class="row-desc">登录后可访问云端收藏、关注列表与更高图片配额</span>
          </div>
          ${ehBadge}
        </div>
        <div class="inset-row">
          <div class="row-copy">
            <span class="row-title">里站 · ExHentai</span>
            <span class="row-desc">${esc(session.ex_message || '切换非 AWS/机房清洁代理节点后，点击刷新即可干净获取 igneous')}</span>
          </div>
          ${exBadge}
        </div>
        <div class="inset-row">
          <div class="row-copy">
            <span class="row-title">登录与同步</span>
            <span class="row-desc">支持直接复用默认浏览器登录态，或使用内置窗口 / 粘贴 Cookie</span>
          </div>
          <div class="actions">
            ${
              session.logged_in
                ? `<button type="button" class="btn prominent" data-action="refresh-igneous">${icon('refresh', 14)}<span>刷新里站通行证</span></button>
                   <button type="button" class="btn" data-action="start-browser-sync">重新同步</button>
                   <button type="button" class="btn destructive" data-action="logout">退出登录</button>`
                : `<button type="button" class="btn prominent" data-action="start-browser-sync">${icon('globe', 14)}<span>用默认浏览器同步</span></button>
                   <button type="button" class="btn" data-action="open-login">内置窗口登录</button>
                   <button type="button" class="btn" data-action="open-cookie-modal">粘贴 Cookie</button>`
            }
          </div>
        </div>
        ${syncGuide}
      </div>
    </section>

    <form id="settings-all-form" class="settings-stack">
      <section class="group-section">
        <div class="group-label">外观与阅读</div>
        <div class="inset-card">
          <div class="inset-row">
            <div class="row-copy">
              <span class="row-title">外观主题</span>
              <span class="row-desc">随时切换浅色、深色或跟随 Windows 系统外观</span>
            </div>
            <div class="segmented" role="group" aria-label="外观主题">
              <button type="button" class="seg-btn ${settings.theme === 'system' ? 'active' : ''}" aria-pressed="${settings.theme === 'system'}" data-theme-choice="system">跟随系统</button>
              <button type="button" class="seg-btn ${settings.theme === 'light' ? 'active' : ''}" aria-pressed="${settings.theme === 'light'}" data-theme-choice="light">浅色</button>
              <button type="button" class="seg-btn ${settings.theme === 'dark' ? 'active' : ''}" aria-pressed="${settings.theme === 'dark'}" data-theme-choice="dark">深色</button>
            </div>
          </div>
          <div class="inset-row">
            <div class="row-copy">
              <label class="row-title" for="s-reader-mode">默认阅读与缩放</label>
              <span class="row-desc">单页/双页支持滚轮翻页，阅读器顶部也可随时切换</span>
            </div>
            <div class="actions">
              <select id="s-reader-mode" name="reader_mode" class="ui-select" style="min-width:136px">
                <option value="single" ${settings.reader_mode === 'single' ? 'selected' : ''}>单页</option>
                <option value="double-rtl" ${settings.reader_mode === 'double-rtl' ? 'selected' : ''}>双页 · 日漫</option>
                <option value="double-ltr" ${settings.reader_mode === 'double-ltr' ? 'selected' : ''}>双页 · 左至右</option>
                <option value="webtoon" ${settings.reader_mode === 'webtoon' ? 'selected' : ''}>条漫长图</option>
              </select>
              <select id="s-fit-mode" name="fit_mode" class="ui-select" style="min-width:116px">
                <option value="contain" ${settings.fit_mode === 'contain' ? 'selected' : ''}>适应窗口</option>
                <option value="width" ${settings.fit_mode === 'width' ? 'selected' : ''}>适应宽度</option>
                <option value="original" ${settings.fit_mode === 'original' ? 'selected' : ''}>原始尺寸</option>
              </select>
            </div>
          </div>
          <div class="inset-row">
            <div class="row-copy">
              <label class="row-title" for="s-proxy">自定义代理（可选）</label>
              <span class="row-desc">留空跟随系统代理 / TUN；支持 HTTP 与 SOCKS5</span>
            </div>
            <input id="s-proxy" name="proxy_url" class="field-control" type="text" placeholder="http://127.0.0.1:7890" value="${esc(settings.proxy_url)}" />
          </div>
        </div>
      </section>

      <section class="group-section">
        <div class="group-label">缓存与性能</div>
        <div class="inset-card">
          <div class="inset-row">
            <div class="row-copy">
              <label class="row-title" for="s-meta-ttl">列表与详情缓存时长</label>
              <span class="row-desc">减少切换标签、返回列表及重开软件时的重复加载；点刷新可随时强制拉取最新</span>
            </div>
            <select id="s-meta-ttl" name="meta_cache_minutes" class="ui-select" style="min-width:136px">
              <option value="5" ${settings.meta_cache_minutes === 5 ? 'selected' : ''}>5 分钟</option>
              <option value="15" ${settings.meta_cache_minutes === 15 ? 'selected' : ''}>15 分钟（推荐）</option>
              <option value="30" ${settings.meta_cache_minutes === 30 ? 'selected' : ''}>30 分钟</option>
              <option value="60" ${settings.meta_cache_minutes === 60 ? 'selected' : ''}>60 分钟</option>
            </select>
          </div>
          <div class="inset-row">
            <div class="row-copy">
              <label class="row-title" for="s-disk-cap">磁盘缓存上限</label>
              <span class="row-desc">超限时自动清理最久未读图片与列表缓存，不影响离线下载</span>
            </div>
            <select id="s-disk-cap" name="cache_limit_mb" class="ui-select" style="min-width:136px">
              <option value="256" ${settings.cache_limit_mb === 256 ? 'selected' : ''}>256 MB</option>
              <option value="512" ${settings.cache_limit_mb === 512 ? 'selected' : ''}>512 MB</option>
              <option value="1024" ${settings.cache_limit_mb === 1024 ? 'selected' : ''}>1 GB（推荐）</option>
              <option value="2048" ${settings.cache_limit_mb === 2048 ? 'selected' : ''}>2 GB</option>
              <option value="4096" ${settings.cache_limit_mb === 4096 ? 'selected' : ''}>4 GB</option>
            </select>
          </div>
          <div class="inset-row">
            <div class="row-copy">
              <label class="row-title" for="s-mem-cap">内存缓存上限</label>
              <span class="row-desc">封面与阅读页直驻内存，二次访问 0.05ms 秒开</span>
            </div>
            <select id="s-mem-cap" name="mem_cache_mb" class="ui-select" style="min-width:136px">
              <option value="64" ${settings.mem_cache_mb === 64 ? 'selected' : ''}>64 MB（省内存）</option>
              <option value="96" ${settings.mem_cache_mb === 96 ? 'selected' : ''}>96 MB（推荐）</option>
              <option value="192" ${settings.mem_cache_mb === 192 ? 'selected' : ''}>192 MB（流畅）</option>
            </select>
          </div>
          <div class="inset-row">
            <div class="row-copy">
              <label class="row-title" for="s-preload">后台预加载页数 / 并发数</label>
              <span class="row-desc">打开画廊详情自动预热首页与缩略图，阅读及离线下载并发拉取</span>
            </div>
            <div class="actions">
              <input id="s-preload" name="preload_count" class="field-control narrow" type="number" min="0" max="15" value="${settings.preload_count}" aria-label="预加载页数" title="预加载页数 (0-15)" />
              <input id="s-conc" name="concurrency" class="field-control narrow" type="number" min="1" max="10" value="${settings.concurrency}" aria-label="并发线程数" title="并发线程数 (1-10)" />
            </div>
          </div>
          ${(() => {
            const limitBytes = Math.max(1, settings.cache_limit_mb) * 1024 * 1024;
            const diskPct = Math.min(100, Math.round((cacheStatsData.disk_bytes / limitBytes) * 100));
            return `<div class="inset-row column">
              <div class="cache-meter-head">
                <span class="row-title">当前缓存占用</span>
                <span class="cache-meter-nums">磁盘 ${formatBytes(cacheStatsData.disk_bytes)} / ${settings.cache_limit_mb >= 1024 ? `${(settings.cache_limit_mb / 1024).toFixed(0)} GB` : `${settings.cache_limit_mb} MB`}（${cacheStatsData.disk_files} 项） · 内存 ${formatBytes(cacheStatsData.memory_bytes)} / ${settings.mem_cache_mb} MB</span>
              </div>
              <div class="progress-bar" role="progressbar" aria-label="磁盘缓存占比" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${diskPct}">
                <div class="progress-bar-fill" style="width:${diskPct}%"></div>
              </div>
              <div class="actions" style="justify-content:flex-end">
                <button type="button" class="btn" data-action="prune-cache">按上限整理</button>
                <button type="button" class="btn ${armedDestructive === 'clear-cache' ? 'destructive armed' : ''}" data-action="clear-cache">${
                  armedDestructive === 'clear-cache' ? '确认清空？' : '清空缓存'
                }</button>
              </div>
            </div>`;
          })()}
        </div>
      </section>

      <div class="settings-footer">
        <button type="submit" class="btn prominent">保存设置</button>
      </div>
    </form>
  </div></div>

  <dialog id="cookie-modal" closedby="any" aria-labelledby="cookie-modal-title">
    <h1 id="cookie-modal-title">粘贴浏览器 Cookie</h1>
    <p class="row-desc">粘贴整条 <code>document.cookie</code> 或填写字段；若省略 <code>igneous</code> 将自动向里站干净申请。</p>
    <div id="cookie-modal-error" class="modal-error" role="alert" aria-live="assertive"></div>
    <form id="cookie-import-form" style="display:grid;gap:12px">
      <div class="modal-field">
        <label for="c-raw">整行粘贴（推荐）</label>
        <textarea id="c-raw" name="raw" rows="2" autofocus placeholder="ipb_member_id=...; ipb_pass_hash=...; igneous=..."></textarea>
      </div>
      <div class="modal-field"><label for="c-id">ipb_member_id</label><input id="c-id" name="memberId" type="text" autocomplete="off" /></div>
      <div class="modal-field">
        <label for="c-hash">ipb_pass_hash</label>
        <div class="password-wrap">
          <input id="c-hash" name="passHash" type="password" autocomplete="off" />
          <button type="button" class="password-toggle" data-action="toggle-pass-vis" aria-label="显示或隐藏 pass_hash" aria-pressed="false">${icon('eye', 15)}</button>
        </div>
      </div>
      <div class="modal-field"><label for="c-ig">igneous（可留空自动申请）</label><input id="c-ig" name="igneous" type="text" autocomplete="off" /></div>
      <div class="actions" style="justify-content:flex-end;margin-top:4px">
        <button type="button" class="btn" data-action="close-cookie-modal">取消</button>
        <button type="submit" class="btn prominent" id="cookie-submit-btn">验证并保存</button>
      </div>
    </form>
  </dialog>`;
}

function wireDialogFallbacks() {
  const dialog = document.querySelector<HTMLDialogElement>('#cookie-modal');
  if (!dialog) return;
  dialog.addEventListener('close', () => {
    dialog.returnValue = '';
    const errBox = document.querySelector('#cookie-modal-error');
    if (errBox) errBox.textContent = '';
    if (modalReturnFocusSelector) {
      const target = document.querySelector<HTMLElement>(modalReturnFocusSelector);
      modalReturnFocusSelector = null;
      target?.focus();
    }
  });
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = outside(e);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && outside(e)) dialog.close();
    });
  }
}

function wireSmoothImages(container: ParentNode) {
  container.querySelectorAll<HTMLImageElement>('img').forEach((img) => {
    if (img.complete && img.naturalWidth > 0) {
      img.classList.add('img-ready');
    } else {
      img.addEventListener('load', () => img.classList.add('img-ready'), { once: true });
      img.addEventListener('error', () => img.classList.add('img-ready'), { once: true });
    }
  });
}

function toggleSidebarInPlace() {
  sidebarCollapsed = !sidebarCollapsed;
  const shell = document.querySelector('.app-shell');
  if (!shell) {
    renderShell(false, false);
    return;
  }
  shell.classList.toggle('sidebar-collapsed', sidebarCollapsed);
  const btn = shell.querySelector<HTMLButtonElement>('[data-action="toggle-sidebar"]');
  if (btn) btn.setAttribute('aria-expanded', String(!sidebarCollapsed));
}

function syncThemeUiInPlace() {
  const tm = themeButtonMeta();
  const btn = document.querySelector<HTMLButtonElement>('[data-action="cycle-theme"]');
  if (btn) {
    btn.setAttribute('aria-label', tm.label);
    btn.title = tm.title;
    btn.innerHTML = icon(tm.iconName, 15);
  }
  document.querySelectorAll<HTMLButtonElement>('[data-theme-choice]').forEach((el) => {
    const active = el.dataset.themeChoice === settings.theme;
    el.classList.toggle('active', active);
    el.setAttribute('aria-pressed', String(active));
  });
}

function renderShell(restoreScroll = false, animate = false) {
  stopReaderTimers();
  syncWindowTitle();

  const activeDownloads = [...downloads.values()].filter((d) => d.status === 'downloading').length;
  const pageHtml =
    view === 'detail'
      ? renderDetailView()
      : view === 'settings'
        ? renderSettingsView()
        : view === 'downloads'
          ? renderDownloadsView()
          : view === 'favorites' || view === 'history'
            ? renderLocalCollection(view)
            : renderCatalogView();

  const acctName = session.logged_in ? `ID ${session.member_id}` : '登录账号';
  const acctStatus = session.logged_in
    ? session.has_igneous
      ? '表站 · 里站已解锁'
      : '已登表站 · 点此解锁里站'
    : '默认浏览器一键同步';

  const renderNavBtn = (item: { id: Section; label: string; icon: string }) => {
    const count =
      item.id === 'downloads' && activeDownloads > 0
        ? `<span class="nav-count">${activeDownloads}</span>`
        : '';
    const isCurrent =
      (section === item.id || (item.id === 'favorites' && section === 'cloud_favorites')) &&
      view !== 'detail';
    return `<button type="button" class="nav-item" data-nav="${item.id}"${isCurrent ? ' aria-current="page"' : ''}>
      ${icon(item.icon, 16)}<span>${item.label}</span>${count}
    </button>`;
  };

  const siteSegmented = `<div class="segmented" role="group" aria-label="站点切换">
          <button type="button" class="seg-btn ${settings.site === 'public' ? 'active' : ''}" aria-pressed="${settings.site === 'public'}" data-site="public">表站</button>
          <button type="button" class="seg-btn ${settings.site === 'private' ? 'active' : ''}" aria-pressed="${settings.site === 'private'}" data-site="private">${icon(session.has_igneous ? 'unlock' : 'lock', 12)}<span>里站</span></button>
        </div>`;

  const sidebarHtml = `<button type="button" class="account-header" data-action="open-settings"${view === 'settings' ? ' aria-current="page"' : ''}>
        <span class="account-avatar" aria-hidden="true">${session.logged_in ? icon('check', 15) : icon('globe', 15)}</span>
        <span class="account-meta">
          <span class="account-name">${esc(acctName)}</span>
          <span class="account-sub">${esc(acctStatus)}</span>
        </span>
      </button>

      <div class="sidebar-site-wrap">${siteSegmented}</div>

      <div class="sidebar-group">
        <div class="sidebar-group-title">发现</div>
        ${DISCOVER_ITEMS.map(renderNavBtn).join('')}
      </div>

      <div class="sidebar-group">
        <div class="sidebar-group-title">资料库</div>
        ${LIBRARY_ITEMS.map(renderNavBtn).join('')}
      </div>`;

  const tm = themeButtonMeta();
  const toolbarHtml = `<div class="toolbar-leading">
        <button type="button" class="icon-btn" data-action="toggle-sidebar" aria-label="显示或隐藏侧边栏" aria-expanded="${!sidebarCollapsed}" title="切换侧边栏 (Ctrl+B)">${icon('sidebar', 17)}</button>
        ${view === 'detail' ? `<button type="button" class="icon-btn" data-action="back-list" aria-label="返回上一页" title="返回 (Alt+←)">${icon('left', 18)}</button>` : ''}
      </div>

      <div class="toolbar-center">${siteSegmented}</div>

      <div class="toolbar-trailing">
        <form id="search-form" class="search-form" role="search">
          <label class="search-field">
            ${icon('search', 14)}
            <input id="search-input" name="q" type="search" value="${esc(query)}" placeholder="搜索标题、标签或粘贴链接" aria-label="搜索画廊" />
            ${query ? `<button type="button" class="search-clear" data-action="clear-search" aria-label="清除搜索">${icon('close', 11)}</button>` : ''}
          </label>
        </form>
        ${
          isFeedSection(view as Section)
            ? `<button type="button" class="icon-btn" data-action="toggle-scope" aria-label="分类筛选" aria-pressed="${showScopeBar}" title="分类筛选">${icon('filter', 16)}</button>
               <button type="button" class="icon-btn" data-action="refresh-catalog" aria-label="刷新列表" title="刷新">${icon('refresh', 15)}</button>`
            : ''
        }
        <button type="button" class="icon-btn" data-action="cycle-theme" aria-label="${esc(tm.label)}" title="${esc(tm.title)}">${icon(tm.iconName, 15)}</button>
      </div>`;

  let shell = document.querySelector<HTMLDivElement>('.app-shell');
  if (!shell) {
    app.innerHTML = `<div class="app-shell ${sidebarCollapsed ? 'sidebar-collapsed' : ''}">
      <a class="skip-link" href="#content-scroller">跳到主内容</a>
      <aside id="sidebar-root" class="sidebar" aria-label="侧边导航">${sidebarHtml}</aside>
      <header id="toolbar-root" class="toolbar">${toolbarHtml}</header>
      <main id="content-scroller" class="content-scroller" tabindex="-1">
        <div id="content-inner" class="content-inner"></div>
      </main>
    </div>`;
    shell = document.querySelector<HTMLDivElement>('.app-shell')!;
  } else {
    shell.classList.toggle('sidebar-collapsed', sidebarCollapsed);
    const sb = document.querySelector('#sidebar-root');
    if (sb) sb.innerHTML = sidebarHtml;
    const tb = document.querySelector('#toolbar-root');
    const searchActive = document.activeElement?.id === 'search-input';
    if (tb && !searchActive) tb.innerHTML = toolbarHtml;
  }

  const inner = document.querySelector<HTMLDivElement>('#content-inner');
  if (inner) {
    const viewKey = `${view}:${section}:${detailUrl}:${cursor ?? ''}`;
    const shouldAnimate = animate || viewKey !== lastViewKey;
    lastViewKey = viewKey;
    inner.innerHTML = pageHtml;
    wireSmoothImages(inner);
    if (shouldAnimate && !loading) {
      inner.classList.remove('view-enter');
      void inner.offsetWidth;
      inner.classList.add('view-enter');
    } else {
      inner.classList.remove('view-enter');
    }
  }

  const scroller = document.querySelector('#content-scroller');
  if (scroller) {
    if (restoreScroll) scroller.scrollTop = savedScroll;
    else if (animate && !loading) scroller.scrollTop = 0;
  }
  wireDialogFallbacks();
  renderStatusToast();
}

// ---------- Detached Clear-Glass Multi-Mode Reader ----------
function stopReaderTimers() {
  if (readerCacheTimer) {
    window.clearInterval(readerCacheTimer);
    readerCacheTimer = null;
  }
  if (webtoonObserver) {
    webtoonObserver.disconnect();
    webtoonObserver = null;
  }
}

function predecodeUpcoming(galleryUrl: string, current: number, total: number) {
  void api.prefetchPages(galleryUrl, current, total);
  for (let offset = 1; offset <= 2; offset++) {
    const p = current + offset;
    if (p > total) break;
    const url = pageSrc(galleryUrl, p, total);
    if (predecodedUrls.has(url)) continue;
    predecodedUrls.add(url);
    if (predecodedUrls.size > 40) {
      const first = predecodedUrls.values().next().value;
      if (first) predecodedUrls.delete(first);
    }
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
  }
}

function openReader(startPage: number) {
  if (!detail || detail.total < 1) return;
  view = 'reader';
  readerPage = Math.max(1, Math.min(detail.total, startPage));
  readerHudHidden = false;
  pageReloadNonces.clear();
  void api.syncReaderChrome(true);
  mountReaderDom();
  updateReaderStage();
  startReaderCachePoll();
}

function startReaderCachePoll() {
  stopReaderTimers();
  const refresh = async () => {
    if (view !== 'reader' || !detail) return;
    try {
      const list = await api.cachedPages(detail.gallery.url, detail.total);
      readerCachedCount = list.length;
      const pill = document.querySelector('#reader-cache-text');
      if (pill) pill.textContent = `已预载 ${readerCachedCount}/${detail.total}`;
    } catch {
      // ignore
    }
  };
  void refresh();
  readerCacheTimer = window.setInterval(refresh, 2000);
}

function mountReaderDom() {
  if (!detail) return;
  const d = detail;
  app.innerHTML = `<div class="reader-root ${readerHudHidden ? 'hud-hidden' : ''}" id="reader-root">
    <div class="reader-top-scrim" aria-hidden="true"></div>
    <div class="reader-bottom-scrim" aria-hidden="true"></div>

    <div class="reader-hud-top">
      <div class="glass-capsule reader-title-capsule">
        <button type="button" class="reader-hud-btn" data-action="close-reader" aria-label="返回画廊详情" title="返回详情 (Esc)">${icon('left', 17)}</button>
        <span class="reader-title-text" title="${esc(d.gallery.title)}">${esc(d.gallery.title)}</span>
      </div>

      <div class="glass-capsule">
        <select id="reader-mode-sel" name="reader_mode" class="reader-select" style="min-width:114px" aria-label="阅读模式">
          <option value="single" ${settings.reader_mode === 'single' ? 'selected' : ''}>单页</option>
          <option value="double-rtl" ${settings.reader_mode === 'double-rtl' ? 'selected' : ''}>双页 · 日漫</option>
          <option value="double-ltr" ${settings.reader_mode === 'double-ltr' ? 'selected' : ''}>双页 · 左至右</option>
          <option value="webtoon" ${settings.reader_mode === 'webtoon' ? 'selected' : ''}>条漫长图</option>
        </select>
        <select id="reader-fit-sel" name="fit_mode" class="reader-select" style="min-width:104px" aria-label="缩放模式">
          <option value="contain" ${settings.fit_mode === 'contain' ? 'selected' : ''}>适应窗口</option>
          <option value="width" ${settings.fit_mode === 'width' ? 'selected' : ''}>适应宽度</option>
          <option value="original" ${settings.fit_mode === 'original' ? 'selected' : ''}>原始尺寸</option>
        </select>
        <button type="button" class="reader-hud-btn" data-action="reload-page" aria-label="换源重载当前页" title="H@H 换源重载 (R)">${icon('refresh', 14)}</button>
        <button type="button" class="reader-hud-btn" data-action="toggle-fullscreen" aria-label="切换全屏" title="全屏 (F)">${icon('expand', 14)}</button>
      </div>
    </div>

    <div class="reader-stage" id="reader-stage"></div>

    <div class="reader-hud-bottom">
      <div class="glass-capsule reader-bottom-capsule" title="方向键 / 滚轮翻页 · H 隐藏栏 · R 换源 · F 全屏">
        <button type="button" class="reader-hud-btn" id="reader-prev-btn" data-action="reader-prev" aria-label="上一页">${icon('left', 16)}</button>
        <div class="reader-scrubber">
          <input id="reader-slider" type="range" min="1" max="${d.total}" value="${readerPage}" aria-label="阅读进度" aria-valuetext="第 ${readerPage} 页，共 ${d.total} 页" />
          <span class="reader-counter" id="reader-counter">${readerPage} / ${d.total}</span>
          <span class="reader-cache-text" id="reader-cache-text">已预载 ${readerCachedCount}/${d.total}</span>
        </div>
        <button type="button" class="reader-hud-btn" id="reader-next-btn" data-action="reader-next" aria-label="下一页">${icon('right', 16)}</button>
      </div>
    </div>
  </div>`;
  renderStatusToast();
}

function updateReaderHud() {
  if (!detail) return;
  const counter = document.querySelector('#reader-counter');
  const slider = document.querySelector<HTMLInputElement>('#reader-slider');
  const prevBtn = document.querySelector<HTMLButtonElement>('#reader-prev-btn');
  const nextBtn = document.querySelector<HTMLButtonElement>('#reader-next-btn');
  if (counter) counter.textContent = `${readerPage} / ${detail.total}`;
  if (slider) {
    slider.value = String(readerPage);
    slider.setAttribute('aria-valuetext', `第 ${readerPage} 页，共 ${detail.total} 页`);
  }
  if (prevBtn) prevBtn.disabled = readerPage <= 1;
  if (nextBtn) nextBtn.disabled = readerPage >= detail.total;
}

function makeReaderImageNode(galleryUrl: string, pageNum: number, total: number): HTMLDivElement {
  const box = document.createElement('div');
  box.className = 'reader-img-box';

  const overlay = document.createElement('div');
  overlay.className = 'reader-overlay-msg';
  overlay.innerHTML = `<div class="spinner"></div><span>正在加载第 ${pageNum} 页…</span>`;
  box.appendChild(overlay);

  const img = document.createElement('img');
  img.className = 'reader-img';
  img.alt = `第 ${pageNum} 页`;
  img.setAttribute('fetchpriority', 'high');
  img.decoding = 'async';
  img.style.opacity = '0';
  img.src = pageSrc(galleryUrl, pageNum, total, pageReloadNonces.get(pageNum));

  img.addEventListener('load', () => {
    overlay.remove();
    img.style.opacity = '1';
  });
  img.addEventListener('error', () => {
    overlay.innerHTML = `<span style="color:#ff6961">第 ${pageNum} 页加载失败（节点可能繁忙）</span>
      <button type="button" class="btn prominent" data-reload-specific="${pageNum}">换源重试</button>`;
  });

  box.appendChild(img);
  return box;
}

function updateReaderStage() {
  if (!detail) return;
  const d = detail;
  const stage = document.querySelector<HTMLDivElement>('#reader-stage');
  if (!stage) return;

  if (webtoonObserver) {
    webtoonObserver.disconnect();
    webtoonObserver = null;
  }

  const mode = settings.reader_mode;
  const fit = settings.fit_mode;
  stage.className = 'reader-stage';
  if (fit === 'width') stage.classList.add('fit-width');
  if (fit === 'original') stage.classList.add('fit-original');
  if (mode === 'double-rtl' || mode === 'double-ltr') stage.classList.add('double-mode');

  updateReaderHud();
  saveReadProgress(d.gallery, readerPage, d.total);
  predecodeUpcoming(d.gallery.url, readerPage, d.total);

  if (mode === 'webtoon') {
    stage.classList.add('webtoon-mode');
    stage.innerHTML = '';
    const frag = document.createDocumentFragment();
    for (let p = 1; p <= d.total; p++) {
      const slot = document.createElement('div');
      slot.className = 'webtoon-slot';
      slot.dataset.page = String(p);
      slot.innerHTML = `<span class="webtoon-page-tag">${p} / ${d.total}</span><div class="spinner"></div>`;
      frag.appendChild(slot);
    }
    stage.appendChild(frag);

    webtoonObserver = new IntersectionObserver(
      (recs) => {
        for (const rec of recs) {
          if (!rec.isIntersecting) continue;
          const slot = rec.target as HTMLDivElement;
          const p = Number(slot.dataset.page);
          if (!slot.dataset.loaded) {
            slot.dataset.loaded = '1';
            const img = document.createElement('img');
            img.alt = `第 ${p} 页`;
            img.decoding = 'async';
            img.src = pageSrc(d.gallery.url, p, d.total, pageReloadNonces.get(p));
            img.addEventListener('load', () => {
              slot.querySelector('.spinner')?.remove();
              slot.style.minHeight = 'auto';
            });
            img.addEventListener('error', () => {
              slot.querySelector('.spinner')?.remove();
              const btn = document.createElement('button');
              btn.type = 'button';
              btn.className = 'btn prominent';
              btn.textContent = `第 ${p} 页加载失败 · 换源重试`;
              btn.dataset.reloadSpecific = String(p);
              slot.appendChild(btn);
            });
            slot.appendChild(img);
          }
          if (Math.abs(p - readerPage) >= 1) {
            readerPage = p;
            updateReaderHud();
            saveReadProgress(d.gallery, readerPage, d.total);
            predecodeUpcoming(d.gallery.url, readerPage, d.total);
          }
        }
      },
      { root: stage, rootMargin: '900px 0px' },
    );
    stage.querySelectorAll('.webtoon-slot').forEach((el) => webtoonObserver?.observe(el));
    stage
      .querySelector<HTMLDivElement>(`.webtoon-slot[data-page="${readerPage}"]`)
      ?.scrollIntoView({ behavior: 'instant' as ScrollBehavior });
    return;
  }

  stage.innerHTML = '';
  stage.scrollTop = 0;
  const spread = document.createElement('div');
  spread.className = 'reader-spread';
  const pagesToShow: number[] = [readerPage];
  if ((mode === 'double-rtl' || mode === 'double-ltr') && readerPage + 1 <= d.total) {
    pagesToShow.push(readerPage + 1);
  }
  if (mode === 'double-rtl' && pagesToShow.length === 2) {
    pagesToShow.reverse();
  }
  for (const p of pagesToShow) {
    spread.appendChild(makeReaderImageNode(d.gallery.url, p, d.total));
  }
  stage.appendChild(spread);
}

function stepReader(delta: number) {
  if (!detail) return;
  const step =
    settings.reader_mode === 'double-rtl' || settings.reader_mode === 'double-ltr' ? 2 : 1;
  const next = Math.max(1, Math.min(detail.total, readerPage + delta * step));
  if (next === readerPage) return;
  readerPage = next;
  if (settings.reader_mode === 'webtoon') {
    document
      .querySelector<HTMLDivElement>(`.webtoon-slot[data-page="${readerPage}"]`)
      ?.scrollIntoView({ behavior: 'smooth' });
    updateReaderHud();
  } else {
    updateReaderStage();
  }
}

async function toggleFullscreen() {
  try {
    readerFullscreen = !readerFullscreen;
    await getCurrentWindow().setFullscreen(readerFullscreen);
  } catch {
    // ignore
  }
}

async function exitReader() {
  flushReadProgress();
  stopReaderTimers();
  if (readerFullscreen) {
    readerFullscreen = false;
    try {
      await getCurrentWindow().setFullscreen(false);
    } catch {
      // ignore
    }
  }
  view = 'detail';
  void api.syncReaderChrome(false);
  renderShell(false, true);
}

function openSettingsPage() {
  section = 'settings';
  view = 'settings';
  void api.cacheStats().then((st) => {
    cacheStatsData = st;
    if (view === 'settings') renderShell();
  });
  renderShell();
}

// ---------- Event Listeners ----------
app.addEventListener('submit', async (event) => {
  const form = event.target as HTMLFormElement;
  event.preventDefault();
  const fd = new FormData(form);

  if (form.id === 'search-form') {
    const raw = String(fd.get('q') ?? '').trim();
    if (/^https?:\/\/(e-hentai|exhentai)\.org\/g\//i.test(raw)) {
      void openDetail(raw);
      return;
    }
    query = raw;
    if (!isFeedSection(section)) section = 'front';
    void loadCatalog(null);
  } else if (form.id === 'settings-all-form') {
    try {
      settings = await api.saveSettings({
        ...settings,
        proxy_url: String(fd.get('proxy_url') ?? '').trim(),
        preload_count: Number(fd.get('preload_count') ?? 8),
        concurrency: Number(fd.get('concurrency') ?? 6),
        reader_mode: String(fd.get('reader_mode') ?? 'single') as AppSettings['reader_mode'],
        fit_mode: String(fd.get('fit_mode') ?? 'contain') as AppSettings['fit_mode'],
        cache_limit_mb: Number(fd.get('cache_limit_mb') ?? 1024),
        mem_cache_mb: Number(fd.get('mem_cache_mb') ?? 96),
        meta_cache_minutes: Number(fd.get('meta_cache_minutes') ?? 15),
      });
      cacheStatsData = await api.cacheStats();
      settingsNotice = { kind: 'ok', text: '设置已保存并立即生效。' };
      renderShell(false, false);
    } catch (e) {
      settingsNotice = { kind: 'error', text: errMsg(e) };
      renderShell(false, false);
    }
  } else if (form.id === 'cookie-import-form') {
    const dialog = document.querySelector<HTMLDialogElement>('#cookie-modal');
    const errBox = document.querySelector<HTMLDivElement>('#cookie-modal-error');
    const submitBtn = document.querySelector<HTMLButtonElement>('#cookie-submit-btn');
    if (errBox) errBox.textContent = '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = '验证中…';
    }
    try {
      session = await api.importCookies({
        rawCookie: String(fd.get('raw') ?? ''),
        memberId: String(fd.get('memberId') ?? ''),
        passHash: String(fd.get('passHash') ?? ''),
        igneous: String(fd.get('igneous') ?? ''),
      });
      dialog?.close();
      settingsNotice = {
        kind: session.has_igneous ? 'ok' : 'warn',
        text: session.ex_message || 'Cookie 已保存。',
      };
      renderShell();
    } catch (e) {
      if (errBox) errBox.textContent = errMsg(e);
      else showStatus(errMsg(e));
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = '验证并保存';
      }
    }
  }
});

app.addEventListener('change', (event) => {
  const el = event.target as HTMLElement;
  if (el.id === 'reader-mode-sel') {
    void persistSettingPatch({
      reader_mode: (el as HTMLSelectElement).value as AppSettings['reader_mode'],
    });
    updateReaderStage();
  } else if (el.id === 'reader-fit-sel') {
    void persistSettingPatch({
      fit_mode: (el as HTMLSelectElement).value as AppSettings['fit_mode'],
    });
    updateReaderStage();
  } else if (el.id === 'reader-slider') {
    const next = Number((el as HTMLInputElement).value);
    if (next >= 1 && detail && next <= detail.total) {
      readerPage = next;
      updateReaderStage();
    }
  }
});

app.addEventListener('input', (event) => {
  const el = event.target as HTMLElement;
  if (el.id === 'reader-slider' && detail) {
    const counter = document.querySelector('#reader-counter');
    if (counter) counter.textContent = `${(el as HTMLInputElement).value} / ${detail.total}`;
  }
});

app.addEventListener('click', async (event) => {
  const targetEl = event.target as HTMLElement;

  // Prevent accidentally executing the draggable bookmarklet inside the app webview
  if (targetEl.closest('.bookmarklet-pill')) {
    event.preventDefault();
    showStatus('请用鼠标按住「同步到 EhViewer」按钮，拖放到默认浏览器的书签栏上，再在 E-Hentai 页面点击它。');
    return;
  }

  // Reader click navigation zones (left = prev, right = next, center = toggle HUD)
  if (view === 'reader' && settings.reader_mode !== 'webtoon') {
    const interactive = targetEl.closest('button, select, input, .glass-capsule');
    if (!interactive) {
      const stage = document.querySelector('#reader-stage');
      if (stage && stage.contains(targetEl)) {
        const rect = stage.getBoundingClientRect();
        const relX = (event.clientX - rect.left) / rect.width;
        const isRtl = settings.reader_mode === 'double-rtl';
        if (relX < 0.32) stepReader(isRtl ? 1 : -1);
        else if (relX > 0.68) stepReader(isRtl ? -1 : 1);
        else {
          readerHudHidden = !readerHudHidden;
          document.querySelector('#reader-root')?.classList.toggle('hud-hidden', readerHudHidden);
        }
        return;
      }
    }
  }

  const button = targetEl.closest<HTMLButtonElement>('button');
  if (!button || button.disabled) return;

  if (button.dataset.removeHistory) {
    const url = button.dataset.removeHistory;
    try {
      const updated = await api.libraryRemoveHistory(url);
      if (updated) entries.set(url, updated);
      else entries.delete(url);
      showStatus('已从阅读历史移除。');
      renderShell(false, false);
    } catch (e) {
      showStatus(errMsg(e));
    }
    return;
  }
  if (button.dataset.open) {
    void openDetail(button.dataset.open);
    return;
  }
  if (button.dataset.openExternal) {
    try {
      await api.openExternal(button.dataset.openExternal);
    } catch (e) {
      showStatus(errMsg(e));
    }
    return;
  }
  if (button.dataset.readPage) {
    openReader(Number(button.dataset.readPage));
    return;
  }
  if (button.dataset.overviewPage !== undefined && detail) {
    void openDetail(detail.gallery.url, Number(button.dataset.overviewPage));
    return;
  }
  if (button.dataset.searchTag) {
    query = button.dataset.searchTag;
    section = 'front';
    void loadCatalog(null);
    return;
  }
  if (button.dataset.reloadSpecific) {
    const p = Number(button.dataset.reloadSpecific);
    pageReloadNonces.set(p, Date.now());
    updateReaderStage();
    showStatus(`正在为第 ${p} 页切换 H@H 节点重新加载…`);
    return;
  }
  if (button.dataset.nav) {
    const nextSec = button.dataset.nav as Section;
    section = nextSec;
    view = nextSec;
    settingsNotice = null;
    clearArmedDestructive();
    if (isFeedSection(nextSec)) {
      if (nextSec !== 'front') query = '';
      void loadCatalog(null);
    } else {
      renderShell();
    }
    return;
  }
  if (button.dataset.site) {
    const nextSite = button.dataset.site as Site;
    if (nextSite === settings.site) return;
    if (nextSite === 'private' && !session.has_igneous) {
      settingsNotice = {
        kind: 'warn',
        text: session.logged_in
          ? '尚未获取有效的里站通行证 (igneous)。切换清洁代理节点后点击「刷新里站通行证」即可。'
          : '访问里站需要先同步 E-Hentai 账号，点击下方「用默认浏览器同步」即可完成。',
      };
      openSettingsPage();
      return;
    }
    await persistSettingPatch({ site: nextSite });
    if (isFeedSection(section)) void loadCatalog(null);
    else renderShell();
    return;
  }
  if (button.dataset.themeChoice) {
    const nextTheme = button.dataset.themeChoice as AppSettings['theme'];
    await persistSettingPatch({ theme: nextTheme });
    syncThemeUiInPlace();
    return;
  }
  if (button.dataset.catBit) {
    const bit = Number(button.dataset.catBit);
    if (excludedCats.has(bit)) excludedCats.delete(bit);
    else excludedCats.add(bit);
    renderShell(false, false);
    return;
  }

  switch (button.dataset.action) {
    case 'toggle-sidebar':
      toggleSidebarInPlace();
      break;
    case 'cycle-theme': {
      const nextTheme: AppSettings['theme'] =
        settings.theme === 'system' ? 'light' : settings.theme === 'light' ? 'dark' : 'system';
      await persistSettingPatch({ theme: nextTheme });
      const label =
        nextTheme === 'system' ? '跟随系统' : nextTheme === 'light' ? '浅色模式' : '深色模式';
      showStatus(`外观主题：${label}`);
      syncThemeUiInPlace();
      break;
    }
    case 'toggle-scope':
      showScopeBar = !showScopeBar;
      renderShell(false, false);
      break;
    case 'clear-search':
      query = '';
      if (isFeedSection(section)) void loadCatalog(null);
      else renderShell();
      break;
    case 'clear-cats':
      excludedCats.clear();
      renderShell(false, false);
      break;
    case 'apply-cats':
      void loadCatalog(null, true);
      break;
    case 'refresh-catalog':
      void loadCatalog(cursor, true);
      break;
    case 'page-prev-cat':
      if (catalog?.previous) void loadCatalog(catalog.previous);
      break;
    case 'page-next-cat':
      if (catalog?.next) void loadCatalog(catalog.next);
      break;
    case 'back-list':
      ++requestSeq;
      view = section;
      errorText = '';
      loading = false;
      renderShell(true, true);
      break;
    case 'retry-detail':
      void openDetail(detailUrl, 0, true);
      break;
    case 'open-settings':
      openSettingsPage();
      break;
    case 'start-browser-sync':
      button.disabled = true;
      try {
        browserSync = await api.startBrowserSync(true);
        settingsNotice = {
          kind: 'ok',
          text: '已在系统默认浏览器打开 E-Hentai，等待同步传回 Cookie…',
        };
        renderShell();
      } catch (e) {
        button.disabled = false;
        settingsNotice = { kind: 'error', text: errMsg(e) };
        renderShell();
      }
      break;
    case 'stop-browser-sync':
      browserSync = null;
      void api.stopBrowserSync();
      renderShell();
      break;
    case 'copy-sync-snippet':
      if (browserSync) {
        try {
          await navigator.clipboard.writeText(browserSync.console_snippet);
          showStatus('已复制同步指令！切到默认浏览器的 E-Hentai 页面按 F12 → Console 粘贴回车即可。');
        } catch {
          showStatus('复制失败，请重试。');
        }
      }
      break;
    case 'open-login':
      try {
        await api.openLogin(false);
        showStatus('已打开内置登录窗口，登录后自动捕获 Cookie 并保留登录态。');
      } catch (e) {
        showStatus(errMsg(e));
      }
      break;
    case 'refresh-igneous':
      button.disabled = true;
      settingsNotice = { kind: 'warn', text: '正在使用当前网络干净请求里站申请 igneous…' };
      renderShell();
      try {
        const [summary, probe] = await api.refreshIgneous();
        session = summary;
        settingsNotice = {
          kind: probe.status === 'unlocked' ? 'ok' : 'warn',
          text: probe.message,
        };
      } catch (e) {
        settingsNotice = { kind: 'error', text: errMsg(e) };
      }
      renderShell();
      break;
    case 'logout':
      session = await api.logout();
      browserSync = null;
      if (settings.site === 'private') await persistSettingPatch({ site: 'public' });
      settingsNotice = { kind: 'ok', text: '已退出登录并清除本地会话。' };
      renderShell();
      break;
    case 'open-cookie-modal':
      modalReturnFocusSelector = '[data-action="open-cookie-modal"]';
      document.querySelector<HTMLDialogElement>('#cookie-modal')?.showModal();
      break;
    case 'close-cookie-modal':
      document.querySelector<HTMLDialogElement>('#cookie-modal')?.close();
      break;
    case 'toggle-pass-vis': {
      const input = document.querySelector<HTMLInputElement>('#c-hash');
      if (input) {
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        button.setAttribute('aria-pressed', String(show));
        button.innerHTML = icon(show ? 'eyeOff' : 'eye', 15);
      }
      break;
    }
    case 'clear-history':
      if (armedDestructive !== 'clear-history') {
        armDestructive('clear-history');
        renderShell(false, false);
        break;
      }
      clearArmedDestructive();
      try {
        const remaining = await api.libraryClearHistory();
        entries.clear();
        for (const e of remaining) entries.set(e.gallery.url, e);
        showStatus('阅读历史已清空（本地收藏完整保留）。');
        renderShell(false, true);
      } catch (e) {
        showStatus(errMsg(e));
      }
      break;
    case 'prune-cache':
      cacheStatsData = await api.pruneCache();
      showStatus('已按设定上限整理完成。');
      renderShell(false, false);
      break;
    case 'clear-cache':
      if (armedDestructive !== 'clear-cache') {
        armDestructive('clear-cache');
        renderShell(false, false);
        break;
      }
      clearArmedDestructive();
      cacheStatsData = await api.clearCache();
      predecodedUrls.clear();
      prefetchedDetailUrls.clear();
      showStatus('缓存已清空（离线下载完整保留）。');
      renderShell(false, false);
      break;
    case 'toggle-favorite':
      if (detail) {
        const wanted = !entries.get(detail.gallery.url)?.favorite;
        try {
          const updated = await api.libraryUpdate({
            gallery: detail.gallery,
            favorite: wanted,
            page: null,
            total: detail.total,
          });
          entries.set(detail.gallery.url, updated);
          showStatus(wanted ? '已加入本地收藏。' : '已移出本地收藏。');
          renderShell(false, false);
        } catch (e) {
          showStatus(errMsg(e));
        }
      }
      break;
    case 'share-detail':
      if (detail) void shareGallery(detail.gallery, false);
      break;
    case 'read-offline': {
      const gid = Number(button.dataset.gid);
      const item = downloads.get(gid);
      if (item) openOfflineReader(item);
      break;
    }
    case 'export-zip': {
      const gid = Number(button.dataset.gid);
      if (gid) void handleExportZip(gid);
      break;
    }
    case 'start-download':
      if (detail) {
        try {
          const item = await api.downloadStart(detail.gallery, detail.total);
          downloads.set(item.gallery.gid, item);
          showStatus('已开始离线下载全本。');
          renderShell();
        } catch (e) {
          showStatus(errMsg(e));
        }
      }
      break;
    case 'pause-download':
      await api.downloadPause(Number(button.dataset.gid));
      break;
    case 'resume-download': {
      const gid = Number(button.dataset.gid);
      const item = downloads.get(gid);
      if (item) {
        try {
          const updated = await api.downloadStart(item.gallery, item.total);
          downloads.set(gid, updated);
          renderShell();
        } catch (e) {
          showStatus(errMsg(e));
        }
      }
      break;
    }
    case 'delete-download': {
      const gid = Number(button.dataset.gid);
      const key = `del-${gid}`;
      if (armedDestructive !== key) {
        armDestructive(key);
        renderShell();
        break;
      }
      clearArmedDestructive();
      await api.downloadDelete(gid);
      downloads.delete(gid);
      showStatus('已删除离线下载文件。');
      renderShell();
      break;
    }
    case 'close-reader':
      void exitReader();
      break;
    case 'reader-prev':
      stepReader(-1);
      break;
    case 'reader-next':
      stepReader(1);
      break;
    case 'reload-page':
      pageReloadNonces.set(readerPage, Date.now());
      updateReaderStage();
      showStatus(`正在为第 ${readerPage} 页切换 H@H 节点重新加载…`);
      break;
    case 'toggle-fullscreen':
      void toggleFullscreen();
      break;
  }
});

// Mouse wheel page turning in Single / Double reader modes
let lastWheelFlipAt = 0;
app.addEventListener(
  'wheel',
  (event) => {
    if (view !== 'reader' || settings.reader_mode === 'webtoon') return;
    if (event.ctrlKey || Math.abs(event.deltaY) < 4) return;
    const stage = document.querySelector<HTMLDivElement>('#reader-stage');
    if (!stage || !stage.contains(event.target as Node)) return;

    const canScrollVert = stage.scrollHeight > stage.clientHeight + 6;
    const atTop = stage.scrollTop <= 4;
    const atBottom = stage.scrollTop + stage.clientHeight >= stage.scrollHeight - 4;

    if (canScrollVert) {
      if (event.deltaY > 0 && !atBottom) return;
      if (event.deltaY < 0 && !atTop) return;
    }

    event.preventDefault();
    const now = performance.now();
    if (now - lastWheelFlipAt < 140) return;
    lastWheelFlipAt = now;
    stepReader(event.deltaY > 0 ? 1 : -1);
  },
  { passive: false },
);

// Desktop Standard Keyboard Shortcuts (keyboards.md, sidebars.md, settings.md)
document.addEventListener('keydown', (event) => {
  const activeTag = (event.target as HTMLElement | null)?.tagName;
  const inInput = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';

  if (event.ctrlKey && event.key === ',') {
    event.preventDefault();
    if (view === 'reader') void exitReader().then(() => openSettingsPage());
    else openSettingsPage();
    return;
  }
  if (event.ctrlKey && (event.key.toLowerCase() === 'b' || event.key === '\\') && view !== 'reader') {
    event.preventDefault();
    toggleSidebarInPlace();
    return;
  }
  if (event.ctrlKey && event.key.toLowerCase() === 'f' && view !== 'reader') {
    event.preventDefault();
    document.querySelector<HTMLInputElement>('#search-input')?.focus();
    return;
  }
  if (event.altKey && event.key === 'ArrowLeft' && view === 'detail') {
    event.preventDefault();
    ++requestSeq;
    view = section;
    errorText = '';
    loading = false;
    renderShell(true);
    return;
  }

  if (view !== 'reader' || inInput || event.ctrlKey || event.altKey || event.metaKey) return;

  const isRtl = settings.reader_mode === 'double-rtl';
  switch (event.key) {
    case 'Escape':
      event.preventDefault();
      if (readerFullscreen) void toggleFullscreen();
      else void exitReader();
      break;
    case 'ArrowRight':
    case 'd':
    case 'D':
    case 'PageDown':
      event.preventDefault();
      stepReader(isRtl ? -1 : 1);
      break;
    case 'ArrowLeft':
    case 'a':
    case 'A':
    case 'PageUp':
      event.preventDefault();
      stepReader(isRtl ? 1 : -1);
      break;
    case ' ':
      if (settings.reader_mode !== 'webtoon') {
        event.preventDefault();
        stepReader(1);
      }
      break;
    case 'r':
    case 'R':
      event.preventDefault();
      pageReloadNonces.set(readerPage, Date.now());
      updateReaderStage();
      showStatus(`正在为第 ${readerPage} 页切换 H@H 节点重新加载…`);
      break;
    case 'h':
    case 'H':
      event.preventDefault();
      readerHudHidden = !readerHudHidden;
      document.querySelector('#reader-root')?.classList.toggle('hud-hidden', readerHudHidden);
      break;
    case 'f':
    case 'F':
    case 'F11':
      event.preventDefault();
      void toggleFullscreen();
      break;
  }
});

// ---------- Bootstrap ----------
async function bootstrap() {
  try {
    const [loadedSettings, loadedSession, loadedEntries, loadedDownloads, loadedCache] =
      await Promise.all([
        api.getSettings(),
        api.getSession(),
        api.libraryList(),
        api.downloadList(),
        api.cacheStats(),
      ]);
    settings = loadedSettings;
    session = loadedSession;
    cacheStatsData = loadedCache;
    try {
      const winTheme = await getCurrentWindow().theme();
      if (winTheme === 'dark' || winTheme === 'light') {
        osTheme = winTheme;
      }
    } catch {
      // fallback to matchMedia
    }
    applyTheme(settings.theme);
    for (const e of loadedEntries) entries.set(e.gallery.url, e);
    for (const d of loadedDownloads) downloads.set(d.gallery.gid, d);

    if (settings.site === 'private' && !session.has_igneous) {
      settings.site = 'public';
    }
  } catch (e) {
    showStatus(`初始化失败：${errMsg(e)}`);
  }

  await listen<SessionSummary>('auth-updated', (event) => {
    session = event.payload;
    browserSync = null;
    settingsNotice = {
      kind: session.has_igneous ? 'ok' : 'warn',
      text: session.ex_message || '账号同步成功！',
    };
    showStatus(
      session.has_igneous
        ? '同步成功，表站与里站均已解锁！'
        : '表站登录态已同步成功；里站状态请查看账号页面说明。',
    );
    if (view !== 'reader') renderShell();
  });

  await listen<DownloadItem>('download-progress', (event) => {
    downloads.set(event.payload.gallery.gid, event.payload);
    if (view === 'downloads' || (view === 'detail' && detail?.gallery.gid === event.payload.gallery.gid)) {
      renderShell();
    }
  });

  await listen<number>('download-removed', (event) => {
    downloads.delete(event.payload);
    if (view === 'downloads') renderShell();
  });

  await listen<'light' | 'dark'>('os-theme-changed', (event) => {
    osTheme = event.payload === 'dark' ? 'dark' : 'light';
    if (settings.theme === 'system') {
      applyTheme('system');
      if (view !== 'reader') syncThemeUiInPlace();
    }
  });

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (ev) => {
    osTheme = ev.matches ? 'dark' : 'light';
    if (settings.theme === 'system') {
      applyTheme('system');
      if (view !== 'reader') syncThemeUiInPlace();
    }
  });

  // Hover-to-prefetch gallery details & preview thumbnails after 140ms hover
  app.addEventListener('pointerover', (event) => {
    const card = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>('.gallery-card[data-open]');
    const url = card?.dataset.open;
    if (!url || prefetchedDetailUrls.has(url)) return;
    if (hoverPrefetchTimer !== null) window.clearTimeout(hoverPrefetchTimer);
    hoverPrefetchTimer = window.setTimeout(() => {
      hoverPrefetchTimer = null;
      if (prefetchedDetailUrls.size > 64) {
        const first = prefetchedDetailUrls.values().next().value;
        if (first) prefetchedDetailUrls.delete(first);
      }
      prefetchedDetailUrls.add(url);
      void api.prefetchDetail(url).catch(() => {
        prefetchedDetailUrls.delete(url);
      });
    }, 140);
  });

  app.addEventListener('pointerout', (event) => {
    const card = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>('.gallery-card[data-open]');
    if (card && hoverPrefetchTimer !== null) {
      window.clearTimeout(hoverPrefetchTimer);
      hoverPrefetchTimer = null;
    }
  });

  window.addEventListener('beforeunload', flushReadProgress);
  initContextMenu();

  // Wait briefly (up to 160ms) for cached homepage to render while window is still hidden,
  // then reveal atomically with exact synced titlebar & theme (zero flash!)
  const firstCatalog = loadCatalog(null);
  await Promise.race([
    firstCatalog,
    new Promise<void>((resolve) => window.setTimeout(resolve, 160)),
  ]);
  if (!document.querySelector('.app-shell')) {
    loading = true;
    renderShell(false, false);
  }
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      void api.showMainWindow();
    });
  });
}

// ---------- Native Popover Liquid Glass Context Menu ----------
type CtxItemSpec =
  | { kind: 'sep' }
  | {
      kind: 'cmd';
      label: string;
      iconName: string;
      danger?: boolean;
      run: () => void | Promise<void>;
    };

let ctxOpener: HTMLElement | null = null;
let ctxCommands: Array<() => void | Promise<void>> = [];

function ensureContextMenuDom(): { anchor: HTMLDivElement; menu: HTMLDivElement } {
  let anchor = document.querySelector<HTMLDivElement>('#ctx-anchor');
  let menu = document.querySelector<HTMLDivElement>('#ctx-menu');
  if (!anchor) {
    anchor = document.createElement('div');
    anchor.id = 'ctx-anchor';
    anchor.setAttribute('aria-hidden', 'true');
    document.body.appendChild(anchor);
  }
  if (!menu) {
    menu = document.createElement('div');
    menu.id = 'ctx-menu';
    menu.setAttribute('popover', 'auto');
    document.body.appendChild(menu);

    menu.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('button[data-ctx-idx]');
      if (!btn) return;
      const idx = Number(btn.dataset.ctxIdx);
      const fn = ctxCommands[idx];
      try {
        menu?.hidePopover();
      } catch {
        // ignore
      }
      if (fn) void fn();
    });

    menu.addEventListener('keydown', (e) => {
      const items = [...menu!.querySelectorAll<HTMLButtonElement>('button.ctx-item')];
      if (!items.length) return;
      const current = items.indexOf(document.activeElement as HTMLButtonElement);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        items[(current + 1 + items.length) % items.length]?.focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        items[(current - 1 + items.length) % items.length]?.focus();
      } else if (e.key === 'Home') {
        e.preventDefault();
        items[0]?.focus();
      } else if (e.key === 'End') {
        e.preventDefault();
        items[items.length - 1]?.focus();
      } else if (e.key === 'Tab') {
        try {
          menu?.hidePopover();
        } catch {
          // ignore
        }
      }
    });

    menu.addEventListener('toggle', (e) => {
      const ev = e as ToggleEvent;
      if (ev.newState === 'closed' && ctxOpener) {
        const prev = ctxOpener;
        ctxOpener = null;
        if (prev.isConnected) prev.focus({ preventScroll: true });
      }
    });
  }
  return { anchor, menu };
}

function showContextMenu(
  x: number,
  y: number,
  label: string,
  specs: CtxItemSpec[],
  darkSurface = false,
  opener: HTMLElement | null = null,
) {
  const { anchor, menu } = ensureContextMenuDom();
  ctxOpener = opener;
  ctxCommands = [];

  const supportsFocusgroup = 'focusgroup' in HTMLElement.prototype;
  const rowsHtml = specs
    .map((spec) => {
      if (spec.kind === 'sep') return '<hr aria-hidden="true" />';
      const idx = ctxCommands.push(spec.run) - 1;
      const roleAttr = supportsFocusgroup ? '' : ' role="menuitem"';
      return `<button type="button" class="ctx-item${spec.danger ? ' danger' : ''}" data-ctx-idx="${idx}"${roleAttr}>${icon(spec.iconName, 14)}<span>${esc(spec.label)}</span></button>`;
    })
    .join('');

  menu.classList.toggle('ctx-dark', darkSurface);
  const menuRoleAttr = supportsFocusgroup ? '' : ' role="menu"';
  menu.innerHTML = `<div class="ctx-list" focusgroup="menu nomemory"${menuRoleAttr} aria-label="${esc(label)}">${rowsHtml}</div>`;

  anchor.style.left = `${x}px`;
  anchor.style.top = `${y}px`;

  try {
    if (menu.matches(':popover-open')) menu.hidePopover();
    (menu as HTMLElement & { showPopover: (opts?: { source?: HTMLElement }) => void }).showPopover({
      source: anchor,
    });
  } catch {
    menu.showPopover();
  }

  // Fallback viewport clamping if CSS anchor positioning isn't active
  if (!CSS.supports('position-area', 'block-end')) {
    const rect = menu.getBoundingClientRect();
    const clampedX = Math.max(8, Math.min(x, window.innerWidth - rect.width - 8));
    const clampedY = Math.max(8, Math.min(y, window.innerHeight - rect.height - 8));
    menu.style.left = `${clampedX}px`;
    menu.style.top = `${clampedY}px`;
  }
}

function initContextMenu() {
  document.addEventListener('contextmenu', (event) => {
    const target = event.target as HTMLElement | null;
    if (!target) return;

    // Keep native Cut/Copy/Paste context menu inside editable inputs & textareas
    if (target.closest('input, textarea, [contenteditable="true"]')) return;

    // 1. Right-click inside Immersive Reader on page stage
    if (view === 'reader' && detail) {
      event.preventDefault();
      const d = detail;
      const slot = target.closest<HTMLElement>('.webtoon-slot[data-page]');
      const targetPage = slot ? Number(slot.dataset.page) : readerPage;
      const dl = downloads.get(d.gallery.gid);
      const specs: CtxItemSpec[] = [
        {
          kind: 'cmd',
          label: `保存第 ${targetPage} 页图片…`,
          iconName: 'save',
          run: () => handleSaveReaderPage(d.gallery.url, targetPage, d.gallery.title),
        },
        {
          kind: 'cmd',
          label: `换源重载第 ${targetPage} 页`,
          iconName: 'refresh',
          run: () => {
            pageReloadNonces.set(targetPage, Date.now());
            updateReaderStage();
            showStatus(`正在为第 ${targetPage} 页切换 H@H 节点重新加载…`);
          },
        },
        { kind: 'sep' },
        {
          kind: 'cmd',
          label: '分享画廊（复制标题与链接）',
          iconName: 'share',
          run: () => shareGallery(d.gallery, false),
        },
        {
          kind: 'cmd',
          label: '仅复制画廊链接',
          iconName: 'link',
          run: () => shareGallery(d.gallery, true),
        },
      ];
      if (dl && dl.completed > 0) {
        specs.push(
          { kind: 'sep' },
          {
            kind: 'cmd',
            label: '导出 ZIP / CBZ 压缩包…',
            iconName: 'archive',
            run: () => handleExportZip(d.gallery.gid),
          },
        );
      }
      showContextMenu(event.clientX, event.clientY, '阅读器操作', specs, true, target);
      return;
    }

    // 2. Right-click on any Gallery Card (Homepage / Popular / Watched / Favorites / History)
    const card = target.closest<HTMLButtonElement>('.gallery-card[data-open]');
    if (card?.dataset.open) {
      event.preventDefault();
      const url = card.dataset.open;
      const g = galleryIndex.get(url) ?? entries.get(url)?.gallery;
      if (!g) return;
      const entry = entries.get(url);
      const dl = downloads.get(g.gid);
      const isFav = Boolean(entry?.favorite);
      const isOfflineReady = Boolean(dl && dl.completed > 0);
      const inHistory = view === 'history';

      const specs: CtxItemSpec[] = [
        {
          kind: 'cmd',
          label: '打开画廊详情',
          iconName: 'eye',
          run: () => openDetail(g.url),
        },
        {
          kind: 'cmd',
          label: isOfflineReady ? '直接离线阅读' : entry && entry.page > 1 ? `继续阅读 · 第 ${entry.page} 页` : '立即开始阅读',
          iconName: 'book',
          run: async () => {
            if (dl && dl.completed > 0) {
              openOfflineReader(dl);
              return;
            }
            await openDetail(g.url);
            if (detail && detail.total > 0) {
              const p = entry && entry.page > 0 && entry.page <= detail.total ? entry.page : 1;
              openReader(p);
            }
          },
        },
        {
          kind: 'cmd',
          label: isFav ? '移出本地收藏' : '加入本地收藏',
          iconName: 'bookmark',
          run: async () => {
            try {
              const updated = await api.libraryUpdate({
                gallery: g,
                favorite: !isFav,
                page: null,
                total: g.pages || null,
              });
              entries.set(g.url, updated);
              showStatus(!isFav ? '已加入本地收藏。' : '已移出本地收藏。');
              if (view === 'favorites') renderShell(false, false);
            } catch (e) {
              showStatus(errMsg(e));
            }
          },
        },
      ];

      if (isOfflineReady && dl) {
        specs.push({
          kind: 'cmd',
          label: '导出 ZIP / CBZ 压缩包…',
          iconName: 'archive',
          run: () => handleExportZip(g.gid),
        });
      } else {
        specs.push({
          kind: 'cmd',
          label: '离线下载全本',
          iconName: 'download',
          run: async () => {
            try {
              let total = g.pages;
              if (!total) {
                const d = await api.detail(g.url, 0, false);
                total = d.total;
              }
              const item = await api.downloadStart(g, total);
              downloads.set(item.gallery.gid, item);
              showStatus('已开始后台 6 并发离线下载。');
            } catch (e) {
              showStatus(errMsg(e));
            }
          },
        });
      }

      specs.push(
        { kind: 'sep' },
        {
          kind: 'cmd',
          label: '分享画廊（复制标题与链接）',
          iconName: 'share',
          run: () => shareGallery(g, false),
        },
        {
          kind: 'cmd',
          label: '仅复制画廊链接',
          iconName: 'link',
          run: () => shareGallery(g, true),
        },
        {
          kind: 'cmd',
          label: '在浏览器打开',
          iconName: 'globe',
          run: () => api.openExternal(g.url),
        },
      );

      if (inHistory) {
        specs.push(
          { kind: 'sep' },
          {
            kind: 'cmd',
            label: '移出阅读历史',
            iconName: 'trash',
            danger: true,
            run: async () => {
              const updated = await api.libraryRemoveHistory(g.url);
              if (updated) entries.set(g.url, updated);
              else entries.delete(g.url);
              showStatus('已从阅读历史移除。');
              renderShell(false, false);
            },
          },
        );
      }

      showContextMenu(event.clientX, event.clientY, '画廊快捷操作', specs, false, card);
      return;
    }

    // 3. Suppress ugly raw WebView2 context menu on all other non-editable app surfaces
    event.preventDefault();
  });
}

void bootstrap();
