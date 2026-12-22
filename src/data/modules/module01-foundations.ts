import type { CurriculumModule } from "../types";
import { WEB_FRONTENDS, callout, codeBlock, diagram, file, prose, quiz, table } from "./dsl";

export const module01: CurriculumModule = {
  id: "mod-01", number: 1, title: "Foundations: Architecture, TypeScript & Node.js", shortTitle: "Foundations",
  description: "Scaffold the Relay repository from scratch, learn how every layer fits together, and master the TypeScript and Node.js building blocks used across the project.",
  accent: "indigo", icon: "Layers",
  lessons: [
    {
      id: "l-1-1", slug: "relay-architecture", moduleId: "mod-01", number: "1.1",
      title: "The Relay Fullstack Architecture",
      subtitle: "Scaffold the `relay/` workspace and map every messaging feature to database tables, edge APIs, media storage, and UI state.",
      durationMinutes: 10, difficulty: "Beginner",
      relayFeatures: ["accounts", "profiles", "direct-messages", "group-chats", "media-upload", "group-search", "user-stats"],
      stackDimensions: ["frontend", "backend", "database"],
      walkthrough: {
        buildGoal: "Initialize `relay/backend/` with `backend/package.json` and `backend/tsconfig.json`, and map out the deployment-ready project folders we will populate step by step.",
        milestoneAfter: "You have a strict TypeScript + ESM project scaffold ready for shared domain types in Lesson 1.2.",
        createdFiles: [
          file("backend/package.json", "Declares ESM mode, Wrangler/Vitest scripts, and Relay backend dependencies."),
          file("backend/tsconfig.json", "Enables strict TypeScript checking and Workers/Node ESM compatibility."),
        ],
      },
      sections: [
        prose("what-we-build", "What You Will Build: Relay (Step by Step)", [
          "A **fullstack web application** connects three layers: a **frontend client** (the interface users see and click), a **backend API server** (code that enforces auth, business rules, and data validation), and a **database** (persistent storage that remembers users and messages after a restart). Every lesson in WebDev Wormhole adds concrete files to one cohesive, production-shaped messaging app called **Relay**—watch the **Relay Project Tree** grow from two config files here to a tested, edge-deployed app by Lesson 10.1.",
          "Relay supports all seven core messaging features: user accounts (OAuth PKCE & Passkeys), customizable profiles with editable profile pictures, 1-on-1 direct messages, group chats for three or more people, image and audio uploads with waveform playback, live user statistics, and group-wide search across both message text and attachment content.",
          "Every code sample, walkthrough file path, and lesson in this course adapts automatically to your active **Stack Path** in the top navigation bar.",
        ]),
        prose("workspace-layout-web", "Your Workspace Layout", [
          "On your selected web stack, Relay splits cleanly into a backend API (`backend/`) and a browser **SPA (Single-Page Application)** (`frontend/`—a web app that loads one HTML shell and swaps views dynamically in JavaScript without full-page reloads):",
        ], [
          "**`backend/migrations/` & `backend/src/db/`** — SQL schema migrations, queries, and database adapters (Module 2).",
          "**`backend/src/shared/`** — Shared TypeScript types, Zod 4 validators, and search/tokenization logic (Modules 1, 8 & 10).",
          "**`backend/src/server/`** — HTTP router, REST routes, Durable Object WebSocket rooms, auth, and media streaming (Modules 3, 4, 6 & 9).",
          "**`frontend/`** — Standalone Vite + TypeScript + Tailwind CSS v4 SPA wired to `/api` and WebSockets (Modules 5–8).",
        ], { frontend: WEB_FRONTENDS }),
        prose("workspace-layout-gpui", "Your Workspace Layout (Backend + Native GPUI Desktop)", [
          "On the **GPUI (Rust)** track, Relay pairs our TypeScript/Cloudflare Workers backend (`backend/`) with a GPU-accelerated native desktop client (`gpui/`):",
        ], [
          "**`backend/migrations/` & `backend/src/db/`** — SQL schema migrations, queries, and database adapters (Module 2).",
          "**`backend/src/shared/`** — Shared TypeScript types, Zod 4 validators, and search/tokenization logic (Modules 1, 8 & 10).",
          "**`backend/src/server/`** — HTTP router, REST routes, Durable Object WebSocket rooms, auth, and media streaming (Modules 3, 4, 6 & 9).",
          "**`gpui/`** — Native 120fps Rust desktop client built with Zed's GPUI crate connecting to your deployed Workers API over HTTPS/WebSockets (Modules 5–9).",
        ], { frontend: ["gpui"] }),
        codeBlock("Step 1: Initialize Strict backend/tsconfig.json", "backend/tsconfig.json", "json", `{
  // Strict TypeScript settings shared across Relay's backend, shared logic, and tests
  "compilerOptions": {
    "target": "ES2024",                 // Modern JS supported by Node 24/26 and Cloudflare Workers
    "module": "ESNext",                 // Standard import/export (ES Modules)
    "moduleResolution": "Bundler",      // Match Vite and Wrangler module resolution
    "strict": true,                     // Full strict null & type safety checks
    "erasableSyntaxOnly": true,         // Allow Node 24/26 to run .ts files via native type stripping
    "noUncheckedIndexedAccess": true,   // Treat array[i] as T | undefined to prevent runtime crashes
    "noEmit": true                      // Wrangler / Vite bundle our code; tsc only type-checks
  },
  "include": ["src"]
}`, "Every lesson ahead builds inside `src/` under these strict TypeScript guardrails."),
        diagram("fullstack-overview", "Relay End-to-End Request Flow", "Click any node to inspect its role in accounts, messaging, media streaming, and group-wide search."),
        table("Feature-to-Layer Architecture Map", ["Relay Feature", "Database Tables", "Backend Primitive", "Frontend UI"], [
          ["User Accounts", "users, oauth_accounts, passkeys, sessions", "PKCE + WebAuthn + SHA-256 session cookies", "Auth Modal & Passkey Prompt"],
          ["User Profiles", "profiles (avatar_url)", "PATCH /api/profile + POST/DELETE /api/profile/avatar", "Profile & Avatar Editor"],
          ["Direct Messages", "conversations (dm), conversation_members, messages", "Keyset pagination + WebSocket room", "1-on-1 Thread & Composer"],
          ["Message Groups (3+)", "conversations (group), conversation_members", "Role-checked fan-out + Durable Object", "Group Sidebar & Roster"],
          ["User Statistics", "messages, attachments, conversation_members", "SQL CTEs & window functions", "Activity Charts & Metrics"],
          ["Image & Audio Media", "attachments + R2/local blob store", "Magic-byte sniff + HTTP 206 Range", "Lightbox & Waveform Player"],
          ["Group-Wide Search", "Full-text search index + OCR/transcripts", "BM25 + fuzzy edit distance + weights", "Search Bar, Filters & Jump"],
        ]),
      ],
      quiz: [quiz(
        "Why does Relay build its core API on Web Standard Request and Response objects?",
        ["Because browsers cannot parse JSON otherwise", "So the exact same TypeScript handlers run natively on Cloudflare Workers and modern Node.js", "Because SQLite requires Web Standard headers", "To avoid writing TypeScript interfaces"],
        1,
        "Cloudflare Workers, Deno, Bun, and modern Node.js all implement the Fetch Standard (Request, Response, Headers, URL), making handlers portable across edge and server runtimes."
      )],
    },
    {
      id: "l-1-2", slug: "typescript-essentials", moduleId: "mod-01", number: "1.2",
      title: "TypeScript Essentials for Fullstack Apps",
      subtitle: "Create Relay's shared domain contracts while mastering interfaces, discriminated unions, generics, utility types, and Zod 4 runtime validation.",
      durationMinutes: 18, difficulty: "Beginner",
      relayFeatures: ["accounts", "direct-messages", "media-upload"], stackDimensions: [],
      walkthrough: {
        previousRecap: "In Lesson 1.1 we initialized `backend/package.json` and strict `backend/tsconfig.json`.",
        buildGoal: "Write `backend/src/shared/types.ts` (shared domain models for profiles, attachments, and generic API responses) and `backend/src/shared/validators.ts` (Zod 4 runtime schemas).",
        milestoneAfter: "Relay's backend routes and frontend UI share exact TypeScript contracts and runtime validators—eliminating client/server payload drift.",
        createdFiles: [
          file("backend/src/shared/types.ts", "Interfaces, discriminated unions, generic ApiResult<T>, and utility types shared across Relay."),
          file("backend/src/shared/validators.ts", "Zod 4 runtime schemas for validating incoming API payloads."),
        ],
      },
      sections: [
        callout("beginner-ts", "New to TypeScript? Start here in 60 seconds", "TypeScript is JavaScript plus a compile-time type checker. Modern **TypeScript 6 & 7** (with TS 7's native Go-powered `tsgo` compiler) checks property access, arguments, and return values—then erases the types cleanly. Enabling `erasableSyntaxOnly` lets **Node.js 24/26** run `.ts` files directly via native type stripping.", {
          collapsible: true,
          codeExample: {
            language: "typescript", filename: "hello-ts.ts",
            code: `// Interface defines the required object shape; '?' marks bio as optional (string | undefined)
interface User { id: string; handle: string; displayName: string; bio?: string; }

// Type annotations on parameters and return values are checked at compile time, then erased
function formatMention(user: User): string {
  // Narrow optional bio before interpolating so we never print "undefined"
  const suffix = user.bio ? \` — \${user.bio}\` : "";
  return \`@\${user.handle}\${suffix}\`;
}`,
          },
        }),
        prose("ts-interfaces-unions", "Interfaces & Discriminated Unions", [
          "An **interface** defines a structural contract for an object—any object with matching properties satisfies it (*structural typing*), and `extends` builds specialized interfaces cleanly.",
          "Messaging apps handle variants that share base fields but diverge by category—like an **image** (`width`, `height`, `ocrText`) vs. an **audio** clip (`durationSec`, `peaks`, `transcript`). Combining interfaces with `|` and a shared literal tag (`kind: 'image' | 'audio'`) creates a **discriminated union**. Switching on `att.kind` narrows the type automatically, and assigning `default` to `never` guarantees compile-time exhaustiveness.",
        ]),
        prose("ts-generics", "Generics: Reusable Type Parameters (`<T>`)", [
          "A **generic** is a *type parameter*: just like a function parameter accepts a value at runtime, a generic (`<T>`) accepts a **type** when you use a type or call a function. Without generics, you would duplicate `ProfileApiResult` and `MessageApiResult` for every endpoint—or fall back to `any` and lose type safety.",
          "In `type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError }`, `T` is filled in by the caller (`ApiResult<Profile>` guarantees `result.data` is a `Profile`). Adding a **generic constraint** (`<T extends { id: string }>`) restricts `T` to types that carry an `id` field.",
        ]),
        prose("ts-utility-types", "Built-In Utility Types (`Partial`, `Pick`, `Omit`, `Record`)", ["Transform existing interfaces without copy-pasting fields:"], [
          "**`Partial<T>`** — makes every property optional (ideal for `PATCH` updates).",
          "**`Omit<T, Keys>`** — drops specified keys (e.g., `Omit<Profile, 'userId'>` blocks editing `userId`).",
          "**`Pick<T, Keys>`** — keeps only listed keys (e.g., `Pick<User, 'id' | 'handle'>`).",
          "**`Record<K, V>`** — dictionary type mapping keys `K` to values `V` (e.g., `Record<string, number>`).",
        ]),
        codeBlock("Step 2: Create Relay's Shared Domain Types", "backend/src/shared/types.ts", "typescript", `// 1) Base interface shared by every uploaded file, extended with a literal \`kind\` discriminant
export interface BaseAttachment { id: string; filename: string; mimeType: string; byteSize: number; storageKey: string; }
export interface ImageAttachment extends BaseAttachment { kind: "image"; width: number; height: number; caption?: string; ocrText?: string; }
export interface AudioAttachment extends BaseAttachment { kind: "audio"; durationSec: number; peaks: number[]; transcript?: string; }
// Discriminated union: switching on \`att.kind\` narrows ImageAttachment vs AudioAttachment automatically
export type Attachment = ImageAttachment | AudioAttachment;

// 2) Exhaustive switch: if a 3rd attachment kind is ever added, assigning to \`never\` fails at compile time
export function describeAttachment(att: Attachment): string {
  switch (att.kind) {
    case "image": return \`Image \${att.filename} (\${att.width}×\${att.height})\`;
    case "audio": return \`Audio \${att.filename} (\${att.durationSec.toFixed(1)}s)\`;
    default: { const _exhaustive: never = att; return _exhaustive; }
  }
}

// 3) Generics (<T>): reuse one API response envelope across every endpoint without losing type safety
export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: { code: string; message: string } };
// Generic constraint (\`extends { id: string }\`) ensures any array passed in has a string \`id\` property
export function indexById<T extends { id: string }>(items: T[]): Record<string, T> {
  return Object.fromEntries(items.map((item) => [item.id, item]));
}

// 4) Utility types: Omit blocks editing userId, and Partial makes remaining fields optional for PATCH
export interface Profile { userId: string; displayName: string; bio: string; statusText: string; accentColor: string; avatarUrl?: string | null; }
export type UpdateProfileInput = Partial<Omit<Profile, "userId">>;`, "Every layer of Relay imports these exact contracts from `src/shared/types.ts`."),
        prose("what-is-zod", "What Is Zod? Runtime Validation for TypeScript", [
          "**Zod** is a TypeScript-first schema declaration and runtime validation library. Because TypeScript erases every type before your code runs, static interfaces alone cannot stop a malformed HTTP request (`{ displayName: 12345 }`) from reaching your database.",
          "With Zod, you define a single schema describing valid data (`z.object({ ... })`) and validate untrusted `unknown` inputs at every trust boundary (API bodies, URL params, env vars). Call `.parse(raw)` when you want invalid input to throw, or `.safeParse(raw)` to handle errors cleanly without `try/catch`—then derive the exact TypeScript type via **`z.infer<typeof Schema>`** so runtime checks and static types never drift apart.",
          "**Zod 4** introduces a unified `error` option, top-level format helpers (`z.email()`, `z.uuid()`), `z.flattenError()` for clean API error responses, and built-in `z.toJSONSchema()` for OpenAPI/tooling.",
        ]),
        codeBlock("Step 3: Create Zod 4 Runtime Validators", "backend/src/shared/validators.ts", "typescript", `import { z } from "zod";

// 1) Runtime schema validating incoming JSON for creating a 3+ person Relay group
export const CreateGroupSchema = z.object({
  title: z.string().trim().min(2).max(60), // Strip whitespace before enforcing 2..60 chars
  ownerEmail: z.email({ error: "Enter a valid email address" }), // Zod 4 top-level email format helper
  // Creator + at least 2 other members guarantees 3+ total participants
  memberIds: z.array(z.string().min(1)).min(2, { error: "Add at least 2 other members" }),
});

// 2) Derive the static TypeScript type directly from the schema so types & runtime checks never drift
export type CreateGroupInput = z.infer<typeof CreateGroupSchema>;

// 3) Validate untrusted \`unknown\` network JSON (throws ZodError if invalid)
export const parseCreateGroup = (raw: unknown): CreateGroupInput => CreateGroupSchema.parse(raw);

// 4) Built-in Zod 4 JSON Schema export for OpenAPI docs and client tooling
export const createGroupJsonSchema = z.toJSONSchema(CreateGroupSchema);`),
      ],
      quiz: [
        quiz("What problem do TypeScript generics (`<T>`) solve in `ApiResult<T>`?", [
          "They encrypt HTTP response bodies automatically",
          "They let you reuse one wrapper type across many endpoints while preserving the exact inner data type instead of using `any`",
          "They run runtime JSON validation inside the browser",
          "They convert SQLite tables into CSS variables",
        ], 1, "Generics act as type parameters so `ApiResult<Profile>` and `ApiResult<Message[]>` share one definition while keeping strict checking on `.data`."),
        quiz("Which statement accurately describes TypeScript types at runtime?", [
          "TypeScript automatically rejects invalid JSON payloads on your server",
          "TypeScript erases types during compilation, so trust boundaries still need runtime validation",
          "Discriminated unions only work in React",
          "The `any` type enforces the strictest checking",
        ], 1, "TypeScript performs static checking only. Always validate untrusted network inputs at runtime with a schema validator like Zod 4."),
      ],
    },
    {
      id: "l-1-3", slug: "nodejs-fundamentals", moduleId: "mod-01", number: "1.3",
      title: "Node.js Fundamentals & the Edge Bridge",
      subtitle: "Build Relay's portable runtime utilities while mastering ESM modules, async/await, the Event Loop, Streams, Buffers, and Web Standards.",
      durationMinutes: 15, difficulty: "Beginner",
      relayFeatures: ["media-upload", "direct-messages", "accounts"], stackDimensions: [], embeddedLab: "ts-event-loop",
      walkthrough: {
        previousRecap: "In Lesson 1.2 we created `backend/src/shared/types.ts` and `backend/src/shared/validators.ts`.",
        buildGoal: "Create `backend/src/server/runtime.ts` with SHA-256 token hashing, UTC timestamps, and streaming byte-counting helpers portable across Node 24/26 and Workers.",
        milestoneAfter: "Relay has portable crypto and binary streaming primitives ready for session hashing (Module 4) and media uploads (Module 6).",
        createdFiles: [file("backend/src/server/runtime.ts", "Portable Web Crypto SHA-256, Temporal timestamps, and ReadableStream utilities.")],
      },
      sections: [
        prose("what-is-node", "What Is Node.js?", [
          "**Node.js** is an open-source runtime that executes JavaScript and TypeScript outside the web browser—powering API servers, CLI tools, build pipelines, and local development servers. Under the hood, it pairs Chrome's **V8** JavaScript engine with **libuv**, an event-driven C library that handles thousands of concurrent network connections and file operations without spawning one OS thread per request.",
          "Modern **Node.js 24 LTS & 26 Active LTS** include almost everything a fullstack developer used to install packages for: native TypeScript execution via type stripping (`node src/server.ts`), built-in `fetch` and Web Crypto (`crypto.subtle`), a built-in SQLite driver (`node:sqlite`), `.env` loading (`process.loadEnvFile()`), and the **Temporal** date/time API in Node 26. In Relay, Node powers our local tooling, tests, and `wrangler dev` while sharing Web Standard code directly with Cloudflare Workers.",
        ], undefined, { backend: ["none"] }),
        prose("what-is-node-express", "What Is Node.js?", [
          "**Node.js** is an open-source runtime that executes JavaScript and TypeScript outside the web browser—powering API servers, CLI tools, build pipelines, and local development servers. Under the hood, it pairs Chrome's **V8** JavaScript engine with **libuv**, an event-driven C library that handles thousands of concurrent network connections and file operations without spawning one OS thread per request.",
          "Modern **Node.js 24 LTS & 26 Active LTS** include almost everything a fullstack developer used to install packages for: native TypeScript execution via type stripping (`node src/server.ts`), built-in `fetch` and Web Crypto (`crypto.subtle`), a built-in SQLite driver (`node:sqlite`), `.env` loading (`process.loadEnvFile()`), and the **Temporal** date/time API in Node 26. On your selected **Express 5** track, Node runs your local Express API server, tooling, and tests while sharing portable Web Standard helpers with edge deployments.",
        ], undefined, { backend: ["express"] }),
        callout("beginner-node", "Node.js quick mental model", "Instead of blocking a thread while waiting for SQLite or an HTTP call to finish, Node registers the work with the OS and immediately moves on to the next incoming request—resuming your `async` function as soon as the result arrives.", { collapsible: true }),
        prose("esm-async-streams", "ESM Modules, `async`/`await`, Buffers & Streams", [
          "**ES Modules (ESM)** (`import`/`export`, enabled via `\"type\": \"module\"`) work identically across browsers, Node, and Workers—always prefix Node built-ins with `node:` (e.g., `node:fs`).",
          "**`async`/`await`** pauses only the awaiting function while the Event Loop keeps serving other chat messages. For binary media, `Uint8Array` holds raw bytes in memory, while **`ReadableStream<Uint8Array>`** processes uploads chunk-by-chunk so a 25 MB voice note never spikes server RAM.",
        ]),
        prose("event-loop-phases", "The Event Loop: Call Stack, Microtasks & Macrotasks", [
          "Because JavaScript executes on a single thread, Node's **Event Loop** coordinates async work by running synchronous code on the **Call Stack**, then draining finished callbacks from two priority queues without ever blocking other users.",
          "Whenever the Call Stack clears, the runtime drains the entire **Microtask Queue** (`Promise.then`, `await` continuations, `queueMicrotask`) *before* executing the next Timer or I/O callback from the **Macrotask Queue**—meaning resolved Promises always outrun `setTimeout(..., 0)`. Step through a live Relay trace below!",
        ]),
        codeBlock("Step 1: Build Portable Crypto, Time & Stream Utilities", "backend/src/server/runtime.ts", "typescript", `// Web-Standard-first helpers that run identically on Node 24/26 and Cloudflare Workers

// 1) Hash opaque session tokens with Web Crypto SHA-256 before storing them in the database
export async function sha256Hex(token: string): Promise<string> {
  // Encode UTF-8 string -> Uint8Array bytes, then compute 32-byte digest asynchronously
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  // Convert each byte (0..255) into a 2-character lowercase hex pair
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

// 2) ISO-8601 UTC timestamp using Node 26's built-in Temporal API with standard Date fallback
export const currentIsoUtc = (): string =>
  typeof Temporal !== "undefined" ? Temporal.Now.instant().toString() : new Date().toISOString();

// 3) Measure an upload stream chunk-by-chunk without buffering a large voice note into RAM
export async function countStreamBytes(stream: ReadableStream<Uint8Array>): Promise<number> {
  const reader = stream.getReader(); // Locks the stream to this consumer
  let total = 0;
  try {
    while (true) {
      // Yields back to the Event Loop while waiting for the next network chunk
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
    }
    return total;
  } finally {
    // Always release the stream lock even if an error interrupts reading
    reader.releaseLock();
  }
}`),
        table("Modern Node.js 24/26 vs. Cloudflare Workers Web Standard", ["Concern", "Modern Node.js (24 LTS / 26 LTS)", "Edge-Native Standard (Preferred)"], [
          ["HTTP Server", "node:http or fetch-based server", "export default { fetch(req: Request): Promise<Response> }"],
          ["Local SQLite", "node:sqlite (DatabaseSync, built-in)", "env.DB (Cloudflare D1 binding)"],
          ["Hashing / Randomness", "node:crypto / globalThis.crypto", "crypto.subtle.digest / crypto.getRandomValues"],
          ["Dates & Timezones", "Temporal API (default in Node 26)", "Temporal / ISO-8601 UTC strings"],
          ["Streaming Media", "fs.createReadStream() / Web Streams", "ReadableStream / Response(stream)"],
          ["Config / Secrets", "process.loadEnvFile() / process.env", "env.MY_SECRET (passed per request)"],
        ]),
      ],
      quiz: [quiz(
        "After synchronous code finishes on the Call Stack, which queue is drained FIRST?",
        ["setTimeout / Timer queue", "Microtask queue (resolved Promises / await continuations)", "DNS lookup pool", "File system close queue"],
        1,
        "The runtime drains all queued microtasks (`Promise.then`, `queueMicrotask`) before advancing to the next macrotask such as `setTimeout`."
      )],
    },
  ],
};
