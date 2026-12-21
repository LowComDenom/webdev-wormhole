# Relay — Deployment-Ready Fullstack Messaging App

This directory contains the complete, deployment-ready **Relay** fullstack messaging application built throughout the **WebDev Wormhole** curriculum, cleanly split into two folders:

- **`backend/`** — Cloudflare Workers + D1 SQLite (with FTS5) + R2 Media (HTTP 206 Range streaming) + Durable Objects WebSockets + OAuth 2.0 PKCE + Passkeys + optional Drizzle & Prisma 7 Postgres configs
- **`frontend/`** — Vite 6 + React 19 + TypeScript + Tailwind CSS v4 SPA (proxying `/api` and `/auth` to `http://localhost:8787` during local dev, and building static assets to `frontend/dist/` for production)
- **`gpui/`** — Native 120fps Rust desktop client built with [GPUI](https://gpui.rs/) (`reqwest` cookie jar + `tokio-tungstenite` `wss://` WebSockets) capable of connecting directly to local or deployed Relay Workers backends

## 1. Run Locally (Backend + Frontend)

Open two terminals:

```bash
# Terminal 1 — Cloudflare Workers backend + local D1 SQLite (Miniflare) on :8787
cd backend
npm install
cp .env.example .dev.vars
npm run db:migrate:local
npm run dev
```

```bash
# Terminal 2 — Vite frontend with HMR & /api proxy on :5173
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` — Vite automatically proxies `/api/*` (including WebSocket upgrades) and `/auth/*` to your local Worker on port `8787` with zero CORS issues!

## 2. Deploy Together on Cloudflare Workers (Recommended Single-Domain Path)

`backend/wrangler.jsonc` is preconfigured with `"assets": { "directory": "../frontend/dist", "binding": "ASSETS" }`, so Cloudflare Workers serves both your built frontend and your API on one domain:

```bash
# 1) Build the production frontend bundle into frontend/dist/
cd frontend
npm run build

# 2) Provision Cloudflare D1 & R2 (first time only), migrate, and deploy
cd ../backend
npx wrangler login
npx wrangler d1 create relay-db
npx wrangler r2 bucket create relay-media
# Paste your D1 database_id into backend/wrangler.jsonc
npm run db:migrate:remote
npx wrangler secret put GITHUB_CLIENT_ID
npx wrangler secret put GITHUB_CLIENT_SECRET
npm run deploy
```

## 3. Alternative: Deploy the Frontend Separately (Cloudflare Pages / Vercel / GitHub Pages)

1. Set `VITE_API_BASE_URL=https://relay-messaging.<your-subdomain>.workers.dev` in your frontend host's environment variables (or `frontend/.env.production`).
2. Run `cd frontend && npm run build` and publish `frontend/dist/`.
3. Update `APP_ORIGIN` in `backend/wrangler.jsonc` to your frontend domain so session cookies and WebAuthn origins match.

## 4. Optional Native Desktop Client (`gpui/` — Rust + GPUI)

Requires the Rust stable toolchain (`rustup update stable`).

```bash
cd gpui
cp .env.example .env
# Edit RELAY_API_URL in .env to point at http://localhost:8787 or your deployed https://*.workers.dev URL
cargo run --release
```
