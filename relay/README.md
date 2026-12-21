# Relay — Deployment-Ready Fullstack Messaging App

This directory contains the complete, deployment-ready **Relay** messaging application built throughout the **WebDev Wormhole** curriculum.

## Features Included

- **User Accounts**: SHA-256 hashed opaque session cookies (`HttpOnly; Secure; SameSite=Lax`), GitHub OAuth 2.0 PKCE (`S256`), and WebAuthn Passkeys (`@simplewebauthn/server`)
- **User Profiles**: Upsertable display name, status, bio, and accent color (`GET/PATCH /api/profile`)
- **Direct Messaging (1-on-1)** & **Message Groups (3+ People)**: Unified normalized schema with atomic `D1.batch()` group creation and `conversation_members` authorization
- **Real-Time Messaging**: Cloudflare Durable Object `ChatRoom` with Hibernatable WebSockets
- **Image & Audio Uploads / Playback**: Magic-byte MIME verification, Cloudflare R2 storage, and `HTTP 206 Partial Content` Range streaming
- **User Statistics & Data**: Single-query SQLite CTEs + `LAG()` / `RANK()` window functions (`GET /api/stats`)
- **Group-Wide Search**: SQLite FTS5 + TypeScript Okapi BM25 & Damerau-Levenshtein fuzzy scoring across message text, filenames, image captions/OCR, and audio transcripts
- **Optional ORM/DB Configs**: Includes `drizzle.config.ts` + `src/db/schema.ts` and Prisma 7 `prisma.config.ts` + `prisma/schema.prisma`

## Quickstart (Local Dev via Wrangler Miniflare)

```bash
npm install
cp .env.example .dev.vars
npm run db:migrate:local
npm run dev
```

Open `http://localhost:8787` to use Relay locally!

## Deploy to Cloudflare Workers + D1 + R2

```bash
npx wrangler login
npx wrangler d1 create relay-db
npx wrangler r2 bucket create relay-media
# Paste your D1 database_id into wrangler.jsonc
npm run db:migrate:remote
npx wrangler secret put GITHUB_CLIENT_ID
npx wrangler secret put GITHUB_CLIENT_SECRET
npm run deploy
```
