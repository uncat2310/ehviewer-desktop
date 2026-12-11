<div align="center">

# CatViewer Android

**轻量、丝滑、苹果质感原生 Android E-Hentai / ExHentai 阅读器**  
**A lightweight, Apple-inspired native Android reader for E-Hentai & ExHentai**

[![Release](https://img.shields.io/github/v/release/uncat2310/CatViewer?style=flat-square&color=0071e3)](https://github.com/uncat2310/CatViewer/releases/latest)
[![Android](https://img.shields.io/badge/Android-8.0%2B%20(API%2026)-1d8348?style=flat-square)](https://github.com/uncat2310/CatViewer/releases/latest)
[![Stack](https://img.shields.io/badge/Kotlin-Jetpack%20Compose-7f52ff?style=flat-square)](https://developer.android.com/compose)

**[简体中文](#简体中文) · [English](#english) · [返回主仓库 README](../README.md)**

</div>

---

## 简体中文

**CatViewer Android** 是与 [CatViewer Desktop](../README.md) 同源的原生 Android 客户端（APK 体积仅约 **2 MB**），使用 **Kotlin + Jetpack Compose + OkHttp + Coil + WorkManager** 构建，在还原桌面端完整能力的同时，针对高刷手机单手操作与阅读流畅度做了深度重构。

### 核心特性

- **苹果质感与全屏沉浸布局**：
  - 顶栏采用绝对居中对称的 `表站 | 里站` GPU 弹簧滑块、38dp 圆角搜索胶囊与 `最新 / 热门 / 关注 / 排行榜` 分段控件；底部采用 56dp 悬浮玻璃胶囊 Dock。
  - 向下滑动浏览画廊时，**顶栏与底部悬浮栏自动顺滑收起**，顶部仅保留状态栏防遮挡顶帽，给封面留出最大可视面积；轻轻回滑即刻呼出。
- **双色清爽主题直通阅读器**：
  - **浅色模式**：白瓷灰背景（`#F7F7F9`）+ 纯白卡片 + 苹果蓝强调色；阅读页同步采用纯白纸面（`#FFFFFF`）与磨砂白悬浮控制胶囊。
  - **深色模式**：纯正 OLED 纯黑（`#000000`）+ 中性炭黑卡片与阅读器控制栏（`#141416` / `#1C1C1E`），零藏青色偏，分段滑块遵循 iOS 深色高亮层级。
- **极速翻页与多级预读引擎（开箱即用）**：
  - 默认已配置推荐参数：12 页智能预读、1024 MB 磁盘缓存、3 线程离线下载、点击边缘/音量键翻页、15 分钟元数据缓存。
  - 详情页自动并行预热前 4 页并激活 `showkey` JSON 快速接口；阅读时支持 5 路并发预载、3 路 GPU 硬件预解码、5 分钟 DNS 缓存、20 路连接池与 4.5 秒 H@H 慢节点快切（`?nl=` 最多 2 跳 + 3 分钟慢节点避让）。
- **内置 GitHub 自动检测与一键安装更新**：
  - 在「设置 → 软件更新」中支持开启启动时静默检测更新、手动检查、查看更新日志、实时进度条下载 APK（严格校验 GitHub HTTPS 域名与 APK 魔数）并自动唤起系统安装器完成原地升级。
- **筛选、收藏、归档与离线导出**：
  - 5×2 直观分类筛选弹窗，内置 **全部 / 中文 / 日语 / 英语** 语言快捷筛选与「常用漫画 / 反选 / 重置」。
  - 支持表/里站切换（已登表站切里站时自动补拉 `igneous`）、网页登录与 Cookie 导入（Android Keystore AES-GCM 加密存储）。
  - 完整支持 0–9 云端收藏夹同步、本地收藏与阅读历史、官方原包归档下载（`archiver.php`）、实时配额查询（`home.php`）以及离线下载导出 `.cbz` / `.zip`。

### 下载安装

前往 [Releases 页面](https://github.com/uncat2310/CatViewer/releases/latest) 下载最新 `CatViewer-Android_2.0.0.apk` 直接安装（旧版用户可直接无损覆盖升级，保留所有登录态、收藏与离线记录）。

### 本地构建与测试

需要 **JDK 17** 与 **Android SDK 36**（可直接用 Android Studio 打开 `android/` 目录，或在命令行构建）：

```powershell
# 运行单元测试、零警告 Release Lint 与 R8 Release 构建
.\gradlew.bat :app:testDebugUnitTest :app:lintRelease :app:assembleRelease
```

> Release 构建默认开启 R8 压缩与资源裁剪，输出未签名 APK 位于 `app/build/outputs/apk/release/`；签名密钥与个人会话均不入库。

---

## English

**CatViewer Android** is the companion native Android client (~2 MB APK) in the [CatViewer](../README.md) monorepo, built with **Kotlin, Jetpack Compose, OkHttp, Coil, and WorkManager**.

### Key Features

- **Apple-Inspired Adaptive Mobile UI**: Centered `Public | ExHentai` GPU-spring segmented control, 38dp search pill, responsive channel segmented strip, and a 56dp floating glass tab dock — both top and bottom chrome smoothly auto-hide on downward scroll for full-bleed gallery browsing.
- **Dual-Theme Reader (No Navy Cast)**: Porcelain Light mode renders the reader on pure white paper (`#FFFFFF`) with frosted light HUD capsules; Dark mode uses pure OLED black (`#000000`) and neutral charcoal (`#1C1C1E`) controls across the entire app.
- **High-Speed Prefetch & Failover Pipeline**: Out-of-the-box recommended defaults (12-page prefetch, 1024 MB LRU disk cache, 3-thread offline downloads, tap-zone & volume-key page turns), 4-page parallel details warmup, 5-way preload + 3-way hardware GPU pre-decode, DNS caching, and 4.5s H@H fast-failover (`?nl=`).
- **Built-In GitHub Auto-Update**: Checks `uncat2310/CatViewer` GitHub Releases quietly on startup or manually from **Settings → Software Update**, strictly validates HTTPS GitHub domains and APK magic bytes, shows live download progress, and launches the Android system package installer via `FileProvider`.
- **Full Feature Parity**: 5×2 category + quick language filter sheet, automatic ExHentai `igneous` pass refresh, Android Keystore AES-GCM encrypted session storage, Cloud & Local Favorites, Official Archive download, live Image Limits quota check, and offline CBZ/ZIP export.

### Build & Test

Requires **JDK 17** and **Android SDK 36**:

```bash
./gradlew :app:testDebugUnitTest :app:lintRelease :app:assembleRelease
```

### License

Distributed under the [GPL-3.0-only](https://www.gnu.org/licenses/gpl-3.0.html) license.
