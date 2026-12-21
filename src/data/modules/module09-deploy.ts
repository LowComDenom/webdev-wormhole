import type { CurriculumModule } from "../types";
import workerRaw from "../../../relay/backend/src/worker.ts?raw";
import wranglerRaw from "../../../relay/backend/wrangler.jsonc?raw";
import prismaConfigRaw from "../../../relay/backend/prisma.config.ts?raw";
import prismaSchemaRaw from "../../../relay/backend/prisma/schema.prisma?raw";
import { callout, codeBlock, diagram, file, prose, quiz, steps, table } from "./dsl";

const FRONTEND_ENV_EXAMPLE = `# Leave blank for local Vite proxy (Lesson 5.5) or Workers Static Assets (Option A).
# Set ONLY when hosting relay/frontend/ separately on Pages/Vercel (Option B):
# VITE_API_BASE_URL=https://relay-messaging.your-subdomain.workers.dev
VITE_API_BASE_URL=`;

export const module09: CurriculumModule = {
  id: "mod-09", number: 9, title: "Cloudflare Workers, D1 SQLite & Prisma 7 Postgres Deploy", shortTitle: "Edge Deploy",
  description: "Wire Relay into Cloudflare Workers, configure wrangler.jsonc with D1 SQLite and R2, build and deploy the Vite frontend via Workers Static Assets or static CDNs, and explore the optional Prisma 7 Postgres path.",
  accent: "amber", icon: "Cloud",
  lessons: [
    {
      id: "l-9-1", slug: "cloudflare-workers-native", moduleId: "mod-09", number: "9.1",
      title: "Writing Cloudflare Workers-Native TypeScript",
      subtitle: "Wire Relay's router, media streaming, and Durable Object rooms into `src/worker.ts` using V8 Isolates, typed `Env` bindings, and `ctx.waitUntil()`.",
      durationMinutes: 12, difficulty: "Intermediate",
      relayFeatures: ["accounts", "direct-messages", "group-chats", "media-upload"], stackDimensions: [],
      walkthrough: {
        previousRecap: "In Modules 1–8 we built every layer of Relay—database, API routes, auth, UI, media, motion, and search.",
        buildGoal: "Create `backend/src/env.ts` and `backend/src/worker.ts`, wiring our router, `ChatRoom` Durable Object, R2 `serveMediaRange`, and static frontend assets.",
        milestoneAfter: "Relay runs locally inside Wrangler's Miniflare edge simulator as one cohesive fullstack edge application.",
        createdFiles: [
          file("backend/src/env.ts", "Typed Cloudflare Workers Env bindings (DB, MEDIA, ROOMS, ASSETS, OAuth secrets)."),
          file("backend/src/worker.ts", "Typed ExportedHandler<Env> wiring REST routes, R2 media streaming, and ChatRoom WebSockets."),
        ],
      },
      sections: [
        prose("workers-model", "V8 Isolates, Typed `Env` Bindings & `ctx.waitUntil()`", [
          "**Cloudflare Workers** run TypeScript inside lightweight **V8 Isolates** across 300+ global edge cities (<5ms startup). Infrastructure bindings (`env.DB`, `env.MEDIA`, `env.ROOMS`, encrypted secrets) are passed per request via typed `env`—checked at compile time with **`satisfies ExportedHandler<Env>`**—while **`ctx.waitUntil(promise)`** runs background telemetry without slowing the response.",
        ]),
        diagram("edge-topology", "Cloudflare Workers Production Topology", "Inspect how Workers connect to D1 SQLite, R2 storage, Durable Objects, and optional Prisma Postgres."),
        codeBlock("Step 1: Wire Relay Together in backend/src/worker.ts", "backend/src/worker.ts", "typescript", workerRaw.trim()),
      ],
      quiz: [quiz("What is `ctx.waitUntil(promise)` used for in Cloudflare Workers?", ["Blocking the browser until analytics finish writing", "Keeping the isolate alive briefly after sending the response to finish non-critical background work", "Opening a raw TCP listener on port 3000", "Disabling CORS checks"], 1, "`ctx.waitUntil()` returns a fast response immediately while finishing logs, telemetry, or index updates in the background.")],
    },
    {
      id: "l-9-2", slug: "deploy-cloudflare-d1-guide", moduleId: "mod-09", number: "9.2",
      title: "Deployment Guide: Cloudflare Workers + D1 SQLite + R2",
      subtitle: "Configure `wrangler.jsonc`, run `--local` (Miniflare) and `--remote` D1 migrations, enable Read Replication & Time Travel, and publish globally.",
      durationMinutes: 15, difficulty: "Intermediate",
      relayFeatures: ["accounts", "direct-messages", "group-chats", "media-upload", "group-search"], stackDimensions: [], embeddedLab: "deploy-config",
      walkthrough: {
        previousRecap: "In Lesson 9.1 we wired Relay's API, media, and WebSocket handlers into `backend/src/worker.ts`.",
        buildGoal: "Create `backend/wrangler.jsonc` binding `DB`, `MEDIA`, `ROOMS`, and `ASSETS` (`../frontend/dist`), plus `backend/drizzle.config.ts`, then deploy globally.",
        milestoneAfter: "Relay's backend and built frontend are live on Cloudflare's global edge with zero-ops D1 SQLite and R2 storage.",
        createdFiles: [
          file("backend/wrangler.jsonc", "Cloudflare Workers config declaring D1, R2, Durable Objects, and ../frontend/dist static assets."),
          file("backend/drizzle.config.ts", "Optional Drizzle Kit migration config for D1 SQLite."),
        ],
      },
      sections: [
        callout("tip", "Want the finished deployment-ready code?", "The complete, deployment-ready Relay repository lives in `relay/` at the repo root—organized into `relay/backend/`, `relay/frontend/`, and `relay/gpui/`. Open the **Deploy Guide** tab in the top navigation bar for extraction and run/deploy commands."),
        prose("d1-prod-concepts", "Miniflare Local Simulation, D1 Read Replication & Worker Secrets", [
          "`wrangler d1 migrations apply relay-db --local` runs migrations offline against **Miniflare** before applying `--remote` to production. Production D1 supports **Global Read Replication** (Sessions API) and 30-day **Time Travel** point-in-time recovery. Always upload secrets via `wrangler secret put`—never commit them in `wrangler.jsonc`.",
        ]),
        steps("Deploy Relay to Cloudflare Workers + D1", [
          { title: "Authenticate Wrangler CLI", detail: "Connect your local machine to Cloudflare via OAuth.", command: "npx wrangler login" },
          { title: "Create D1 Database & R2 Bucket", detail: "Provision serverless SQLite and zero-egress media storage.", command: "npx wrangler d1 create relay-db && npx wrangler r2 bucket create relay-media" },
          { title: "Apply SQL Migrations Locally & Remotely", detail: "Run `0001_init.sql` and `0002_fts5.sql` against Miniflare and production D1.", command: "npx wrangler d1 migrations apply relay-db --local && npx wrangler d1 migrations apply relay-db --remote" },
          { title: "Upload OAuth Secrets Securely", detail: "Store secrets encrypted at rest in Cloudflare.", command: "npx wrangler secret put GITHUB_CLIENT_SECRET" },
          { title: "Verify Time Travel & Deploy", detail: "Check 30-day Time Travel readiness and ship globally.", command: "npx wrangler d1 time-travel info relay-db && npx wrangler deploy" },
        ]),
        codeBlock("Step 1: Configure backend/wrangler.jsonc", "backend/wrangler.jsonc", "json", wranglerRaw.trim()),
      ],
      quiz: [quiz("Where should `GITHUB_CLIENT_SECRET` be stored for a production Cloudflare Worker?", ["Hardcoded inside src/worker.ts", "Inside wrangler.jsonc committed to GitHub", "In encrypted Worker secrets via `wrangler secret put`", "Inside the frontend `localStorage`"], 2, "Worker secrets are encrypted at rest by Cloudflare and injected exclusively into `env` at runtime.")],
    },
    {
      id: "l-9-3", slug: "deploy-frontend-edge", moduleId: "mod-09", number: "9.3",
      title: "Deploying the Frontend: Workers Static Assets & Static Hosts",
      subtitle: "Build Relay's Vite production bundle (`frontend/dist/`) and ship via Workers Static Assets, a standalone CDN, or connect the native GPUI Rust client.",
      durationMinutes: 11, difficulty: "Intermediate",
      relayFeatures: ["accounts", "profiles", "direct-messages", "group-chats"], stackDimensions: [],
      walkthrough: {
        previousRecap: "In Lesson 9.2 we deployed Relay's Workers API, D1 SQLite database, and R2 media bucket.",
        buildGoal: "Configure `frontend/.env.example` and verify `backend/wrangler.jsonc` serves `../frontend/dist` so your built frontend deploys smoothly alongside your API.",
        milestoneAfter: "Relay's backend API and production frontend (plus optional GPUI native client) are deployed over HTTPS with cookie-safe routing.",
        createdFiles: [file("frontend/.env.example", "Documents VITE_API_BASE_URL for same-origin vs. standalone frontend hosting.")],
        modifiedFiles: [file("backend/wrangler.jsonc", "Binds ../frontend/dist to Cloudflare Workers Static Assets for single-domain deployment.")],
      },
      sections: [
        prose("frontend-deploy-paths", "Production Bundling (`vite build`) & Client Deployment Options", [
          "`npm run build` in `relay/frontend/` compiles TypeScript, tree-shakes unused code, and emits content-hashed bundles into **`frontend/dist/`** for immutable CDN caching. Choose how to ship your client:",
        ], [
          "**Option A — Cloudflare Workers Static Assets (Recommended)**: `backend/wrangler.jsonc` points `assets.directory` at `../frontend/dist`. One `wrangler deploy` ships UI + API on one HTTPS origin so `SameSite=Lax` cookies and Passkeys work with zero CORS.",
          "**Option B — Standalone Static Host (Pages / Vercel / GitHub Pages)**: Set `VITE_API_BASE_URL` to your Worker URL, publish `dist/`, and update `APP_ORIGIN` + CORS headers on the Worker.",
          "**Option C — Native GPUI (Rust) Client (`relay/gpui/`)**: Set `RELAY_API_URL` in `gpui/.env` and launch `cargo run --release` to talk directly over HTTPS + `wss://`.",
        ]),
        codeBlock("Step 1: Configure Optional API Base URL in frontend/.env.example", "frontend/.env.example", "bash", FRONTEND_ENV_EXAMPLE),
        steps("Build & Ship Relay's Production Client", [
          { title: "Typecheck & Build Production Bundle", detail: "Emit hashed assets into `relay/frontend/dist/`.", command: "cd relay/frontend && npm run typecheck && npm run build" },
          { title: "Option A (Recommended): Deploy with Workers Static Assets", detail: "Ship frontend + API atomically on one domain.", command: "cd ../backend && npx wrangler deploy" },
          { title: "Option B (Alternative): Publish Standalone to Cloudflare Pages", detail: "Set `VITE_API_BASE_URL`, rebuild, and publish `dist/`.", command: "cd relay/frontend && npx wrangler pages deploy dist --project-name relay-frontend" },
          { title: "Option C (Native Desktop): Connect GPUI Rust Client", detail: "Point `relay/gpui/.env` at your deployed Worker URL.", command: "cd relay/gpui && cp .env.example .env && cargo run --release" },
        ]),
        table("Workers Static Assets vs. Standalone Static Hosting", ["Concern", "Workers Static Assets (Option A)", "Standalone Static Host (Option B)"], [
          ["Origin & Cookies", "Single HTTPS origin — SameSite=Lax cookies work out of the box", "Cross-origin — requires CORS + Access-Control-Allow-Credentials"],
          ["Deploy Command", "One `wrangler deploy` ships frontend + API atomically", "Separate frontend CDN deploy + backend Worker deploy"],
          ["Best For", "Cohesive fullstack apps like Relay", "Independent frontend release pipelines"],
        ]),
      ],
      quiz: [quiz("What is the biggest practical advantage of deploying `frontend/dist/` via Cloudflare Workers Static Assets alongside your Relay API?", ["It lets you embed secret API keys in browser JavaScript", "Frontend and `/api` share one HTTPS origin, keeping `SameSite=Lax` cookies and Passkeys simple with zero CORS config", "It removes the need to run `npm run build`", "It replaces SQLite with localStorage"], 1, "Serving the SPA and API from the exact same origin eliminates cross-origin CORS headers and cross-site cookie restrictions.")],
    },
    {
      id: "l-9-4", slug: "deploy-prisma-postgres-guide", moduleId: "mod-09", number: "9.4",
      title: "Optional Path: Prisma 7 Postgres on Cloudflare Workers",
      subtitle: "Configure Prisma 7's Rust-free TypeScript client, `prisma.config.ts`, and edge connection pooling—then compare D1 SQLite vs. Prisma Postgres.",
      durationMinutes: 13, difficulty: "Advanced",
      relayFeatures: ["accounts", "direct-messages", "group-chats", "user-stats"], stackDimensions: [],
      walkthrough: {
        previousRecap: "In Lessons 9.2–9.3 we deployed Relay's Workers backend, D1 SQLite database, and Vite frontend.",
        buildGoal: "Add the optional PostgreSQL deployment configs (`backend/prisma.config.ts` and `backend/prisma/schema.prisma`) using Prisma 7's Rust-free client.",
        milestoneAfter: "You can deploy Relay on either D1 SQLite or Prisma Postgres—next, Module 10 finishes with tests and launch audit.",
        createdFiles: [
          file("backend/prisma.config.ts", "Prisma 7 config declaring schema path, migrations folder, and DATABASE_URL."),
          file("backend/prisma/schema.prisma", "Prisma 7 PostgreSQL schema with Rust-free Cloudflare generator."),
        ],
      },
      sections: [
        prose("prisma-pg-edge", "Edge Connection Pooling & Prisma 7's Rust-Free Architecture", [
          "Hundreds of ephemeral Worker isolates can quickly exhaust Postgres's TCP connection cap. **Connection pooling** (built into **Prisma Postgres**, or via **Cloudflare Hyperdrive**) multiplexes serverless requests across a bounded pool of warm connections.",
          "**Prisma 7** replaces the legacy Rust engine with a **Rust-free TypeScript client** (`provider = 'prisma-client'` with explicit `output`), slashing Worker cold-start times and moving datasource URLs cleanly into **`prisma.config.ts`**.",
        ]),
        codeBlock("Step 1: Create backend/prisma.config.ts (Prisma 7 Configuration)", "backend/prisma.config.ts", "typescript", prismaConfigRaw.trim()),
        codeBlock("Step 2: Define backend/prisma/schema.prisma (Prisma 7 Generator)", "backend/prisma/schema.prisma", "prisma", prismaSchemaRaw.trim()),
        table("Cloudflare D1 SQLite vs. Prisma 7 Postgres", ["Dimension", "Cloudflare D1 (SQLite)", "Prisma 7 Postgres"], [
          ["Best Fit", "Zero-ops edge apps, read-heavy chat, single-file simplicity", "Complex Postgres extensions (pgvector, JSONB, PostGIS), heavy concurrent writes"],
          ["Full-Text Search", "Built-in FTS5 + bm25() triggers", "tsvector + GIN index / pg_trgm"],
          ["Edge Latency", "Co-located with Workers + Global Read Replication", "Pooled edge endpoint / Hyperdrive"],
          ["Migrations", "wrangler d1 migrations apply", "npx prisma migrate deploy"],
          ["ORM Ergonomics", "Raw SQL or Drizzle ORM", "Rust-free Prisma 7 Client + prisma.config.ts"],
        ]),
      ],
      quiz: [quiz("Why do edge serverless runtimes use connection pooling (like Prisma Postgres or Hyperdrive) with PostgreSQL?", ["Because Postgres cannot store strings", "To prevent hundreds of ephemeral Worker isolates from exhausting Postgres TCP connection limits", "To disable SQL transactions", "Because Workers only support XML"], 1, "Pooling multiplexes thousands of short-lived serverless requests across a bounded pool of healthy Postgres connections.")],
    },
  ],
};
