# EhViewer Desktop

A fast, lightweight Windows desktop client for E-Hentai and ExHentai built with **Rust + Tauri 2 + TypeScript + Vite**.

## Features

- **Fast Image Loading & Pre-warming**
  - Custom `ehimg://` local protocol backed by a 128 MB in-memory LRU cache and persistent disk cache.
  - Automatic background pre-warming when opening gallery details and lookahead prefetching while reading.
  - Serialized `showkey` acquisition and `showpage` JSON API resolution with fast 7-second H@H `?nl=` node failover.
- **Seamless Account & ExHentai Support**
  - Sync existing login state from your system default browser via zero-prompt local loopback `GET /sync`, embedded WebView2 login window, or raw Cookie paste.
  - Clean `igneous` probe and one-click refresh for ExHentai access.
- **Multi-Mode Immersive Reader**
  - Single page, Double page (RTL manga / LTR), and vertical Webtoon scroll modes.
  - Fit window / Fit width / Original size scaling, mouse wheel page turning, keyboard shortcuts (`←`/`→`, `A`/`D`, `Space`, `R` reload node, `H` toggle HUD, `F`/`F11` fullscreen), and floating translucent HUD capsules.
- **Local Library & Offline Downloads**
  - Local favorites, cloud favorites, reading history with resume progress, and full-gallery offline download manager (pause, resume, zero-latency offline reading).
- **Native Windows 11 Integration**
  - Three-state theme switcher (**Follow System / Light / Dark**) synchronized with the native Windows 11 DWM title bar.
  - Respects system proxy / TUN out of the box, with optional custom HTTP/SOCKS5 proxy override.

## Tech Stack

- **Backend**: Rust, Tauri 2, Tokio, Reqwest (`rustls-tls`, HTTP/2, system proxy, SOCKS5, Brotli/Gzip), Scraper
- **Frontend**: TypeScript, Vite, zero-framework DOM rendering, modern CSS (`light-dark()`, native `<dialog>`, responsive layout)

## Development & Build

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+)
- [Rust toolchain](https://rustup.rs/) (stable)
- Windows 10/11 with WebView2 Runtime

### Commands

```bash
# Install frontend dependencies
npm install

# Run in development mode
npm run tauri dev

# Run Rust unit tests
cd src-tauri && cargo test

# Build release executable and Windows NSIS installer
npm run tauri build
```

## License

This project is licensed under **GPL-3.0-only**. See `Cargo.toml` for SPDX metadata.
