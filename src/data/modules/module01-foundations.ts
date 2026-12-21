import type { CurriculumModule } from "../types";

export const module01: CurriculumModule = {
  id: "mod-01",
  number: 1,
  title: "Foundations: Architecture, TypeScript & Node.js",
  shortTitle: "Foundations",
  description:
    "Scaffold the Relay repository from scratch, learn how every layer fits together, and master the exact TypeScript and Node.js building blocks used across the entire project.",
  accent: "indigo",
  icon: "Layers",
  lessons: [
    {
      id: "l-1-1",
      slug: "relay-architecture",
      moduleId: "mod-01",
      number: "1.1",
      title: "The Relay Fullstack Architecture",
      subtitle:
        "Scaffold the `relay/` workspace and map every messaging feature to database tables, edge APIs, media storage, and UI state.",
      durationMinutes: 12,
      difficulty: "Beginner",
      relayFeatures: [
        "accounts",
        "profiles",
        "direct-messages",
        "group-chats",
        "media-upload",
        "group-search",
        "user-stats",
      ],
      stackDimensions: ["frontend", "backend", "database"],
      walkthrough: {
        buildGoal:
          "Initialize the `relay/backend/` workspace with `backend/package.json` and `backend/tsconfig.json`, and map out the two deployment-ready folders (`backend/` and `frontend/`) we will populate step by step.",
        milestoneAfter:
          "You have a strict TypeScript + ESM project scaffold ready for shared domain types in Lesson 1.2.",
        createdFiles: [
          { path: "backend/package.json", note: "Declares ESM mode, Wrangler/Vitest scripts, and Relay backend dependencies." },
          { path: "backend/tsconfig.json", note: "Enables strict TypeScript checking and Workers/Node ESM compatibility." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "what-we-build",
          heading: "What You Will Build: Relay (Step by Step)",
          paragraphs: [
            "Instead of disconnected toy snippets, every single lesson in WebDev Wormhole adds concrete files to one cohesive, production-shaped messaging application called **Relay**. Watch the **Relay Project Tree** on the right (or via the button above) as we build Relay from two config files here to a complete, tested, edge-deployed app by Lesson 10.1.",
            "Relay supports all seven core messaging features: user accounts (OAuth PKCE & Passkeys), customizable profiles, 1-on-1 direct messages, group chats for three or more people, image and audio uploads with real waveform playback, live user statistics, and a group-wide search bar that ranks results across both message text and attachment content.",
            "Architecturally, Relay is designed from day one to be native to **Cloudflare Workers**. That means our backend relies on Web Standard APIs (`Request`, `Response`, `URLPattern`, Web Crypto, `ReadableStream`) rather than Node-only globals—while still running smoothly on local Node.js 24/26 during development or when using the optional Express 5 path.",
          ],
          bullets: [
            "**`backend/migrations/` & `backend/src/db/`** — SQL schema migrations, queries, and optional Drizzle/Postgres adapters (Module 2).",
            "**`backend/src/shared/`** — TypeScript types, Zod validators, and search/tokenization logic shared across server and tests (Modules 1, 8 & 10).",
            "**`backend/src/server/`** — HTTP router, REST routes, Durable Object WebSocket rooms, auth, and media streaming (Modules 3, 4, 6 & 9).",
            "**`frontend/`** — Standalone Vite + TypeScript + Tailwind v4 SPA with reactive UI components, API/WebSocket client, audio waveforms, and search UX (Modules 5, 6, 7 & 8).",
            "Zero lock-in: switch between Raw SQLite, Drizzle ORM, or PostgreSQL—and between React 19, Svelte 5, SolidJS 2, Vue 3.6, or Angular 22—at any point using the global Stack Path bar.",
          ],
        },
        {
          type: "code",
          title: "Step 1: Initialize backend/package.json & Strict backend/tsconfig.json",
          filename: "backend/tsconfig.json",
          language: "json",
          code: `{
  // Compiler settings shared across Relay's server, shared, and client code
  "compilerOptions": {
    "target": "ES2024",                 // Emit modern JS supported by Node 24/26 and Workers
    "module": "ESNext",                 // Use standard import/export (ES Modules)
    "moduleResolution": "Bundler",      // Match Vite and Wrangler module resolution
    "strict": true,                     // Turn on all strict null & type safety checks
    "erasableSyntaxOnly": true,         // Allow Node 24/26 to run .ts files directly without a build step
    "noUncheckedIndexedAccess": true,   // Treat array[i] as T | undefined to prevent runtime crashes
    "noEmit": true                      // Vite / Wrangler bundle our code; tsc only type-checks
  },
  "include": ["src"]
}`,
          caption:
            "Every lesson ahead builds inside `src/` under these strict TypeScript guardrails.",
        },
        {
          type: "diagram",
          diagramId: "fullstack-overview",
          title: "Relay End-to-End Request Flow",
          caption:
            "Click any node to inspect its role in accounts, messaging, media streaming, and group-wide search.",
        },
        {
          type: "comparisonTable",
          title: "Feature-to-Layer Architecture Map",
          headers: ["Relay Feature", "Database Tables", "Backend Primitive", "Frontend UI"],
          rows: [
            ["User Accounts", "users, oauth_accounts, passkeys, sessions", "PKCE + WebAuthn + SHA-256 session cookies", "Auth Modal & Passkey Prompt"],
            ["User Profiles", "profiles", "PATCH /api/profile + Zod 4 validation", "Profile Editor & Status Badge"],
            ["Direct Messages", "conversations (dm), conversation_members, messages", "Keyset pagination + WebSocket room", "1-on-1 Thread & Composer"],
            ["Message Groups (3+)", "conversations (group), conversation_members", "Role-checked fan-out + Durable Object", "Group Sidebar & Roster Popover"],
            ["User Statistics", "messages, attachments, conversation_members", "SQL CTEs & window functions", "Activity Charts & Metrics Cards"],
            ["Image & Audio Media", "attachments + R2/local blob store", "Magic-byte sniff + HTTP 206 Range", "Lightbox & Waveform Player"],
            ["Group-Wide Search", "search_index (FTS5) / tsvector + OCR/transcripts", "BM25 + fuzzy edit distance + weights", "Search Bar, Filters & Jump"],
          ],
        },
      ],
      quiz: [
        {
          question: "Why does Relay build its core API on Web Standard Request and Response objects?",
          options: [
            "Because browsers cannot parse JSON otherwise",
            "So the exact same TypeScript handlers run natively on Cloudflare Workers and modern Node.js",
            "Because SQLite requires Web Standard headers",
            "To avoid writing TypeScript interfaces",
          ],
          correctIndex: 1,
          explanation:
            "Cloudflare Workers, Deno, Bun, and modern Node.js all implement the Fetch Standard (Request, Response, Headers, URL), making your backend portable across edge and server runtimes.",
        },
      ],
    },
    {
      id: "l-1-2",
      slug: "typescript-essentials",
      moduleId: "mod-01",
      number: "1.2",
      title: "TypeScript Essentials for Fullstack Apps",
      subtitle:
        "Create Relay's shared domain contracts while mastering interfaces, discriminated unions, generics, utility types, and Zod 4 runtime validation.",
      durationMinutes: 18,
      difficulty: "Beginner",
      relayFeatures: ["accounts", "direct-messages", "media-upload"],
      stackDimensions: [],
      walkthrough: {
        previousRecap:
          "In Lesson 1.1 we initialized `backend/package.json` and strict `backend/tsconfig.json` and mapped out Relay's `backend/` and `frontend/` structure.",
        buildGoal:
          "Write `backend/src/shared/types.ts` (our shared domain models for profiles, attachments, and generic API responses) and `backend/src/shared/validators.ts` (Zod 4 runtime schemas that validate untrusted network payloads).",
        milestoneAfter:
          "Both Relay's backend routes and frontend UI can share exact TypeScript contracts and runtime validators—eliminating client/server payload drift.",
        createdFiles: [
          { path: "backend/src/shared/types.ts", note: "Interfaces, discriminated unions, generic ApiResult<T>, and utility types shared across Relay." },
          { path: "backend/src/shared/validators.ts", note: "Zod 4 runtime schemas for validating incoming API payloads." },
        ],
      },
      sections: [
        {
          type: "callout",
          variant: "beginner-ts",
          title: "New to TypeScript? Start here in 60 seconds",
          collapsible: true,
          body: "TypeScript is JavaScript plus a compile-time type checker. Modern **TypeScript 6 & 7** (with TS 7's native Go-powered `tsgo` compiler delivering ~10× faster builds) checks every property access, function argument, and return value—then erases the types cleanly. Enabling `erasableSyntaxOnly` ensures your `.ts` files run directly in **Node.js 24/26** via native type stripping with zero extra build step.",
          codeExample: {
            language: "typescript",
            filename: "hello-ts.ts",
            code: `// An interface names the exact shape an object must satisfy
interface User {
  id: string;
  handle: string;
  displayName: string;
  bio?: string; // The '?' means bio is optional (string | undefined)
}

// Parameter and return types (: User, : string) are checked before code runs
function formatMention(user: User): string {
  // Narrow the optional property before interpolating it into the string
  const suffix = user.bio ? \` — \${user.bio}\` : "";
  return \`@\${user.handle}\${suffix}\`;
}`,
          },
        },
        {
          type: "prose",
          id: "ts-interfaces-unions",
          heading: "Interfaces & Discriminated Unions",
          paragraphs: [
            "An **interface** defines a structural contract for an object—any object that has the required properties with matching types satisfies the interface (this is called *structural typing*). You can build on an existing interface with `extends` to avoid repeating shared fields.",
            "Messaging apps also handle values that share a base shape but diverge by category—like an **image** attachment (`width`, `height`, `ocrText`) versus an **audio** attachment (`durationSec`, `peaks`, `transcript`). Instead of cramming twenty optional fields onto one loose interface, TypeScript lets you combine distinct interfaces with the union operator (`|`) and distinguish them with a shared literal tag such as `kind: 'image' | 'audio'`. This pattern is called a **discriminated union**.",
            "When you branch on `switch (att.kind)`, TypeScript automatically *narrows* the variable inside each `case`: inside `'image'`, accessing `att.width` is safe and `att.durationSec` is a compile error; adding a `default` check assigning `att` to `never` guarantees the compiler warns you if you ever add a third attachment kind (like `'video'`) and forget to handle it.",
          ],
        },
        {
          type: "prose",
          id: "ts-generics",
          heading: "Generics: Reusable Type Parameters (`<T>`)",
          paragraphs: [
            "A **generic** is a *type parameter*—just like a function parameter accepts a value when you call a function, a generic (`<T>`) accepts a **type** when you use a type or call a function. Without generics, you would either have to copy-paste `MessageApiResult`, `ProfileApiResult`, and `StatsApiResult` for every endpoint, or fall back to `any` and lose all type safety.",
            "When we write `type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError }`, `T` is a placeholder filled in by the caller: `ApiResult<Profile>` means `result.data` is guaranteed to be a `Profile`, while `ApiResult<Message[]>` means `result.data` is a `Message[]`. You can also restrict what types `T` is allowed to be using a **generic constraint** (`<T extends { id: string }>`), telling TypeScript that any type passed in must at least have an `id` field.",
          ],
        },
        {
          type: "prose",
          id: "ts-utility-types",
          heading: "Built-In Utility Types (`Partial`, `Pick`, `Omit`, `Record`)",
          paragraphs: [
            "Rather than duplicating interfaces for create/update forms, TypeScript includes built-in generic **utility types** that transform one type into another:",
          ],
          bullets: [
            "**`Partial<T>`** — makes every property of `T` optional (ideal for `PATCH` requests where a user only edits their bio).",
            "**`Omit<T, Keys>`** — copies `T` while removing specified keys (e.g., `Omit<Profile, 'userId'>` prevents clients from overwriting their own `userId`).",
            "**`Pick<T, Keys>`** — keeps only the listed keys (e.g., `Pick<User, 'id' | 'handle'>` for lightweight mention previews).",
            "**`Record<K, V>`** — builds a dictionary/map type with keys of type `K` and values of type `V` (e.g., `Record<string, number>` for unread counts by conversation ID).",
          ],
        },
        {
          type: "code",
          title: "Step 2: Create Relay's Shared Domain Types",
          filename: "backend/src/shared/types.ts",
          language: "typescript",
          code: `// 1) Base interface holding fields common to ALL attachments in Relay
export interface BaseAttachment {
  id: string;
  filename: string;
  mimeType: string;
  byteSize: number;
  storageKey: string; // Object key inside Cloudflare R2 or local uploads/
}

// 2) Specialized interfaces extend BaseAttachment and add a literal "kind" tag
export interface ImageAttachment extends BaseAttachment {
  kind: "image"; // Discriminant tag: literal string "image"
  width: number;
  height: number;
  caption?: string;
  ocrText?: string; // Extracted text indexed by Relay's group search
}

export interface AudioAttachment extends BaseAttachment {
  kind: "audio"; // Discriminant tag: literal string "audio"
  durationSec: number;
  peaks: number[]; // 48 normalized 0..1 amplitude bars for the waveform player
  transcript?: string;
}

// 3) Discriminated union: an Attachment is strictly one of these two shapes
export type Attachment = ImageAttachment | AudioAttachment;

// Narrowing helper: TypeScript knows which properties exist inside each case
export function describeAttachment(att: Attachment): string {
  switch (att.kind) {
    case "image":
      // Narrowed to ImageAttachment -> width and height are guaranteed numbers
      return \`Image \${att.filename} (\${att.width}×\${att.height})\`;
    case "audio":
      // Narrowed to AudioAttachment -> durationSec is guaranteed to exist
      return \`Audio \${att.filename} (\${att.durationSec.toFixed(1)}s)\`;
    default: {
      // Exhaustiveness check: if a new variant is added later, assigning to \`never\` fails at compile time
      const _exhaustive: never = att;
      return _exhaustive;
    }
  }
}

// 4) Generics (<T>): reusable type-safe envelope for EVERY Relay API endpoint
export type ApiResult<T> =
  | { ok: true; data: T } // T is filled in by the caller, e.g. ApiResult<Profile>
  | { ok: false; error: { code: string; message: string } };

// Generic function with a constraint: works on ANY list of records that have an \`id\`
export function indexById<T extends { id: string }>(items: T[]): Record<string, T> {
  const map: Record<string, T> = {};
  for (const item of items) {
    map[item.id] = item; // Safe because the constraint guarantees \`item.id\` is a string
  }
  return map;
}

// 5) Utility types: derive PATCH payloads directly from the core Profile interface
export interface Profile {
  userId: string;
  displayName: string;
  bio: string;
  statusText: string;
  accentColor: string;
}

// Remove immutable \`userId\`, then make all remaining fields optional for partial updates
export type UpdateProfileInput = Partial<Omit<Profile, "userId">>;`,
          caption:
            "Every layer of Relay—database queries, API handlers, and frontend components—imports these exact contracts from `src/shared/types.ts`.",
        },
        {
          type: "prose",
          id: "ts-runtime-validation",
          heading: "Compile-Time Types vs. Runtime Validation (Zod 4)",
          paragraphs: [
            "Because TypeScript erases types at runtime, it cannot stop a malicious client from sending `{ displayName: 12345 }` over HTTP. At every trust boundary (API request bodies, URL query parameters, webhooks, environment variables), validate incoming `unknown` data with **Zod 4** and infer your TypeScript type directly from that schema.",
            "Zod 4 ships a unified `error` parameter, top-level format validators like `z.email()` and `z.uuid()`, built-in `z.toJSONSchema()` for API docs, and a tiny tree-shakable `zod/mini` build for edge/browser bundles.",
          ],
        },
        {
          type: "code",
          title: "Step 3: Create Zod 4 Runtime Validators",
          filename: "backend/src/shared/validators.ts",
          language: "typescript",
          code: `import { z } from "zod";

// Define runtime validation rules for creating a 3+ person Relay group
export const CreateGroupSchema = z.object({
  // Trim whitespace first, then enforce length bounds
  title: z.string().trim().min(2).max(60),
  // Zod 4 top-level format helper with unified \`error\` message
  ownerEmail: z.email({ error: "Enter a valid email address" }),
  // Creator + at least 2 other user IDs guarantees 3+ total group members
  memberIds: z
    .array(z.string().min(1))
    .min(2, { error: "Add at least 2 other people so the group has 3+ members" }),
});

// Single source of truth: infer the static TypeScript type straight from the Zod schema
export type CreateGroupInput = z.infer<typeof CreateGroupSchema>;

// Parse untrusted \`unknown\` JSON from a network request; throws a ZodError if invalid
export function parseCreateGroup(raw: unknown): CreateGroupInput {
  return CreateGroupSchema.parse(raw);
}

// Built-in Zod 4 JSON Schema export (handy for OpenAPI docs or client tooling)
export const createGroupJsonSchema = z.toJSONSchema(CreateGroupSchema);`,
        },
      ],
      quiz: [
        {
          question: "What problem do TypeScript generics (`<T>`) solve in `ApiResult<T>`?",
          options: [
            "They encrypt HTTP response bodies automatically",
            "They let you reuse one wrapper type across many endpoints while preserving the exact inner data type instead of using `any`",
            "They run runtime JSON validation inside the browser",
            "They convert SQLite tables into CSS variables",
          ],
          correctIndex: 1,
          explanation:
            "Generics act as type parameters so `ApiResult<Profile>` and `ApiResult<Message[]>` share one definition while keeping strict compile-time checking on `.data`.",
        },
        {
          question: "Which statement accurately describes TypeScript types at runtime?",
          options: [
            "TypeScript automatically rejects invalid JSON payloads on your server",
            "TypeScript erases types during compilation, so trust boundaries still need runtime validation",
            "Discriminated unions only work in React",
            "The `any` type enforces the strictest checking",
          ],
          correctIndex: 1,
          explanation:
            "TypeScript performs static checking only. Always validate untrusted network inputs at runtime with a schema validator like Zod 4.",
        },
      ],
    },
    {
      id: "l-1-3",
      slug: "nodejs-fundamentals",
      moduleId: "mod-01",
      number: "1.3",
      title: "Node.js Fundamentals & the Edge Bridge",
      subtitle:
        "Build Relay's portable runtime utilities while mastering ESM modules, async/await, the Event Loop, Streams, Buffers, and Web Standards.",
      durationMinutes: 16,
      difficulty: "Beginner",
      relayFeatures: ["media-upload", "direct-messages", "accounts"],
      stackDimensions: [],
      embeddedLab: "ts-event-loop",
      walkthrough: {
        previousRecap:
          "In Lesson 1.2 we created Relay's shared types (`backend/src/shared/types.ts`) and Zod 4 validators (`backend/src/shared/validators.ts`).",
        buildGoal:
          "Create `backend/src/server/runtime.ts` with SHA-256 token hashing, UTC timestamps, and streaming byte-counting helpers that work identically on Node.js 24/26 and Cloudflare Workers.",
        milestoneAfter:
          "Relay has portable crypto and binary streaming primitives ready for session hashing (Module 4) and media uploads (Module 6).",
        createdFiles: [
          { path: "backend/src/server/runtime.ts", note: "Portable Web Crypto SHA-256, Temporal timestamps, and ReadableStream utilities." },
        ],
      },
      sections: [
        {
          type: "callout",
          variant: "beginner-node",
          title: "New to Node.js? Mental model in 60 seconds",
          collapsible: true,
          body: "Modern **Node.js 24 LTS & 26 Active LTS** run TypeScript natively via type stripping (`node src/server.ts`), ship a built-in SQLite module (`node:sqlite`), parse `.env` files natively (`process.loadEnvFile()`), and enable the timezone-aware **Temporal API** by default in Node 26. Instead of spawning one OS thread per HTTP request, Node coordinates async I/O on a single main thread driven by the Event Loop.",
        },
        {
          type: "prose",
          id: "esm-async-streams",
          heading: "ESM Modules, `async`/`await`, Buffers & Streams",
          paragraphs: [
            "**ES Modules (ESM)** are the standard JavaScript module system (`import` / `export`), enabled by setting `\"type\": \"module\"` in `package.json`. Unlike older CommonJS (`require()`), ESM supports static analysis, top-level `await`, and works identically in browsers, Node.js, and Cloudflare Workers. When importing Node built-ins, always use the explicit `node:` prefix (e.g., `import fs from 'node:fs'`).",
            "**`async` / `await`** is clean syntax built on top of `Promise<T>`. Marking a function `async` makes it return a `Promise`. When execution hits `await db.query(...)`, only that function pauses while the JavaScript main thread stays completely free to serve other users' chat messages—resuming your function as soon as the Promise resolves.",
            "**Buffers, `Uint8Array`, and Streams** handle raw binary data like PNG images and WAV voice notes. A `Uint8Array` (or Node's `Buffer` subclass) holds raw bytes in memory. If a user uploads a 25 MB audio recording, loading all 25 MB into a single `Uint8Array` wastes RAM; a **`ReadableStream<Uint8Array>`** processes the upload chunk-by-chunk (e.g., 64 KB at a time) so memory stays flat.",
          ],
        },
        {
          type: "prose",
          id: "event-loop-phases",
          heading: "The Event Loop: Call Stack, Microtasks & Macrotasks",
          paragraphs: [
            "Every time synchronous code finishes running on the Call Stack, the runtime immediately drains the entire **Microtask Queue** (`Promise.then`, `await` continuations, `queueMicrotask`) before executing the next Timer or I/O callback from the **Macrotask Queue**.",
            "Understanding this rule prevents subtle bugs like assuming `setTimeout(..., 0)` runs before a resolved `Promise`. Step through a live Relay message-dispatch trace in the interactive lab below!",
          ],
        },
        {
          type: "code",
          title: "Step 1: Build Portable Crypto, Time & Stream Utilities",
          filename: "backend/src/server/runtime.ts",
          language: "typescript",
          code: `// Relay keeps server utilities Web-Standard-first so they run on BOTH Node 24/26 and Cloudflare Workers

// Hash a raw session token into a lowercase hex SHA-256 string (used in Module 4)
export async function sha256Hex(token: string): Promise<string> {
  // TextEncoder turns a UTF-8 string into raw bytes (Uint8Array)
  const bytes = new TextEncoder().encode(token);
  // crypto.subtle is the async Web Crypto API—non-blocking on the Event Loop
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  // Convert the 32-byte ArrayBuffer into a 64-character hexadecimal string
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

// Return an ISO-8601 UTC timestamp using Node 26's native Temporal API when available
export function currentIsoUtc(): string {
  // Falls back cleanly to Date on older runtimes without crashing
  return typeof Temporal !== "undefined"
    ? Temporal.Now.instant().toString()
    : new Date().toISOString();
}

// Measure an incoming media upload stream chunk-by-chunk without loading the whole file into RAM
export async function countStreamBytes(stream: ReadableStream<Uint8Array>): Promise<number> {
  // Lock the stream to a single reader so chunks are pulled sequentially
  const reader = stream.getReader();
  let total = 0;
  try {
    while (true) {
      // \`await\` yields back to the Event Loop until the next network chunk arrives
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
    }
    return total;
  } finally {
    // Always release the stream lock—even if an error occurs mid-upload
    reader.releaseLock();
  }
}`,
        },
        {
          type: "comparisonTable",
          title: "Modern Node.js 24/26 vs. Cloudflare Workers Web Standard",
          headers: ["Concern", "Modern Node.js (24 LTS / 26 LTS)", "Edge-Native Standard (Preferred)"],
          rows: [
            ["HTTP Server", "node:http or fetch-based server", "export default { fetch(req: Request): Promise<Response> }"],
            ["Local SQLite", "node:sqlite (DatabaseSync, built-in)", "env.DB (Cloudflare D1 binding)"],
            ["Hashing / Randomness", "node:crypto / globalThis.crypto", "crypto.subtle.digest / crypto.getRandomValues"],
            ["Dates & Timezones", "Temporal API (default in Node 26)", "Temporal / ISO-8601 UTC strings"],
            ["Streaming Media", "fs.createReadStream() / Web Streams", "ReadableStream / Response(stream)"],
            ["Config / Secrets", "process.loadEnvFile() / process.env", "env.MY_SECRET (passed per request)"],
          ],
        },
      ],
      quiz: [
        {
          question: "After synchronous code finishes on the Call Stack, which queue is drained FIRST?",
          options: [
            "setTimeout / Timer queue",
            "Microtask queue (resolved Promises / await continuations)",
            "DNS lookup pool",
            "File system close queue",
          ],
          correctIndex: 1,
          explanation:
            "The runtime drains all queued microtasks (`Promise.then`, `queueMicrotask`) before advancing to the next macrotask such as `setTimeout` or I/O callbacks.",
        },
      ],
    },
  ],
};
