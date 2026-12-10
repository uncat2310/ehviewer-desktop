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
      <sub><b>画廊主视图（浅色）</b> · 无边框统一顶栏与品牌 Logo、极简侧栏、悬浮分类筛选与完整页码跳转</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/images/preview-reader.png" alt="沉浸式阅读器" />
      <br />
      <sub><b>沉浸式阅读器</b> · 精炼悬浮毛玻璃胶囊、无嵌套极简下拉、定制进度条与点击跳页</sub>
    </td>
  </tr>
  <tr>
    <td align="center" colspan="2">
      <img src="docs/images/preview-settings-dark.png" alt="深色离线下载与账号设置" width="76%" />
      <br />
      <sub><b>离线下载与深色主题</b> · 固定列像素对齐下载行、就地刷新进度、一键阅读与 ZIP/CBZ 压缩包导出</sub>
    </td>
  </tr>
</table>

### 核心特性

- **极速图片与缓存引擎**：通过自定义 `ehimg://` 协议直接由 Rust 后端拉流，支持 HTTP/2 18 槽位缩略图并发预热、分池有界内存 LRU 缓存、零多余元数据异步磁盘缓存与 7 秒 H@H (`?nl=`) 自动切线重试；支持列表与详情元数据持久化缓存，并可在设置中自定义 TTL、磁盘与内存上限。
- **完整云端收藏与本地双轨收藏**：登录后可在画廊详情页或任意卡片右键菜单直接添加到 E-Hentai / ExHentai 云端收藏（支持 0–9 自定义彩色收藏夹、云端备注与移出），并在「我的收藏 → 云端收藏」按分类筛选与搜索；同时保留离线可用的本地收藏。
- **自动检测更新与一键原地升级**：在「账号与设置」中内置软件更新模块，支持启动时后台静默检测 GitHub 新版本、手动检查更新与一键下载校验原地替换重启，自动继承代理设置。
- **完整分页跳转与标签进度记忆**：底部提供首页 / 上一页 / 智能页码 / 下一页 / 尾页与输入页码直达（近距精确步进 + 远距单请求范围定位）；在侧栏切换不同频道或表/里站时自动记忆各标签当前页码与滚动位置，切回 0ms 还原不重置。
- **悬浮毛玻璃筛选与右键菜单**：分类筛选采用原生 Popover + CSS Anchor Positioning 悬浮毛玻璃面板，关闭自动生效、不挤动列表布局；画廊卡片与阅读器均配备定制毛玻璃右键菜单，支持一键分享、另存原图、换源重载与压缩包导出。
- **多模式沉浸阅读器**：支持 **单页**、**双页 · 日漫（右至左）**、**双页 · 左至右** 与 **条漫长图** 四种模式；顶部 Clear Liquid Glass 胶囊集成无嵌套边框模式切换，底部配备定制进度滑块、点击页码直跳与紧凑预载状态指示。
- **原图画质保护与实时配额监控**：支持在设置中一键切换 **标准 / 优先原图 / 严格原图** 三档画质；原图模式自动启用温和并发与智能退避重试，开启「严格原图」遇限流自动暂停绝不悄悄降级低清图；账号设置内置实时 **图片配额（Image Limits）** 进度条与恢复速率查看。
- **官方原图归档直下（Archive Download）**：在画廊详情页点击「官方原包」或卡片右键菜单即可读取 E-Hentai 官方归档体积与实时所需 GP / Credits 费用，支持先选本地保存路径再向官方归档服务器发起流式 `.zip` 直下（取消保存 0 扣费）。
- **像素对齐离线下载与归档导出**：并发离线下载自动断点续传，进度就地无闪烁刷新；支持本地 0ms 秒开离线阅读，并可通过纯 Rust UTF-8 引擎一键导出为 `.zip` / `.cbz` 漫画归档备份。
- **Windows 11 无边框原生质感**：统一 48px 磨砂顶栏集成醒目品牌 Logo、表/里站居中切换与原生比例窗口控制键，配合 Windows 11 原生圆角与单帧原子三态主题切换，彻底告别启动与切色闪烁。

### 下载使用

前往 [Releases 页面](https://github.com/uncat2310/ehviewer-desktop/releases/latest) 下载最新版本（当前为 **`v1.8.0`**）：

| 文件名 | 说明 |
| :--- | :--- |
| `EhViewer-Desktop_1.8.0_x64_portable.exe` | **绿色单文件免安装版** · 下载双击即用，无需安装；支持设置内一键自动更新，配置与缓存自动保存于 `%LOCALAPPDATA%\org.ehviewer.desktop\` |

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

# 构建绿色单文件程序（输出位于 src-tauri/target/release/ehviewer-desktop.exe）
npm run tauri build

# 运行 Rust 单元测试
cargo test --manifest-path src-tauri/Cargo.toml
```

---

## English

**EhViewer Desktop** is a fast, lightweight native Windows desktop client for **E-Hentai** and **ExHentai**, built with **Rust, Tauri 2, and TypeScript**. It pairs a calm, symmetrical desktop layout (opaque archival content canvas with frosted Liquid Glass navigation and detached reader capsules) with a dedicated Rust HTTP/2 image caching engine for near-instant browsing, reading, and offline archiving.

### Screenshots

> Note: All showcase screenshots are rendered with sanitized placeholder credentials and original SFW sample artwork.

- **Gallery Grid, Floating Filter & Pagination (Light)** — see preview above (`docs/images/preview-gallery-light.png`)
- **Immersive Reader & Clear Glass HUD** — see preview above (`docs/images/preview-reader.png`)
- **Aligned Offline Downloads (Dark)** — see preview above (`docs/images/preview-settings-dark.png`)

### Key Features

- **High-Speed Image & Metadata Engine**: Custom `ehimg://` protocol served directly from Rust with an 18-slot HTTP/2 thumbnail pre-warmer, split bounded RAM LRU cache, async disk cache, 7-second H@H (`?nl=`) node failover, and configurable persistent catalog/detail metadata caching.
- **Frictionless Sign-In & ExHentai Sync**: Reuse your default browser session with one-click local sync (`GET /sync`) and automatic ExHentai `igneous` cookie probing, plus built-in WebView2 login and manual cookie import fallbacks.
- **Full Cloud & Local Favorites**: Add, categorize across all 10 color-coded E-Hentai/ExHentai favorite folders (0–9), attach notes, or remove cloud favorites right from the detail view or any card's context menu, and filter/search by folder in **Favorites → Cloud Favorites** alongside offline-ready Local Favorites.
- **Auto-Update Check & One-Click In-Place Upgrade**: Quietly checks GitHub Releases on startup (toggleable in **Settings**), streams the verified portable binary over your configured proxy, swaps the executable atomically with rollback safety, and relaunches automatically.
- **Full Pagination, Page Jump & Per-Tab Memory**: Navigate with First / Prev / numbered page pills / Next / Last and direct page jump (exact cursor stepping for nearby pages, single-request range jump for distant pages), while preserving each tab's exact page and scroll offset across sidebar switches with 0ms instant restore.
- **Floating Filter Popover & Bespoke Context Menus**: Native Popover + CSS Anchor Positioning category filter with spring motion and auto-apply on dismiss, plus frosted context menus on gallery cards and reader pages for sharing, saving full-res images, H@H reload, and ZIP/CBZ export.
- **Multi-Mode Immersive Reader**: Switch seamlessly between **Single Page**, **Double Page (Manga RTL)**, **Double Page (LTR)**, and **Webtoon** vertical scroll inside a refined Clear Liquid Glass HUD featuring borderless controls, a custom precision scrubber, clickable inline page jump, and a compact preload indicator.
- **Original Image Protection & Real-Time Quota**: Switch between **Standard**, **Prefer Original**, and **Strict Original** quality modes right in **Settings** — with gentle concurrency and automatic backoff to prevent burst throttling, zero silent resolution downgrade in Strict mode, and a live **Image Limits** meter (`home.php`).
- **Official Archive Direct Download (`archiver.php`)**: Inspect exact Original / Resample archive sizes, GP/Credits balance, and cost directly from any gallery detail page or card context menu, then stream the official `.zip` straight to disk (picking the save destination first so cancelling spends 0 GP).
- **Aligned Offline Downloads & ZIP/CBZ Export**: Parallel downloader with pixel-aligned action slots, flicker-free in-place progress updates, instant offline reading, and a pure-Rust UTF-8 `.zip` / `.cbz` exporter.
- **Frameless Windows 11 Craft**: Unified 48px frosted top bar with a prominent brand logo, native Windows 11 rounded corners, custom window controls, and atomic single-frame **System / Light / Dark** switching with zero flash.

### Download

Grab the latest release (**`v1.8.0`**) from [GitHub Releases](https://github.com/uncat2310/ehviewer-desktop/releases/latest):

- **Portable Single EXE**: `EhViewer-Desktop_1.8.0_x64_portable.exe` — zero-install single executable; just double-click to run and update in-place from **Settings** (app data is stored under `%LOCALAPPDATA%\org.ehviewer.desktop\`).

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
