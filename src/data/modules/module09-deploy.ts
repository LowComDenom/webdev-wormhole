import type { CurriculumModule } from "../types";

export const module09: CurriculumModule = {
  id: "mod-09",
  number: 9,
  title: "Cloudflare Workers, D1 SQLite & Prisma Postgres Deploy",
  shortTitle: "Edge Deploy",
  description:
    "Write Cloudflare Workers-native TypeScript, configure wrangler.jsonc with D1 SQLite and R2 media storage, and follow the optional Prisma Postgres edge deployment path.",
  accent: "amber",
  icon: "Cloud",
  lessons: [
    {
      id: "l-9-1",
      slug: "cloudflare-workers-native",
      moduleId: "mod-09",
      number: "9.1",
      title: "Writing Cloudflare Workers-Native TypeScript",
      subtitle: "Understand V8 isolates, ExportedHandler<Env>, bindings, and nodejs_compat.",
      durationMinutes: 13,
      difficulty: "Intermediate",
      relayFeatures: ["accounts", "direct-messages", "group-chats", "media-upload"],
      stackDimensions: [],
      sections: [
        {
          type: "prose",
          id: "workers-model",
          heading: "V8 Isolates vs. Containers",
          paragraphs: [
            "Unlike traditional Node.js servers that boot one long-lived process in a single region, Cloudflare Workers run your TypeScript inside lightweight V8 Isolates across 300+ global edge locations with millisecond cold starts. Every resource—your D1 SQLite database (`env.DB`), R2 media bucket (`env.MEDIA`), Durable Objects (`env.ROOMS`), and secrets—is injected explicitly through the `env` argument on each request.",
          ],
        },
        {
          type: "diagram",
          diagramId: "edge-topology",
          title: "Cloudflare Workers Production Topology",
          caption: "Inspect how Workers connect to D1 SQLite, R2 storage, Durable Objects, and optional Prisma Postgres.",
        },
        {
          type: "code",
          title: "Typed Cloudflare Workers Entrypoint",
          filename: "src/worker.ts",
          language: "typescript",
          code: `export interface Env {
  DB: D1Database;
  MEDIA: R2Bucket;
  ROOMS: DurableObjectNamespace;
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;
  DATABASE_URL?: string; // optional Prisma Postgres Accelerate / Hyperdrive URL
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/ws/")) {
      const roomId = url.pathname.split("/").pop() ?? "global";
      const stub = env.ROOMS.get(env.ROOMS.idFromName(roomId));
      return stub.fetch(request);
    }

    if (url.pathname.startsWith("/api/media/")) {
      const key = url.pathname.replace("/api/media/", "");
      return serveMediaRange(request, env, key);
    }

    // Background analytics write that never delays the HTTP response
    ctx.waitUntil(recordTelemetry(env, url.pathname));
    return router.handle(request, env);
  },
} satisfies ExportedHandler<Env>;`,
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
      subtitle: "Step-by-step production deployment with Wrangler, migrations, secrets, and GitHub Actions.",
      durationMinutes: 15,
      difficulty: "Intermediate",
      relayFeatures: ["accounts", "direct-messages", "group-chats", "media-upload", "group-search"],
      stackDimensions: [],
      embeddedLab: "deploy-config",
      sections: [
        {
          type: "steps",
          title: "Deploy Relay to Cloudflare Workers + D1",
          items: [
            {
              title: "Authenticate Wrangler CLI",
              detail: "Connect your local machine to your Cloudflare account.",
              command: "npx wrangler login",
            },
            {
              title: "Create D1 SQLite Database & R2 Media Bucket",
              detail: "Provision the serverless SQLite database and object storage bucket for images and voice notes.",
              command: "npx wrangler d1 create relay-db && npx wrangler r2 bucket create relay-media",
            },
            {
              title: "Apply SQL Migrations Locally & Remotely",
              detail: "Run your schema and FTS5 migration files against local dev and production D1.",
              command: "npx wrangler d1 migrations apply relay-db --local && npx wrangler d1 migrations apply relay-db --remote",
            },
            {
              title: "Upload OAuth Secrets Securely",
              detail: "Never commit client secrets to wrangler.jsonc or Git.",
              command: "npx wrangler secret put GITHUB_CLIENT_SECRET",
            },
            {
              title: "Enable Read Replication & Time Travel",
              detail: "Cloudflare D1 supports Global Read Replication (via the Sessions API) for low-latency reads near every user, plus 30-day point-in-time Time Travel backups out of the box.",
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
          title: "wrangler.jsonc Configuration",
          filename: "wrangler.jsonc",
          language: "json",
          code: `{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "relay-messaging",
  "main": "src/worker.ts",
  "compatibility_date": "2026-12-01",
  "compatibility_flags": ["nodejs_compat"],
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "relay-db",
      "database_id": "REPLACE_WITH_D1_UUID"
    }
  ],
  "r2_buckets": [
    {
      "binding": "MEDIA",
      "bucket_name": "relay-media"
    }
  ],
  "durable_objects": {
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
      slug: "deploy-prisma-postgres-guide",
      moduleId: "mod-09",
      number: "9.3",
      title: "Optional Path: Prisma 7 Postgres on Cloudflare Workers",
      subtitle: "Configure Prisma 7's Rust-free TypeScript client, prisma.config.ts, and edge connection pooling—then compare D1 SQLite vs. Prisma Postgres.",
      durationMinutes: 14,
      difficulty: "Advanced",
      relayFeatures: ["accounts", "direct-messages", "group-chats", "user-stats"],
      stackDimensions: [],
      sections: [
        {
          type: "prose",
          id: "prisma-pg-edge",
          heading: "Running Prisma 7 & PostgreSQL From Edge Isolates",
          paragraphs: [
            "Traditional PostgreSQL servers maintain a limited number of persistent TCP connections. When hundreds of Cloudflare Worker isolates spin up simultaneously, opening direct TCP sockets per request can exhaust Postgres quickly. Prisma Postgres solves this out of the box with built-in edge connection pooling (or Cloudflare Hyperdrive for external Postgres).",
            "**Prisma 7** removes the legacy Rust query engine completely in favor of a **Rust-free TypeScript client** using the new `prisma-client` generator with an explicit `output` directory—cutting bundle size and cold starts on Workers. Datasource URLs and migration paths now live in `prisma.config.ts` instead of `schema.prisma`.",
          ],
        },
        {
          type: "code",
          title: "prisma.config.ts (Prisma 7 Configuration)",
          filename: "prisma.config.ts",
          language: "typescript",
          code: `import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("DATABASE_URL"), // Prisma Postgres pooled URL
  },
});`,
        },
        {
          type: "code",
          title: "prisma/schema.prisma (Prisma 7 Generator)",
          filename: "prisma/schema.prisma",
          language: "prisma",
          code: `generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
  runtime  = "cloudflare"
}

datasource db {
  provider = "postgresql"
  // Connection URL is configured in prisma.config.ts in Prisma 7
}

model User {
  id        String   @id @default(cuid())
  email     String   @unique
  handle    String   @unique
  role      String   @default("member")
  createdAt DateTime @default(now())
  profile   Profile?
  messages  Message[]
}

model Profile {
  userId      String   @id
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
          title: "Cloudflare D1 SQLite vs. Prisma Postgres",
          headers: ["Dimension", "Cloudflare D1 (SQLite)", "Prisma Postgres"],
          rows: [
            ["Best Fit", "Zero-ops edge apps, read-heavy chat, single-file simplicity", "Complex Postgres extensions (pgvector, JSONB, PostGIS), large writes"],
            ["Full-Text Search", "Built-in FTS5 + bm25() triggers", "tsvector + GIN index / pg_trgm"],
            ["Edge Latency", "Co-located with Workers + Global Read Replication", "Pooled edge endpoint / Hyperdrive"],
            ["Migrations", "wrangler d1 migrations apply", "npx prisma migrate deploy"],
            ["ORM Ergonomics", "Raw SQL or Drizzle ORM", "Rust-free Prisma 7 Client + prisma.config.ts"],
          ],
        },
      ],
      quiz: [
        {
          question: "Why do edge serverless runtimes use connection pooling (like Prisma Accelerate or Hyperdrive) with PostgreSQL?",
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
