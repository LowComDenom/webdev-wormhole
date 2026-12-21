*Built by Gemini Neon Orchestrator*

# WebDev Wormhole

An interactive fullstack web engineering teaching platform built with **React 19, TypeScript, Vite, Tailwind CSS v4, and shadcn/ui**, deployed to **GitHub Pages via GitHub Actions**.

WebDev Wormhole teaches developers—including accessible **TypeScript 6/7**, **Zod 4**, and **Node.js 24/26** primers—how to design, build, and deploy **Relay**, a Cloudflare Workers-native fullstack messaging application.

## What You Learn & Build (Relay)

- **User Accounts & Auth**: Hashed session cookies (`HttpOnly`, `Secure`, `SameSite=Lax`), **OAuth 2.0 PKCE**, and passwordless **WebAuthn Passkeys**
- **User Profiles**: Editable display names, bios, statuses, and validation
- **Direct Messaging (1-on-1)**: Normalized relational threads, keyset pagination, and real-time Durable Object WebSockets
- **Message Groups (3+ People)**: Many-to-many junction tables, member roles, and atomic transactions
- **User Statistics & Data**: SQL CTEs, `COUNT(DISTINCT)`, `LAG()` reply latency, and `RANK()` window functions
- **Image & Audio Uploads / Playback**: Magic-byte validation, R2 storage, `HTTP 206 Range` seeking, and Web Audio waveform extraction
- **Group-Wide Search**: Substring, TF-IDF, Okapi **BM25**, **Damerau-Levenshtein** fuzzy typo recovery, and weighted ranking across message text, filenames, image OCR/captions, and audio transcripts

## Optional Learning Paths

Switch stacks live anywhere in the site using the global **Stack Path** bar:

- **UI Clients**: React 19 · Svelte 5 (Runes) · SolidJS 2 · Vue 3.6 (Vapor Mode) · Angular 22 (Zoneless, Signal Forms, `httpResource`) · **GPUI (Rust)** native GPU desktop client (`https://gpui.rs/`)
- **Backend**: No Framework (Web Standard `URLPattern`) · Express 5
- **Database**: Raw SQLite (`STRICT` / FTS5 / `node:sqlite`) · Drizzle ORM · PostgreSQL (`tsvector`)
- **Deployment**: Cloudflare Workers + D1 SQLite (Read Replication) + R2 · Optional Prisma 7 Postgres (`prisma.config.ts`)

## Interactive Labs

1. **Live SQLite Workbench** (`sql.js` WebAssembly engine preloaded with Relay's database)
2. **Search & BM25 Ranking Sandbox**
3. **OAuth PKCE & ECDSA P-256 Passkey Ceremony Lab** (`crypto.subtle`)
4. **6-Framework UI Reactivity Comparator** (including native GPUI Rust)
5. **Media Upload, Magic-Byte & HTTP 206 Waveform Lab**
6. **Tailwind CSS & Houdini `@property` Motion Studio**
7. **HTTP Middleware Pipeline Simulator**
8. **TypeScript Unions & Node.js Event Loop Trace**
9. **Cloudflare Workers / D1 / Prisma Postgres Config Generator**

Plus the full **Live Relay Messaging App Sandbox** with **X-Ray Mode**!

## Deployment-Ready Relay App (`/relay`)

A complete, standalone, deployment-ready version of **Relay** lives in [`relay/`](./relay) at the root of this repository—organized into [`relay/backend/`](./relay/backend) (Cloudflare Workers + D1 SQLite + R2 + Durable Objects + Drizzle/Prisma 7), [`relay/frontend/`](./relay/frontend) (Vite 6 + React 19 + TypeScript + Tailwind CSS v4), and [`relay/gpui/`](./relay/gpui) (native Rust GPUI desktop client connecting to local or deployed Workers). See [`relay/README.md`](./relay/README.md) or the in-app **Deploy Guide** to run locally, create your own repository, and deploy.

## Development

```bash
npm install
npm run dev
```

## Testing & Verification

```bash
npm run typecheck
npm test
npm run build
```

## GitHub Pages Deployment

Pushes to `main` automatically trigger `.github/workflows/deploy.yml`, which runs typechecking, unit tests, builds with `VITE_BASE_PATH=/webdev-wormhole/`, copies `sql-wasm.wasm` into `dist/`, and deploys to GitHub Pages.
