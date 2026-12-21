# Relay GPUI Desktop Client (Rust)

A native, GPU-accelerated desktop client for **Relay** built with **[GPUI](https://gpui.rs/)**. It talks directly to any local or deployed `relay/backend` Cloudflare Workers instance over HTTPS (`reqwest` with persistent cookie jar) and WebSockets (`tokio-tungstenite` over `ws://` or `wss://`).

## Prerequisites

- Rust stable toolchain (Edition 2024): `rustup update stable`
- On Linux: standard windowing/GPU libraries required by GPUI (Wayland/X11, Vulkan, Fontconfig, FreeType)

## Running Against a Local Relay Backend

```bash
# Terminal 1 — Start relay/backend on http://localhost:8787
cd ../backend
npm install
npm run db:migrate:local
npm run dev

# Terminal 2 — Launch the native GPUI desktop window
cd ../gpui
RELAY_API_URL=http://localhost:8787 cargo run
```

## Running Against a Deployed Relay Workers Backend

```bash
cd relay/gpui
cp .env.example .env
# Edit .env and set:
#   RELAY_API_URL=https://relay-messaging.<your-subdomain>.workers.dev
# Optional if reusing a browser OAuth/Passkey session:
#   RELAY_SESSION_COOKIE=<value>

cargo run --release
```

## Architecture

- `src/main.rs` — Initializes `RelayClient` from env vars and launches the GPUI window (`Application::new().run()`)
- `src/api.rs` — Typed `serde` DTOs matching `relay/backend/src/server/routes/api.ts`, persistent `relay_session` cookie jar, REST methods, and `wss://` WebSocket room connector
- `src/app.rs` — Root `Render` view managing conversations, active tab (`Chat`, `Profile`, `Stats`), background fetches via `cx.background_executor()`, and live room updates
- `src/components/` — `ThreadHeader` (optimistic send), `ProfileEditor` (validation + `PATCH /api/profile`), and `ActivityBars` (proportional GPU bar chart)
- `src/search.rs` — Parses `has:image`, `has:audio`, and `from:@handle` operators
- `src/waveform.rs` — Buckets raw PCM audio samples into 48 normalized waveform peaks
- `src/theme.rs` — Celestial nebula & starlight RGB palette constants

> **Note:** `gpui` is pre-1.0 and evolves rapidly alongside Zed; if a future release changes a signature, run `cargo update` carefully or pin the matching `gpui` version from [crates.io/crates/gpui](https://crates.io/crates/gpui).
