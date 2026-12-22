import type { CurriculumModule } from "../types";
import workerRaw from "../../../relay/backend/src/worker.ts?raw";
import wranglerRaw from "../../../relay/backend/wrangler.jsonc?raw";
import prismaConfigRaw from "../../../relay/backend/prisma.config.ts?raw";
import prismaSchemaRaw from "../../../relay/backend/prisma/schema.prisma?raw";
import { WEB_FRONTENDS, callout, codeBlock, diagram, file, prose, quiz, steps, table } from "./dsl";

const FRONTEND_ENV_EXAMPLE = `# Leave blank for local dev proxy (Lesson 5.5) or Workers Static Assets (Option A).
# Set ONLY when hosting relay/frontend/ separately on Pages/Vercel (Option B):
# VITE_API_BASE_URL=https://relay-messaging.your-subdomain.workers.dev
VITE_API_BASE_URL=`;

const GPUI_ENV_EXAMPLE = `# Point your native GPUI desktop client at your deployed Cloudflare Workers HTTPS origin:
RELAY_API_URL=https://relay-messaging.your-subdomain.workers.dev`;

export const module09: CurriculumModule = {
  id: "mod-09", number: 9, title: "Cloudflare Workers, D1 SQLite & Edge Deployment", shortTitle: "Edge Deploy",
  description: "Wire Relay into Cloudflare Workers, configure wrangler.jsonc with D1 SQLite and R2, and ship your production Relay client globally.",
  accent: "amber", icon: "Cloud",
  lessons: [
    {
      id: "l-9-1", slug: "cloudflare-workers-native", moduleId: "mod-09", number: "9.1",
      title: "Writing Cloudflare Workers-Native TypeScript",
      subtitle: "Wire Relay's router, media streaming, and Durable Object rooms into `src/worker.ts` using V8 Isolates, typed `Env` bindings, and `ctx.waitUntil()`.",
      durationMinutes: 12, difficulty: "Intermediate",
      relayFeatures: ["accounts", "direct-messages", "group-chats", "media-upload"], stackDimensions: [],
      walkthrough: {
        previousRecap: "In Modules 1–8 we built every layer of Relay—database, API routes, auth, UI, media, styling, and search.",
        buildGoal: "Create `backend/src/env.ts` and `backend/src/worker.ts`, wiring our router, `ChatRoom` Durable Object, R2 `serveMediaRange`, and static asset fallback.",
        milestoneAfter: "Relay runs locally inside Wrangler's Miniflare edge simulator as one cohesive fullstack edge application.",
        createdFiles: [
          file("backend/src/env.ts", "Typed Cloudflare Workers Env bindings (DB, MEDIA, ROOMS, ASSETS, OAuth secrets)."),
          file("backend/src/worker.ts", "Typed ExportedHandler<Env> wiring REST routes, R2 media streaming, and ChatRoom WebSockets."),
        ],
      },
      sections: [
        prose("workers-model", "Edge Computing, V8 Isolates, Typed `Env` Bindings & `ctx.waitUntil()`", [
          "**Edge computing** runs backend code in data centers close to each user (300+ global **PoPs — Points of Presence**) instead of one distant server region. **Cloudflare Workers** execute TypeScript inside lightweight **V8 Isolates**—sandboxed JavaScript contexts inside Chrome's V8 engine that start in under 5ms without booting a full container.",
          "Instead of managing TCP hostnames and passwords, Workers inject pre-authenticated **bindings** (`env.DB`, `env.MEDIA`, `env.ROOMS`, encrypted secrets) on every request—type-checked with **`satisfies ExportedHandler<Env>`**—while **`ctx.waitUntil(promise)`** runs background telemetry without delaying the user's response.",
        ]),
        diagram("edge-topology", "Cloudflare Workers Production Topology", "Inspect how Workers connect to D1 SQLite, R2 storage, and Durable Objects."),
        codeBlock("Step 1: Wire Relay Together in backend/src/worker.ts", "backend/src/worker.ts", "typescript", workerRaw.trim()),
      ],
      quiz: [
        quiz("What is `ctx.waitUntil(promise)` used for in Cloudflare Workers?", ["Blocking the client until analytics finish writing", "Keeping the isolate alive briefly after sending the response to finish non-critical background work", "Opening a raw TCP listener on port 3000", "Disabling CORS checks"], 1, "`ctx.waitUntil()` returns a fast response immediately while finishing logs, telemetry, or index updates in the background."),
        quiz("Why do Cloudflare Workers start in under 5ms compared to booting traditional server containers?", ["They execute TypeScript inside lightweight V8 Isolates (sandboxed JS contexts) across 300+ edge PoPs rather than booting a full OS container per cold start", "They skip compiling TypeScript", "They run exclusively inside the user's browser", "They disable HTTPS handshakes"], 0, "V8 Isolates share a warm runtime host with strict memory isolation, eliminating container cold-start overhead."),
        quiz("How do typed `Env` bindings (`env.DB`, `env.MEDIA`, `env.ROOMS`) simplify backend security in `src/worker.ts`?", ["Workers receive pre-authenticated infrastructure handles per request—checked at compile time via `satisfies ExportedHandler<Env>`—without managing raw TCP passwords", "Bindings expose secrets publicly in HTML", "Bindings replace SQL tables with JSON files", "They disable WebSocket routing"], 0, "Typed bindings keep credentials out of source code while catching missing or mistyped infrastructure names at compile time."),
      ],
    },
    {
      id: "l-9-2", slug: "deploy-cloudflare-d1-guide", moduleId: "mod-09", number: "9.2",
      title: "Deployment Guide: Cloudflare Workers + D1 SQLite + R2",
      subtitle: "Configure `wrangler.jsonc`, run `--local` (Miniflare) and `--remote` D1 migrations, enable Read Replication & Time Travel, and publish globally.",
      durationMinutes: 15, difficulty: "Intermediate",
      relayFeatures: ["accounts", "direct-messages", "group-chats", "media-upload", "group-search"], stackDimensions: ["database"], embeddedLab: "deploy-config",
      walkthrough: {
        previousRecap: "In Lesson 9.1 we wired Relay's API, media, and WebSocket handlers into `backend/src/worker.ts`.",
        buildGoal: "Create `backend/wrangler.jsonc` binding `DB`, `MEDIA`, `ROOMS`, and `ASSETS`, apply local and remote migrations, and deploy globally.",
        milestoneAfter: "Relay's backend is live on Cloudflare's global edge with zero-ops D1 SQLite and R2 storage.",
        createdFiles: [
          file("backend/wrangler.jsonc", "Cloudflare Workers config declaring D1, R2, Durable Objects, and static assets."),
          file("backend/drizzle.config.ts", "Drizzle Kit migration config targeting Cloudflare D1 SQLite.", { database: ["drizzle"] }),
        ],
      },
      sections: [
        callout("tip", "Want the finished deployment-ready code?", "The complete, deployment-ready Relay repository lives in `relay/` at the repo root. Open the **Deploy Guide** tab in the top navigation bar for extraction and run/deploy commands."),
        prose("d1-prod-concepts", "Database Migrations, Miniflare Simulation, D1 Replication & Secrets", [
          "A **database migration** is a numbered, version-controlled SQL file (like `0001_init.sql`) applied in order so every laptop and production database shares the exact same schema. Running `wrangler d1 migrations apply relay-db --local` tests migrations offline inside **Miniflare** (Cloudflare's local Workers/D1/R2 simulator) before applying `--remote` to production.",
          "Production D1 supports **Global Read Replication** (Sessions API) and 30-day **Time Travel** point-in-time recovery. Always upload secrets via `wrangler secret put`—never commit them in `wrangler.jsonc`.",
        ]),
        steps("Deploy Relay to Cloudflare Workers + D1", [
          { title: "Authenticate Wrangler CLI", detail: "Connect your local machine to Cloudflare via OAuth.", command: "npx wrangler login" },
          { title: "Create D1 Database & R2 Bucket", detail: "Provision serverless SQLite and zero-egress media storage.", command: "npx wrangler d1 create relay-db && npx wrangler r2 bucket create relay-media" },
          { title: "Apply SQL Migrations Locally & Remotely", detail: "Run `0001_init.sql` and `0002_fts5.sql` against Miniflare and production D1.", command: "npx wrangler d1 migrations apply relay-db --local && npx wrangler d1 migrations apply relay-db --remote" },
          { title: "Upload OAuth Secrets Securely", detail: "Store secrets encrypted at rest in Cloudflare.", command: "npx wrangler secret put GITHUB_CLIENT_SECRET" },
          { title: "Verify Time Travel & Deploy", detail: "Check 30-day Time Travel readiness and ship globally.", command: "npx wrangler d1 time-travel info relay-db && npx wrangler deploy" },
        ], { shell: ["bash"] }),
        steps("Deploy Relay to Cloudflare Workers + D1 (PowerShell)", [
          { title: "Authenticate Wrangler CLI", detail: "Connect your local machine to Cloudflare via OAuth.", command: "npx wrangler login" },
          { title: "Create D1 Database & R2 Bucket", detail: "Provision serverless SQLite and zero-egress media storage.", command: "npx wrangler d1 create relay-db; npx wrangler r2 bucket create relay-media" },
          { title: "Apply SQL Migrations Locally & Remotely", detail: "Run `0001_init.sql` and `0002_fts5.sql` against Miniflare and production D1.", command: "npx wrangler d1 migrations apply relay-db --local; npx wrangler d1 migrations apply relay-db --remote" },
          { title: "Upload OAuth Secrets Securely", detail: "Store secrets encrypted at rest in Cloudflare.", command: "npx wrangler secret put GITHUB_CLIENT_SECRET" },
          { title: "Verify Time Travel & Deploy", detail: "Check 30-day Time Travel readiness and ship globally.", command: "npx wrangler d1 time-travel info relay-db; npx wrangler deploy" },
        ], { shell: ["powershell"] }),
        codeBlock("Step 1: Configure backend/wrangler.jsonc", "backend/wrangler.jsonc", "json", wranglerRaw.trim()),
      ],
      quiz: [
        quiz("Where should `GITHUB_CLIENT_SECRET` be stored for a production Cloudflare Worker?", ["Hardcoded inside src/worker.ts", "Inside wrangler.jsonc committed to GitHub", "In encrypted Worker secrets via `wrangler secret put`", "Inside client `localStorage`"], 2, "Worker secrets are encrypted at rest by Cloudflare and injected exclusively into `env` at runtime."),
        quiz("Why apply D1 migrations with `--local` (Miniflare) before running `--remote` against production?", ["Miniflare lets you verify SQL syntax, constraints, and FTS5 triggers offline on your laptop before touching live user data", "Production D1 rejects migrations unless run twice", "`--local` deletes your remote database", "Wrangler cannot read `.sql` files on `--remote`"], 0, "Testing migrations against Miniflare catches broken DDL locally with zero risk to production."),
        quiz("What operational safeguard does Cloudflare D1 **Time Travel** provide in production?", ["Automatic 30-day point-in-time recovery so you can restore your SQLite database to any prior minute if a bad migration or delete occurs", "Compressing PNG avatars into WebP", "Running local Express servers in the cloud", "Rotating GitHub OAuth secrets hourly"], 0, "D1 Time Travel records continuous bookmarks so accidental data loss can be reversed cleanly."),
      ],
    },
    {
      id: "l-9-3", slug: "deploy-frontend-edge", moduleId: "mod-09", number: "9.3",
      title: "Shipping Your Production Relay Client",
      subtitle: "Build and ship Relay's production client connected over HTTPS and `wss://` to your deployed Cloudflare Worker.",
      durationMinutes: 11, difficulty: "Intermediate",
      relayFeatures: ["accounts", "profiles", "direct-messages", "group-chats"], stackDimensions: ["frontend"],
      walkthrough: {
        previousRecap: "In Lesson 9.2 we deployed Relay's Cloudflare Workers API, D1 database, and R2 media bucket.",
        buildGoal: "Configure `frontend/.env.example` and verify your production Relay client connects cleanly over HTTPS to your deployed Worker.",
        milestoneAfter: "Relay's backend API and production client are live over HTTPS with cookie-safe authentication.",
        createdFiles: [file("frontend/.env.example", "Documents VITE_API_BASE_URL for same-origin vs. standalone frontend hosting.", { frontend: WEB_FRONTENDS })],
        modifiedFiles: [
          file("backend/wrangler.jsonc", "Binds ../frontend/dist to Cloudflare Workers Static Assets for single-domain deployment.", { frontend: WEB_FRONTENDS }),
          file("gpui/.env.example", "Points RELAY_API_URL at your deployed Cloudflare Workers HTTPS origin.", { frontend: ["gpui"] }),
        ],
      },
      sections: [
        prose("frontend-deploy-paths-web", "Production Bundling, Tree-Shaking & Web Deployment Options", [
          "`npm run build` in `relay/frontend/` compiles TypeScript, **bundles** modules into optimized browser files while **tree-shaking** (stripping unused exports so downloads stay small), and emits content-hashed assets into **`frontend/dist/`** for fast **CDN (Content Delivery Network)** caching. Choose how to ship your web client:",
        ], [
          "**Option A — Cloudflare Workers Static Assets (Recommended)**: `backend/wrangler.jsonc` points `assets.directory` at `../frontend/dist`. One `wrangler deploy` ships UI + API on one HTTPS origin so `SameSite=Lax` cookies and Passkeys work with zero CORS.",
          "**Option B — Standalone Static Host (Pages / Vercel / GitHub Pages)**: Set `VITE_API_BASE_URL` to your Worker URL, publish `dist/`, and update `APP_ORIGIN` + CORS headers on the Worker.",
        ], { frontend: WEB_FRONTENDS }),
        prose("frontend-deploy-paths-gpui", "Building & Connecting the Native GPUI Desktop Release Binary", [
          "Unlike a browser SPA, your **GPUI (Rust)** desktop client compiles directly into a fast native executable via **`cargo build --release`**. Because `gpui/src/api.rs` uses `reqwest` (`rustls-tls` + persistent cookie jar) and `tokio-tungstenite` (`wss://`), pointing `RELAY_API_URL` at your deployed `https://<worker>.workers.dev` origin connects straight to production Relay over TLS with zero CORS setup.",
        ], undefined, { frontend: ["gpui"] }),
        codeBlock("Step 1: Configure Optional API Base URL in frontend/.env.example", "frontend/.env.example", "bash", FRONTEND_ENV_EXAMPLE, undefined, { frontend: WEB_FRONTENDS }),
        codeBlock("Step 1: Point gpui/.env at Your Deployed Worker Origin", "gpui/.env.example", "bash", GPUI_ENV_EXAMPLE, undefined, { frontend: ["gpui"] }),
        steps("Build & Ship Relay's Production Web Client", [
          { title: "Typecheck & Build Production Bundle", detail: "Emit hashed assets into `relay/frontend/dist/`.", command: "cd relay/frontend && npm run typecheck && npm run build" },
          { title: "Option A (Recommended): Deploy with Workers Static Assets", detail: "Ship frontend + API atomically on one domain.", command: "cd ../backend && npx wrangler deploy" },
          { title: "Option B (Alternative): Publish Standalone to Cloudflare Pages", detail: "Set `VITE_API_BASE_URL`, rebuild, and publish `dist/`.", command: "cd relay/frontend && npx wrangler pages deploy dist --project-name relay-frontend" },
        ], { frontend: WEB_FRONTENDS, shell: ["bash"] }),
        steps("Build & Ship Relay's Production Web Client (PowerShell)", [
          { title: "Typecheck & Build Production Bundle", detail: "Emit hashed assets into `relay/frontend/dist/`.", command: "Set-Location relay/frontend; npm run typecheck; npm run build" },
          { title: "Option A (Recommended): Deploy with Workers Static Assets", detail: "Ship frontend + API atomically on one domain.", command: "Set-Location ../backend; npx wrangler deploy" },
          { title: "Option B (Alternative): Publish Standalone to Cloudflare Pages", detail: "Set `VITE_API_BASE_URL`, rebuild, and publish `dist/`.", command: "Set-Location relay/frontend; npx wrangler pages deploy dist --project-name relay-frontend" },
        ], { frontend: WEB_FRONTENDS, shell: ["powershell"] }),
        steps("Build & Launch the Production GPUI Desktop Binary", [
          { title: "Configure Production Worker URL", detail: "Copy `.env.example` to `.env` and set `RELAY_API_URL` to your deployed `workers.dev` URL.", command: "cd relay/gpui && cp .env.example .env" },
          { title: "Compile Optimized Release Binary", detail: "Compile with LTO/release optimizations for smooth 120fps rendering.", command: "cd relay/gpui && cargo build --release" },
          { title: "Launch Against Deployed Relay", detail: "Run the native binary connected to your global Cloudflare Worker + Durable Objects.", command: "cd relay/gpui && cargo run --release" },
        ], { frontend: ["gpui"], shell: ["bash"] }),
        steps("Build & Launch the Production GPUI Desktop Binary (PowerShell)", [
          { title: "Configure Production Worker URL", detail: "Copy `.env.example` to `.env` and set `RELAY_API_URL` to your deployed `workers.dev` URL.", command: "Set-Location relay/gpui; Copy-Item .env.example .env" },
          { title: "Compile Optimized Release Binary", detail: "Compile with LTO/release optimizations for smooth 120fps rendering.", command: "Set-Location relay/gpui; cargo build --release" },
          { title: "Launch Against Deployed Relay", detail: "Run the native binary connected to your global Cloudflare Worker + Durable Objects.", command: "Set-Location relay/gpui; cargo run --release" },
        ], { frontend: ["gpui"], shell: ["powershell"] }),
        table("Workers Static Assets vs. Standalone Static Hosting", ["Concern", "Workers Static Assets (Option A)", "Standalone Static Host (Option B)"], [
          ["Origin & Cookies", "Single HTTPS origin — SameSite=Lax cookies work out of the box", "Cross-origin — requires CORS + Access-Control-Allow-Credentials"],
          ["Deploy Command", "One `wrangler deploy` ships frontend + API atomically", "Separate frontend CDN deploy + backend Worker deploy"],
          ["Best For", "Cohesive fullstack apps like Relay", "Independent frontend release pipelines"],
        ], { frontend: WEB_FRONTENDS }),
      ],
      quiz: [
        quiz("What is the biggest practical advantage of deploying `frontend/dist/` via Cloudflare Workers Static Assets alongside your Relay API?", ["It lets you embed secret API keys in browser JavaScript", "Frontend and `/api` share one HTTPS origin, keeping `SameSite=Lax` cookies and Passkeys simple with zero CORS config", "It removes the need to run `npm run build`", "It replaces SQLite with localStorage"], 1, "Serving the SPA and API from the exact same origin eliminates cross-origin CORS headers and cross-site cookie restrictions.", { frontend: WEB_FRONTENDS }),
        quiz("How does the production GPUI desktop client know which deployed Relay backend to connect to?", ["It hardcodes `localhost:8787` forever", "It reads `RELAY_API_URL` from `gpui/.env` (or process env) at startup and connects over HTTPS + `wss://`", "It scrapes Cloudflare's dashboard", "It embeds a local browser proxy"], 1, "Reading `RELAY_API_URL` via `dotenvy` lets the exact same compiled GPUI binary switch seamlessly between local Wrangler and deployed Workers.", { frontend: ["gpui"] }),
        quiz("Why must production Relay clients connect over `https://` and `wss://` instead of plain `http://` and `ws://`?", ["Encrypted TLS transport protects `Secure` session cookies, OAuth callbacks, Passkeys, and chat payloads from eavesdropping or tampering in transit", "WebSockets do not work over TLS", "Cloudflare Workers block `https://` traffic", "Browsers disable JSON parsing over `https://`"], 0, "Modern security primitives (`Secure` cookies, WebAuthn Passkeys, and private chat traffic) require end-to-end TLS."),
        quiz("Why must `APP_ORIGIN` in `backend/wrangler.jsonc` match your deployed client's exact origin?", ["So OAuth redirect URIs, WebAuthn Passkey origin checks, and cookie policies validate cleanly instead of rejecting real logins", "To set the font size of the frontend", "Because SQLite requires `APP_ORIGIN` in every `SELECT`", "To disable R2 caching"], 0, "OAuth callbacks and WebAuthn assertions strictly verify the expected origin to block redirect hijacking and phishing."),
      ],
    },
    {
      id: "l-9-4", slug: "deploy-prisma-postgres-guide", moduleId: "mod-09", number: "9.4",
      title: "Deployment Guide: Prisma 7 Postgres on Cloudflare Workers",
      subtitle: "Configure Prisma 7's Rust-free TypeScript client, `prisma.config.ts`, and edge connection pooling for PostgreSQL on Cloudflare Workers.",
      durationMinutes: 13, difficulty: "Advanced",
      relayFeatures: ["accounts", "direct-messages", "group-chats", "user-stats"], stackDimensions: ["database"],
      when: { database: ["postgres"] },
      walkthrough: {
        previousRecap: "In Lessons 9.1–9.3 we wired Relay's Worker entrypoints and configured production client deployment.",
        buildGoal: "Create Relay's PostgreSQL deployment configs (`backend/prisma.config.ts` and `backend/prisma/schema.prisma`) using Prisma 7's Rust-free TypeScript client.",
        milestoneAfter: "Relay is configured to deploy on Cloudflare Workers with pooled Prisma 7 Postgres—next, Module 10 finishes with tests and launch audit.",
        createdFiles: [
          file("backend/prisma.config.ts", "Prisma 7 config declaring schema path, migrations folder, and DATABASE_URL."),
          file("backend/prisma/schema.prisma", "Prisma 7 PostgreSQL schema with Rust-free Cloudflare generator."),
        ],
      },
      sections: [
        prose("prisma-pg-edge", "Prisma 7, Edge Connection Pooling & Rust-Free Architecture", [
          "**Prisma** is a popular TypeScript ORM and schema-migration toolkit. In serverless environments, hundreds of short-lived Worker isolates can quickly exhaust Postgres's TCP connection cap; **connection pooling** (built into **Prisma Postgres**, or via **Cloudflare Hyperdrive**) solves this by reusing a bounded pool of warm database connections across thousands of requests.",
          "**Prisma 7** replaces the legacy Rust engine with a **Rust-free TypeScript client** (`provider = 'prisma-client'` with explicit `output`), slashing Worker cold-start times and moving datasource URLs cleanly into **`prisma.config.ts`**.",
        ]),
        codeBlock("Step 1: Create backend/prisma.config.ts (Prisma 7 Configuration)", "backend/prisma.config.ts", "typescript", prismaConfigRaw.trim()),
        codeBlock("Step 2: Define backend/prisma/schema.prisma (Prisma 7 Generator)", "backend/prisma/schema.prisma", "prisma", prismaSchemaRaw.trim()),
        table("Prisma 7 Postgres Edge Deployment Checklist", ["Layer", "Configuration", "Purpose"], [
          ["Connection Pooling", "Prisma Postgres / Cloudflare Hyperdrive", "Multiplexes ephemeral Workers isolates across bounded Postgres TCP connections"],
          ["Client Engine", "`provider = \"prisma-client\"` (Rust-free TS)", "Minimizes Worker bundle size and cold-start latency"],
          ["Config File", "`backend/prisma.config.ts`", "Centralizes schema path, migrations folder, and `DATABASE_URL`"],
          ["Migrations", "`npx prisma migrate deploy`", "Applies versioned SQL migrations cleanly in CI/CD"],
        ]),
      ],
      quiz: [
        quiz("Why do edge serverless runtimes use connection pooling (like Prisma Postgres or Hyperdrive) with PostgreSQL?", ["Because Postgres cannot store strings", "To prevent hundreds of ephemeral Worker isolates from exhausting Postgres TCP connection limits", "To disable SQL transactions", "Because Workers only support XML"], 1, "Pooling multiplexes thousands of short-lived serverless requests across a bounded pool of healthy Postgres connections."),
        quiz("How does Prisma 7's Rust-free `provider = \"prisma-client\"` improve Cloudflare Workers deployments?", ["It eliminates the legacy native Rust query engine binary, dramatically shrinking bundle size and Worker cold-start latency", "It disables TypeScript type inference", "It converts PostgreSQL into browser `localStorage`", "It removes the need for schema migrations"], 0, "Prisma 7 emits a lean, edge-compatible TypeScript client tailored for V8 Isolates."),
        quiz("In Prisma 7, where do you centrally configure your schema path, migrations directory, and `DATABASE_URL`?", ["Hardcoded inside `frontend/index.html`", "Inside `backend/prisma.config.ts`", "Inside `.gitignore`", "Inside `package-lock.json`"], 1, "Prisma 7 moves datasource URLs and CLI migration settings cleanly into a typed `prisma.config.ts` file."),
      ],
    },
  ],
};
