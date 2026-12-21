import type { CurriculumModule } from "../types";

export const module09: CurriculumModule = {
  id: "mod-09",
  number: 9,
  title: "Cloudflare Workers, D1 SQLite & Prisma 7 Postgres Deploy",
  shortTitle: "Edge Deploy",
  description:
    "Wire Relay's backend into Cloudflare Workers, configure wrangler.jsonc with D1 SQLite and R2, build and deploy the Vite frontend via Workers Static Assets or Cloudflare Pages, and explore the optional Prisma 7 Postgres path.",
  accent: "amber",
  icon: "Cloud",
  lessons: [
    {
      id: "l-9-1",
      slug: "cloudflare-workers-native",
      moduleId: "mod-09",
      number: "9.1",
      title: "Writing Cloudflare Workers-Native TypeScript",
      subtitle:
        "Wire Relay's router, media streaming, and Durable Object rooms into `src/worker.ts` using V8 Isolates, typed `Env` bindings, and `ctx.waitUntil()`.",
      durationMinutes: 14,
      difficulty: "Intermediate",
      relayFeatures: ["accounts", "direct-messages", "group-chats", "media-upload"],
      stackDimensions: [],
      walkthrough: {
        previousRecap:
          "In Modules 1–8 we built every single layer of Relay—database, API routes, auth, frontend UI, media pipeline, motion styles, and search.",
        buildGoal:
          "Create `backend/src/env.ts` and `backend/src/worker.ts`, the single Cloudflare Workers entrypoint that wires together our router (Lesson 3.1), Durable Object `ChatRoom` (Lesson 3.3), R2 `serveMediaRange` handler (Lesson 6.1), and static frontend assets.",
        milestoneAfter:
          "Relay runs locally inside Wrangler's Miniflare edge simulator as one cohesive fullstack edge application.",
        createdFiles: [
          { path: "backend/src/env.ts", note: "Typed Cloudflare Workers Env bindings (DB, MEDIA, ROOMS, ASSETS, OAuth secrets)." },
          { path: "backend/src/worker.ts", note: "Typed ExportedHandler<Env> wiring REST routes, R2 media streaming, and ChatRoom WebSockets." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "workers-model",
          heading: "V8 Isolates, Typed `Env` Bindings & `ctx.waitUntil()`",
          paragraphs: [
            "Traditional Node.js servers boot a full Linux container or VM in one region (taking hundreds of milliseconds to cold-start). **Cloudflare Workers** run your TypeScript inside lightweight **V8 Isolates**—sandboxes inside a shared V8 process across 300+ global edge cities that spin up in under 5ms.",
            "Instead of reading globals like `process.env`, every infrastructure binding—your D1 SQLite database (`env.DB`), R2 media bucket (`env.MEDIA`), Durable Objects (`env.ROOMS`), and encrypted secrets—is passed explicitly through the typed **`env`** parameter on `fetch(request, env, ctx)`. Using TypeScript's **`satisfies ExportedHandler<Env>`** validates your export shape without widening types. Finally, **`ctx.waitUntil(promise)`** lets your Worker return an HTTP response immediately while finishing background tasks like telemetry logging.",
          ],
        },
        {
          type: "diagram",
          diagramId: "edge-topology",
          title: "Cloudflare Workers Production Topology",
          caption:
            "Inspect how Workers connect to D1 SQLite, R2 storage, Durable Objects, and optional Prisma Postgres.",
        },
        {
          type: "code",
          title: "Step 1: Wire Relay Together in backend/src/worker.ts",
          filename: "backend/src/worker.ts",
          language: "typescript",
          code: `// Re-export the ChatRoom class (Lesson 3.3) so Wrangler binds it as a Durable Object
export { ChatRoom } from "./server/chat-room";

// Typed bindings declared in wrangler.jsonc (configured next in Lesson 9.2)
export interface Env {
  DB: D1Database;                  // Cloudflare D1 SQLite database
  MEDIA: R2Bucket;                 // Cloudflare R2 bucket for uploaded images & voice notes
  ROOMS: DurableObjectNamespace;   // Coordinator namespace for real-time WebSocket rooms
  GITHUB_CLIENT_ID: string;        // Public OAuth app ID
  GITHUB_CLIENT_SECRET: string;    // Encrypted secret added via \`wrangler secret put\`
  DATABASE_URL?: string;           // Optional Prisma 7 Postgres URL (Lesson 9.4)
}

export default {
  // Entrypoint invoked by Cloudflare for every incoming HTTP or WebSocket request
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // 1) Route WebSocket upgrades (/api/ws/:roomId) to the exact Durable Object for that conversation
    if (url.pathname.startsWith("/api/ws/")) {
      const roomId = url.pathname.split("/").pop() ?? "global";
      // idFromName guarantees every member of the same conversation hits the SAME edge instance
      const stub = env.ROOMS.get(env.ROOMS.idFromName(roomId));
      return stub.fetch(request);
    }

    // 2) Route image & audio downloads (/api/media/:key) to our HTTP 206 Range handler (Lesson 6.1)
    if (url.pathname.startsWith("/api/media/")) {
      const key = url.pathname.replace("/api/media/", "");
      return serveMediaRange(request, env, key);
    }

    // 3) Run non-critical analytics logging AFTER the response returns (adds 0ms user latency)
    ctx.waitUntil(recordTelemetry(env, url.pathname));

    // 4) Dispatch all remaining REST API calls through our router (Lesson 3.1)
    return router.handle(request, env);
  },
} satisfies ExportedHandler<Env>; // Compile-time check against Cloudflare's Worker interface`,
        },
      ],
      quiz: [
        {
          question: "What is `ctx.waitUntil(promise)` used for in Cloudflare Workers?",
          options: [
            "Blocking the browser until analytics finish writing",
            "Keeping the isolate alive briefly after sending the response to finish non-critical background work",
            "Opening a raw TCP listener on port 3000",
            "Disabling CORS checks",
          ],
          correctIndex: 1,
          explanation:
            "`ctx.waitUntil()` lets you return a fast response to the user immediately while finishing logs, telemetry, or index updates safely in the background.",
        },
      ],
    },
    {
      id: "l-9-2",
      slug: "deploy-cloudflare-d1-guide",
      moduleId: "mod-09",
      number: "9.2",
      title: "Deployment Guide: Cloudflare Workers + D1 SQLite + R2",
      subtitle:
        "Configure `wrangler.jsonc`, run `--local` (Miniflare) and `--remote` D1 migrations, enable Read Replication & Time Travel, and publish globally.",
      durationMinutes: 15,
      difficulty: "Intermediate",
      relayFeatures: ["accounts", "direct-messages", "group-chats", "media-upload", "group-search"],
      stackDimensions: [],
      embeddedLab: "deploy-config",
      walkthrough: {
        previousRecap:
          "In Lesson 9.1 we wired Relay's API, media, and WebSocket handlers into `backend/src/worker.ts`.",
        buildGoal:
          "Create `backend/wrangler.jsonc` binding `DB` (D1 SQLite), `MEDIA` (R2), `ROOMS` (Durable Objects), and `ASSETS` (`../frontend/dist`), plus `backend/drizzle.config.ts`, then deploy Relay globally with Wrangler.",
        milestoneAfter:
          "Relay's backend and built frontend are live together on Cloudflare's global edge with zero-ops D1 SQLite, R2 media storage, and automated backups.",
        createdFiles: [
          { path: "backend/wrangler.jsonc", note: "Cloudflare Workers config declaring D1, R2, Durable Objects, and ../frontend/dist static assets." },
          { path: "backend/drizzle.config.ts", note: "Optional Drizzle Kit migration config for D1 SQLite." },
        ],
      },
      sections: [
        {
          type: "callout",
          variant: "tip",
          title: "Want the finished deployment-ready code?",
          body: "The complete, deployment-ready Relay repository lives in the `relay/` folder at the root of this repository—organized into `relay/backend/` (Workers, D1 migrations, R2, Durable Objects, Drizzle & Prisma 7) and `relay/frontend/` (Vite + React 19 + Tailwind CSS v4). Open the **Deploy Guide** tab in the top navigation bar for copy-paste instructions on running locally, deploying, or creating your own standalone Git repo.",
        },
        {
          type: "prose",
          id: "d1-prod-concepts",
          heading: "Miniflare Local Simulation, D1 Read Replication & Worker Secrets",
          paragraphs: [
            "Running `wrangler d1 migrations apply relay-db --local` executes your SQL migrations against **Miniflare**, an exact local simulator of D1, R2, and Durable Objects—so you can test every feature offline before touching production with `--remote`.",
            "In production, **Cloudflare D1 Global Read Replication** (via the Sessions API) automatically serves read-heavy chat history from replicas close to each user while preserving sequential consistency, and **Time Travel** lets you restore D1 to any minute within the last 30 days. Always keep sensitive keys like `GITHUB_CLIENT_SECRET` out of `wrangler.jsonc`—upload them with `wrangler secret put` so they are encrypted at rest.",
          ],
        },
        {
          type: "steps",
          title: "Deploy Relay to Cloudflare Workers + D1",
          items: [
            {
              title: "Authenticate Wrangler CLI",
              detail: "Connect your local machine to your Cloudflare account via OAuth.",
              command: "npx wrangler login",
            },
            {
              title: "Create D1 SQLite Database & R2 Media Bucket",
              detail: "Provision the serverless SQLite database and zero-egress object bucket for images and voice notes.",
              command: "npx wrangler d1 create relay-db && npx wrangler r2 bucket create relay-media",
            },
            {
              title: "Apply SQL Migrations Locally & Remotely",
              detail: "Run `migrations/0001_init.sql` and `0002_fts5.sql` against Miniflare (`--local`) and production D1 (`--remote`).",
              command: "npx wrangler d1 migrations apply relay-db --local && npx wrangler d1 migrations apply relay-db --remote",
            },
            {
              title: "Upload OAuth Secrets Securely",
              detail: "Never commit client secrets to `wrangler.jsonc` or Git—store them as encrypted Worker secrets.",
              command: "npx wrangler secret put GITHUB_CLIENT_SECRET",
            },
            {
              title: "Enable Read Replication & Time Travel",
              detail: "Verify 30-day point-in-time Time Travel backups and Global Read Replication readiness.",
              command: "npx wrangler d1 time-travel info relay-db",
            },
            {
              title: "Deploy to the Global Edge",
              detail: "Bundle TypeScript and publish your Worker worldwide.",
              command: "npx wrangler deploy",
            },
          ],
        },
        {
          type: "code",
          title: "Step 1: Configure backend/wrangler.jsonc",
          filename: "backend/wrangler.jsonc",
          language: "json",
          code: `{
  // Enables editor autocomplete & schema validation for every Wrangler setting
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "relay-messaging",
  "main": "src/worker.ts",
  // Locks runtime API behavior to this date so Cloudflare updates never break your app
  "compatibility_date": "2026-12-01",
  // Exposes Node.js built-ins (Buffer, AsyncLocalStorage, etc.) when libraries need them
  "compatibility_flags": ["nodejs_compat"],
  "d1_databases": [
    {
      "binding": "DB",                    // Accessed in TypeScript as \`env.DB\`
      "database_name": "relay-db",
      "database_id": "REPLACE_WITH_D1_UUID"
    }
  ],
  "r2_buckets": [
    {
      "binding": "MEDIA",                 // Accessed in TypeScript as \`env.MEDIA\`
      "bucket_name": "relay-media"
    }
  ],
  "durable_objects": {
    // Maps \`env.ROOMS\` to the exported \`ChatRoom\` class in src/worker.ts
    "bindings": [{ "name": "ROOMS", "class_name": "ChatRoom" }]
  }
}`,
        },
      ],
      quiz: [
        {
          question: "Where should `GITHUB_CLIENT_SECRET` be stored for a production Cloudflare Worker?",
          options: [
            "Hardcoded inside src/worker.ts",
            "Inside wrangler.jsonc committed to GitHub",
            "In encrypted Worker secrets via `wrangler secret put`",
            "Inside the frontend `localStorage`",
          ],
          correctIndex: 2,
          explanation:
            "Worker secrets are encrypted at rest by Cloudflare and injected exclusively into `env` at runtime—never committed to source control.",
        },
      ],
    },
    {
      id: "l-9-3",
      slug: "deploy-frontend-edge",
      moduleId: "mod-09",
      number: "9.3",
      title: "Deploying the Frontend: Workers Static Assets & Static Hosts",
      subtitle:
        "Build Relay's Vite production bundle (`frontend/dist/`) and ship it either on the same domain via Cloudflare Workers Static Assets or independently on Cloudflare Pages / static CDNs.",
      durationMinutes: 12,
      difficulty: "Intermediate",
      relayFeatures: ["accounts", "profiles", "direct-messages", "group-chats"],
      stackDimensions: [],
      walkthrough: {
        previousRecap:
          "In Lesson 9.2 we configured `backend/wrangler.jsonc` and deployed Relay's Workers API, D1 SQLite database, and R2 media bucket.",
        buildGoal:
          "Configure `frontend/.env.example` and link `backend/wrangler.jsonc`'s `assets.directory` to `../frontend/dist` so your built frontend deploys smoothly alongside your edge API (or standalone on Cloudflare Pages).",
        milestoneAfter:
          "Both Relay's backend API and production frontend are deployed globally over HTTPS with content-hashed caching and cookie-safe routing.",
        createdFiles: [
          { path: "frontend/.env.example", note: "Documents VITE_API_BASE_URL for same-origin vs. standalone frontend hosting." },
        ],
        modifiedFiles: [
          { path: "backend/wrangler.jsonc", note: "Binds ../frontend/dist to Cloudflare Workers Static Assets for single-domain deployment." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "frontend-deploy-paths",
          heading: "Production Bundling (`vite build`) & Choosing a Frontend Host",
          paragraphs: [
            "Running `npm run build` inside `relay/frontend/` compiles TypeScript, tree-shakes unused code, emits minified Tailwind CSS v4 styles, and fingerprints every asset filename with a content hash (e.g., `index-tGHG9rHm.js`) inside **`frontend/dist/`** so edge CDNs can cache assets indefinitely without serving stale code.",
            "You have two clean ways to deploy that `frontend/dist/` bundle in production:",
          ],
          bullets: [
            "**Option A — Cloudflare Workers Static Assets (Recommended Single-Domain)**: Point `backend/wrangler.jsonc` at `\"assets\": { \"directory\": \"../frontend/dist\", \"binding\": \"ASSETS\" }`. Running `cd frontend && npm run build` followed by `cd ../backend && npm run deploy` ships both the SPA and API on **one HTTPS origin**—so `SameSite=Lax` session cookies, OAuth redirects, and WebAuthn Passkeys work effortlessly with zero CORS preflights.",
            "**Option B — Standalone Static Host (Cloudflare Pages, Vercel, Netlify, or GitHub Pages)**: Set `VITE_API_BASE_URL=https://relay-messaging.<account>.workers.dev` in `frontend/.env.production` (or your host's build env vars), publish `frontend/dist/`, and update `APP_ORIGIN` plus CORS headers (`Access-Control-Allow-Origin` and `Access-Control-Allow-Credentials: true`) on your Worker to trust your frontend domain.",
            "**Option C — Native Desktop Client (`relay/gpui/`)**: Set `RELAY_API_URL=https://relay-messaging.<account>.workers.dev` in `relay/gpui/.env` and build/run a native 120fps Rust desktop binary via `cargo run --release` that talks directly to your deployed Workers HTTPS + `wss://` endpoints with zero browser engine.",
          ],
        },
        {
          type: "code",
          title: "Step 1: Wire Static Assets & Optional Standalone API Base URL",
          filename: "frontend/.env.example",
          language: "bash",
          code: `# Leave blank when using Vite's local /api proxy (Lesson 5.5)
# OR when serving frontend/dist/ via Cloudflare Workers Static Assets (Option A).
# Set to your deployed Worker URL ONLY when hosting frontend/ separately (Option B):
# VITE_API_BASE_URL=https://relay-messaging.your-subdomain.workers.dev
VITE_API_BASE_URL=`,
        },
        {
          type: "steps",
          title: "Build & Ship Relay's Production Frontend",
          items: [
            {
              title: "Typecheck & Build Production Static Assets",
              detail: "Verify zero TypeScript errors and emit hashed bundles into `relay/frontend/dist/`.",
              command: "cd relay/frontend && npm run typecheck && npm run build",
            },
            {
              title: "Option A (Recommended): Deploy Together via Workers Static Assets",
              detail: "Wrangler uploads `../frontend/dist` alongside your Worker so UI and `/api` share one domain.",
              command: "cd ../backend && npx wrangler deploy",
            },
            {
              title: "Option B (Alternative): Publish Standalone to Cloudflare Pages",
              detail: "Set `VITE_API_BASE_URL` first, rebuild `dist/`, and publish directly to Cloudflare Pages.",
              command: "cd relay/frontend && npx wrangler pages deploy dist --project-name relay-frontend",
            },
            {
              title: "Option C (Optional): Connect the Native GPUI (Rust) Client",
              detail: "Point `relay/gpui/.env` at your deployed Workers origin (`https://relay-messaging.<account>.workers.dev`) and launch the native desktop binary.",
              command: "cd relay/gpui && cp .env.example .env && cargo run --release",
            },
          ],
        },
        {
          type: "comparisonTable",
          title: "Workers Static Assets vs. Standalone Static Hosting",
          headers: ["Concern", "Workers Static Assets (Option A)", "Standalone Static Host (Option B)"],
          rows: [
            ["Origin & Cookies", "Single HTTPS origin — SameSite=Lax cookies work out of the box", "Cross-origin — requires CORS + Access-Control-Allow-Credentials"],
            ["Deploy Command", "One `wrangler deploy` ships frontend + API atomically", "Separate frontend CDN deploy + backend Worker deploy"],
            ["Best For", "Cohesive fullstack apps like Relay", "Multi-client architectures or independent frontend release pipelines"],
          ],
        },
      ],
      quiz: [
        {
          question: "What is the biggest practical advantage of deploying `frontend/dist/` via Cloudflare Workers Static Assets alongside your Relay API?",
          options: [
            "It lets you embed secret API keys in browser JavaScript",
            "Frontend and `/api` share one HTTPS origin, keeping `SameSite=Lax` cookies and Passkeys simple with zero CORS config",
            "It removes the need to run `npm run build`",
            "It replaces SQLite with localStorage",
          ],
          correctIndex: 1,
          explanation:
            "Serving the SPA and API from the exact same origin eliminates cross-origin CORS headers and cross-site cookie restrictions.",
        },
      ],
    },
    {
      id: "l-9-4",
      slug: "deploy-prisma-postgres-guide",
      moduleId: "mod-09",
      number: "9.4",
      title: "Optional Path: Prisma 7 Postgres on Cloudflare Workers",
      subtitle:
        "Configure Prisma 7's Rust-free TypeScript client, `prisma.config.ts`, and edge connection pooling—then compare D1 SQLite vs. Prisma Postgres.",
      durationMinutes: 14,
      difficulty: "Advanced",
      relayFeatures: ["accounts", "direct-messages", "group-chats", "user-stats"],
      stackDimensions: [],
      walkthrough: {
        previousRecap:
          "In Lessons 9.2–9.3 we deployed Relay's Workers backend, D1 SQLite database, and production Vite frontend.",
        buildGoal:
          "Add the optional PostgreSQL deployment configs (`backend/prisma.config.ts` and `backend/prisma/schema.prisma`) using Prisma 7's Rust-free edge client.",
        milestoneAfter:
          "You can deploy Relay on either D1 SQLite or Prisma Postgres—next, Module 10 finishes the course with automated tests and our launch audit.",
        createdFiles: [
          { path: "backend/prisma.config.ts", note: "Prisma 7 config declaring schema path, migrations folder, and DATABASE_URL." },
          { path: "backend/prisma/schema.prisma", note: "Prisma 7 PostgreSQL schema with Rust-free Cloudflare generator." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "prisma-pg-edge",
          heading: "Edge Connection Pooling & Prisma 7's Rust-Free Architecture",
          paragraphs: [
            "Traditional PostgreSQL servers maintain a strict cap on simultaneous TCP connections (often 100–300). Because hundreds of ephemeral Cloudflare Worker isolates can spin up during a traffic spike, opening raw TCP sockets per isolate exhausts Postgres fast. **Connection pooling** (built directly into **Prisma Postgres**, or via **Cloudflare Hyperdrive** for external Postgres) multiplexes thousands of short-lived edge requests cleanly over a bounded pool of warm database connections.",
            "**Prisma 7** removes the legacy Rust query engine completely in favor of a **Rust-free TypeScript client** (`provider = 'prisma-client'` with an explicit `output` directory)—eliminating heavy WASM/binary artifacts and slashing Worker cold-start times. Datasource URLs and migration directories now live cleanly in **`prisma.config.ts`** rather than inside `schema.prisma`.",
          ],
        },
        {
          type: "code",
          title: "Step 1: Create backend/prisma.config.ts (Prisma 7 Configuration)",
          filename: "backend/prisma.config.ts",
          language: "typescript",
          code: `// Load local .env variables when running \`npx prisma migrate deploy\` locally
import "dotenv/config";
import { defineConfig, env } from "prisma/config";

// Prisma 7 centralizes schema paths, migrations, and connection URLs in TypeScript
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // env("DATABASE_URL") throws a clear startup error if the pooled URL is missing
    url: env("DATABASE_URL"),
  },
});`,
        },
        {
          type: "code",
          title: "Step 2: Define backend/prisma/schema.prisma (Prisma 7 Generator)",
          filename: "backend/prisma/schema.prisma",
          language: "prisma",
          code: `// Prisma 7 Rust-free client: emits plain TypeScript directly into src/generated/prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
  runtime  = "cloudflare" // Optimizes imports for Cloudflare Workers isolates
}

datasource db {
  provider = "postgresql"
  // Connection URL is intentionally omitted here—configured in prisma.config.ts in Prisma 7
}

model User {
  id        String    @id @default(cuid()) // Collision-resistant string ID
  email     String    @unique
  handle    String    @unique
  role      String    @default("member")
  createdAt DateTime  @default(now())
  profile   Profile?                        // Optional 1-to-1 relation
  messages  Message[]                       // 1-to-many relation
}

model Profile {
  userId      String   @id
  // onDelete: Cascade mirrors our SQLite FOREIGN KEY constraint from Lesson 2.1
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  displayName String
  bio         String   @default("")
  statusText  String   @default("Online")
  accentColor String   @default("#6366f1")
  updatedAt   DateTime @updatedAt
}

model Message {
  id             String       @id @default(cuid())
  conversationId String
  senderId       String
  sender         User         @relation(fields: [senderId], references: [id])
  body           String
  createdAt      BigInt
  attachments    Attachment[]

  // Composite index mirroring idx_messages_conv_time for instant cursor pagination
  @@index([conversationId, createdAt(sort: Desc)])
}

model Attachment {
  id         String  @id @default(cuid())
  messageId  String
  message    Message @relation(fields: [messageId], references: [id], onDelete: Cascade)
  kind       String
  filename   String
  mimeType   String
  byteSize   Int
  caption    String?
  ocrText    String?
  transcript String?
  storageKey String
}`,
        },
        {
          type: "comparisonTable",
          title: "Cloudflare D1 SQLite vs. Prisma 7 Postgres",
          headers: ["Dimension", "Cloudflare D1 (SQLite)", "Prisma 7 Postgres"],
          rows: [
            ["Best Fit", "Zero-ops edge apps, read-heavy chat, single-file simplicity", "Complex Postgres extensions (pgvector, JSONB, PostGIS), heavy concurrent writes"],
            ["Full-Text Search", "Built-in FTS5 + bm25() triggers", "tsvector + GIN index / pg_trgm"],
            ["Edge Latency", "Co-located with Workers + Global Read Replication", "Pooled edge endpoint / Hyperdrive"],
            ["Migrations", "wrangler d1 migrations apply", "npx prisma migrate deploy"],
            ["ORM Ergonomics", "Raw SQL or Drizzle ORM", "Rust-free Prisma 7 Client + prisma.config.ts"],
          ],
        },
      ],
      quiz: [
        {
          question: "Why do edge serverless runtimes use connection pooling (like Prisma Postgres or Hyperdrive) with PostgreSQL?",
          options: [
            "Because Postgres cannot store strings",
            "To prevent hundreds of ephemeral Worker isolates from exhausting Postgres TCP connection limits",
            "To disable SQL transactions",
            "Because Workers only support XML",
          ],
          correctIndex: 1,
          explanation:
            "Pooling multiplexes thousands of short-lived serverless requests across a bounded pool of healthy Postgres connections.",
        },
      ],
    },
  ],
};
