<div align="center">

<img src="docs/images/icon.png" alt="EhViewer Desktop Icon" width="104" height="104" />

# EhViewer Desktop

**轻量、极速、原生体验的 Windows 桌面端 E-Hentai / ExHentai 阅读器**  
**A fast, native-feeling Windows desktop reader for E-Hentai & ExHentai**

[![Release](https://img.shields.io/github/v/release/uncat2310/ehviewer-desktop?style=flat-square&color=006ad6)](https://github.com/uncat2310/ehviewer-desktop/releases/latest)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11%20x64-1f2937?style=flat-square)](https://github.com/uncat2310/ehviewer-desktop/releases)
[![Built with Tauri](https://img.shields.io/badge/Tauri%202-Rust%20%2B%20TypeScript-f59e0b?style=flat-square)](https://v2.tauri.app/)
[![License](https://img.shields.io/badge/license-GPL--3.0--only-157a3c?style=flat-square)](https://www.gnu.org/licenses/gpl-3.0.html)

**[简体中文](#简体中文) · [English](#english)**

</div>

---

## 简体中文

**EhViewer Desktop** 是基于 **Rust + Tauri 2 + TypeScript** 打造的 Windows 原生桌面客户端。界面遵循克制、通透的现代桌面设计语言（暖白/深墨内容画布 + 悬浮毛玻璃导航与独立胶囊阅读控制栏），并内建独立的高速 HTTP/2 图片预热与分池缓存引擎，让浏览、搜索、阅读与离线收藏都如本地相册般顺滑。

### 界面预览

> 说明：以下预览图均使用脱敏占位账号与原创示例插画渲染，不含任何个人隐私信息。

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/images/preview-gallery-light.png" alt="浅色画廊与毛玻璃右键菜单" />
      <br />
      <sub><b>画廊主视图（浅色）</b> · 悬浮侧栏、居中双站切换与原生 Popover 毛玻璃右键菜单</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/images/preview-reader.png" alt="沉浸式双页阅读器" />
      <br />
      <sub><b>沉浸式阅读器</b> · 双页日漫 / 条漫切换、独立悬浮胶囊 HUD 与极速预载</sub>
    </td>
  </tr>
  <tr>
    <td align="center" colspan="2">
      <img src="docs/images/preview-settings-dark.png" alt="深色账号设置与缓存管理" width="76%" />
      <br />
      <sub><b>账号与缓存设置（深色）</b> · 自动里站通行证同步、三态主题与磁盘/内存分池缓存可视化</sub>
    </td>
  </tr>
</table>

### 核心特性

- **极速图片与缓存引擎**：通过自定义 `ehimg://` 协议直接由 Rust 后端拉流，支持 HTTP/2 18 槽位缩略图并发预热、分池有界内存 LRU 缓存、零多余元数据异步磁盘缓存与 7 秒 H@H (`?nl=`) 自动切线重试；支持列表与详情元数据持久化缓存，并可在设置中自定义 TTL、磁盘与内存上限。
- **无痛表站 / 里站同步**：支持直接复用系统默认浏览器登录态一键回传（`GET /sync`），并自动探测获取里站通行证（`igneous`）；同时也保留内置 WebView2 登录窗口与手动粘贴 Cookie 兜底方案。
- **多模式沉浸阅读器**：支持 **单页**、**双页 · 日漫（右至左）**、**双页 · 左至右** 与 **条漫长图** 四种阅读模式，适配适应窗口 / 适应宽度 / 原始尺寸缩放；支持鼠标滚轮与键盘丝滑翻页，点击画面或短暂停留自动隐去悬浮胶囊控制栏。
- **定制毛玻璃右键菜单**：画廊卡片与阅读器画面均内置原生 Popover 毛玻璃右键菜单，支持继续/离线阅读、一键分享画廊（标题 + 链接 / 仅链接）、另存当前原图、切换 H@H 节点重载、导出压缩包与移除历史记录。
- **高速离线下载与归档导出**：6 并发下载器自动断点续传，下载完成后直接本地 0ms 秒开离线阅读，并支持通过纯 Rust UTF-8 引擎一键导出为 `.zip` / `.cbz` 漫画归档备份。
- **Windows 原生外观体验**：支持 **跟随系统 / 浅色 / 深色** 三态主题；启动期预注入 DWM 标题栏颜色与 WebView2 底色，切换主题时单帧原子同步，彻底告别启动与切色时的闪烁或割裂感。

### 下载安装

前往 [Releases 页面](https://github.com/uncat2310/ehviewer-desktop/releases/latest) 下载最新版本（当前为 **`v1.5.2`**）：

| 版本 | 文件名 | 说明 |
| :--- | :--- | :--- |
| **绿色免安装版（推荐）** | `EhViewer-Desktop_1.5.2_x64_portable.exe` | 单文件双击即用，无需安装；配置与缓存自动保存于 `%LOCALAPPDATA%\org.ehviewer.desktop\` |
| **标准安装版** | `EhViewer-Desktop_1.5.2_x64-setup.exe` | 标准 Windows NSIS 安装包，自动创建开始菜单与桌面快捷方式 |

> 系统要求：Windows 10 / 11 (x64)，内置或已安装 Microsoft Edge WebView2 Runtime（Windows 11 默认自带）。

### 快捷键一览

| 场景 | 快捷键 | 功能 |
| :--- | :--- | :--- |
| **全局** | `Ctrl + K` / `/` | 聚焦顶部搜索框（支持关键词、标签与画廊链接直达） |
| **全局** | `Ctrl + \` | 展开 / 收起左侧悬浮导航栏 |
| **阅读器** | `←` / `→` / `A` / `D` / `Space` / 滚轮 | 上一页 / 下一页（日漫双页模式自动反向匹配阅读方向） |
| **阅读器** | `Home` / `End` | 跳至首页 / 末页 |
| **阅读器** | `F` | 切换全屏沉浸模式 |
| **阅读器** | `H` | 显示 / 隐藏悬浮胶囊控制栏 |
| **阅读器** | `R` | 切换 H@H 节点重新加载当前页 |
| **阅读器** | `Esc` | 退出全屏或返回画廊详情 |

### 关于里站（ExHentai）访问说明

- 软件默认自动跟随系统代理 / TUN 分流，也支持在「账号与设置」中单独填写 HTTP / SOCKS5 代理地址。
- 若已登录表站但里站仍无法解锁，通常是因为当前出口 IP 处于 ExHentai 封禁池或受限区域；将 `exhentai.org` 与 `e-hentai.org` 分流至清洁的代理节点后，点击设置中的 **「刷新里站通行证」** 即可自动获取 `igneous`。

### 本地开发与构建

```bash
# 环境要求：Node.js 20+、Rust Stable (MSVC)、WebView2 Runtime
npm install

# 启动开发模式（热重载）
npm run tauri dev

# 构建免安装单文件与安装包
npm run tauri build

# 运行 Rust 单元测试
cargo test --manifest-path src-tauri/Cargo.toml
```

---

## English

**EhViewer Desktop** is a fast, lightweight native Windows desktop client for **E-Hentai** and **ExHentai**, built with **Rust, Tauri 2, and TypeScript**. It pairs a calm, symmetrical desktop layout (opaque archival content canvas with frosted Liquid Glass navigation and detached reader capsules) with a dedicated Rust HTTP/2 image caching engine for near-instant browsing, reading, and offline archiving.

### Screenshots

> Note: All showcase screenshots are rendered with sanitized placeholder credentials and original SFW sample artwork.

- **Gallery Grid & Frosted Context Menu (Light)** — see preview above (`docs/images/preview-gallery-light.png`)
- **Immersive Double-Page Reader** — see preview above (`docs/images/preview-reader.png`)
- **Account, Theme & Cache Controls (Dark)** — see preview above (`docs/images/preview-settings-dark.png`)

### Key Features

- **High-Speed Image & Metadata Engine**: Custom `ehimg://` protocol served directly from Rust with an 18-slot HTTP/2 thumbnail pre-warmer, split bounded RAM LRU cache, async disk cache, 7-second H@H (`?nl=`) node failover, and configurable persistent catalog/detail metadata caching.
- **Frictionless Sign-In & ExHentai Sync**: Reuse your default browser session with one-click local sync (`GET /sync`) and automatic ExHentai `igneous` cookie probing, plus built-in WebView2 login and manual cookie import fallbacks.
- **Multi-Mode Immersive Reader**: Switch seamlessly between **Single Page**, **Double Page (Manga RTL)**, **Double Page (LTR)**, and **Webtoon** vertical scroll, with fit-to-window / fit-to-width / original scaling, mouse-wheel & keyboard paging, and auto-hiding Clear Liquid Glass HUD capsules.
- **Bespoke Popover Context Menus**: Right-click any gallery card or reader page for quick actions—resume or read offline, share gallery title & URL, save the current full-res image, reload via an alternate H@H node, export to archive, or remove from history.
- **Parallel Offline Downloads & ZIP/CBZ Export**: 6-worker parallel downloader with instant local offline reading and a pure-Rust UTF-8 archive exporter (`.zip` / `.cbz`) via the native Windows Save dialog.
- **Native Windows 11 Polish**: **System / Light / Dark** appearance modes with pre-applied DWM titlebar tinting and atomic single-frame theme switching—zero startup flash and zero titlebar color lag.

### Download

Grab the latest release (**`v1.5.2`**) from [GitHub Releases](https://github.com/uncat2310/ehviewer-desktop/releases/latest):

- **Portable Single EXE (Recommended)**: `EhViewer-Desktop_1.5.2_x64_portable.exe` — run directly with no installation required (app data is stored under `%LOCALAPPDATA%\org.ehviewer.desktop\`).
- **Windows Installer**: `EhViewer-Desktop_1.5.2_x64-setup.exe` — standard NSIS installer.

### Keyboard Shortcuts

| Context | Shortcut | Action |
| :--- | :--- | :--- |
| **Global** | `Ctrl + K` / `/` | Focus search bar (keywords, tags, or direct gallery URL) |
| **Global** | `Ctrl + \` | Toggle floating sidebar |
| **Reader** | `←` / `→` / `A` / `D` / `Space` / Wheel | Previous / next page (automatically reversed in Manga RTL mode) |
| **Reader** | `Home` / `End` | Jump to first / last page |
| **Reader** | `F` | Toggle fullscreen |
| **Reader** | `H` | Toggle HUD capsules |
| **Reader** | `R` | Reload current page from alternate H@H node |
| **Reader** | `Esc` | Exit fullscreen or return to gallery details |

### ExHentai Access Note

By default, EhViewer Desktop follows your system proxy / TUN routing (or you can specify a custom HTTP/SOCKS5 proxy in **Settings**). If you are signed into E-Hentai but ExHentai does not unlock, route `e-hentai.org` and `exhentai.org` through a clean, non-shared egress IP and click **Refresh ExHentai Pass** in Settings.

### Development & Build

```bash
# Prerequisites: Node.js 20+, Rust Stable (MSVC), WebView2 Runtime
npm install
npm run tauri dev
npm run tauri build
cargo test --manifest-path src-tauri/Cargo.toml
```

### License

Distributed under the [GPL-3.0-only](https://www.gnu.org/licenses/gpl-3.0.html) license.
