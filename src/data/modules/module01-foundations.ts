import type { CurriculumModule } from "../types";

export const module01: CurriculumModule = {
  id: "mod-01",
  number: 1,
  title: "Foundations: Architecture, TypeScript & Node.js",
  shortTitle: "Foundations",
  description:
    "Learn how Relay fits together end-to-end, then master the essential TypeScript and Node.js concepts needed to follow every module from scratch.",
  accent: "indigo",
  icon: "Layers",
  lessons: [
    {
      id: "l-1-1",
      slug: "relay-architecture",
      moduleId: "mod-01",
      number: "1.1",
      title: "The Relay Fullstack Architecture",
      subtitle: "Mapping every user feature to database tables, edge APIs, media buckets, and UI state.",
      durationMinutes: 10,
      difficulty: "Beginner",
      relayFeatures: ["accounts", "profiles", "direct-messages", "group-chats", "media-upload", "group-search", "user-stats"],
      stackDimensions: ["frontend", "backend", "database"],
      sections: [
        {
          type: "prose",
          id: "what-we-build",
          heading: "What You Will Build: Relay",
          paragraphs: [
            "Instead of disconnected toy examples, every module in WebDev Wormhole builds one cohesive, production-shaped messaging application called Relay. Relay supports user accounts with OAuth and Passkeys, customizable profiles, 1-on-1 direct messages, group chats for three or more people, image and audio uploads with real waveform playback, live user statistics, and a group-wide search bar that ranks results across both message text and attachment content.",
            "Architecturally, Relay is designed from day one to be native to Cloudflare Workers. That means our backend relies on Web Standard APIs (Request, Response, URLPattern, Web Crypto, Streams) rather than Node-only globals—while still running smoothly on local Node.js during development or when using the optional Express path.",
          ],
          bullets: [
            "Single-source-of-truth TypeScript types shared across API handlers, database rows, and frontend components.",
            "Zero lock-in: switch between Raw SQLite, Drizzle ORM, or PostgreSQL—and between React 19, Svelte 5, SolidJS 2, Vue 3.6, or Angular 22—at any point using the global stack bar.",
            "Every feature you read about can be tested live inside the embedded labs and the interactive Relay Sandbox.",
          ],
        },
        {
          type: "diagram",
          diagramId: "fullstack-overview",
          title: "Relay End-to-End Request Flow",
          caption: "Click any node to inspect its role in accounts, messaging, media streaming, and group-wide search.",
        },
        {
          type: "comparisonTable",
          title: "Feature-to-Layer Architecture Map",
          headers: ["Relay Feature", "Database Tables", "Backend Primitive", "Frontend UI"],
          rows: [
            ["User Accounts", "users, oauth_accounts, passkeys, sessions", "PKCE + WebAuthn + SHA-256 session cookies", "Auth Modal & Passkey Prompt"],
            ["User Profiles", "profiles", "PATCH /api/profile + Zod validation", "Profile Editor & Status Badge"],
            ["Direct Messages", "conversations (dm), conversation_members, messages", "Keyset pagination + WebSocket room", "1-on-1 Thread & Composer"],
            ["Message Groups (3+)", "conversations (group), conversation_members", "Role-checked fan-out + Durable Object", "Group Sidebar & Roster Popover"],
            ["User Statistics", "messages, attachments, conversation_members", "SQL CTEs & window functions", "Activity Charts & Metrics Cards"],
            ["Image & Audio Media", "attachments + R2/local blob store", "Magic-byte sniff + HTTP 206 Range", "Lightbox & Waveform Player"],
            ["Group-Wide Search", "messages_fts / tsvector + OCR/transcripts", "BM25 + fuzzy edit distance + weights", "Search Bar, Filters & Jump"],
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
      subtitle: "All the type theory you actually need: interfaces, discriminated unions, generics, utility types, and runtime validation.",
      durationMinutes: 14,
      difficulty: "Beginner",
      relayFeatures: ["accounts", "direct-messages", "media-upload"],
      stackDimensions: [],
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
            code: `// Types describe the exact shape of data
interface User {
  id: string;
  handle: string;
  displayName: string;
  bio?: string; // optional: string | undefined
}

function formatMention(user: User): string {
  // TypeScript narrows optional bio safely with ??
  const suffix = user.bio ? \` — \${user.bio}\` : "";
  return \`@\${user.handle}\${suffix}\`;
}`,
          },
        },
        {
          type: "prose",
          id: "ts-core-patterns",
          heading: "Discriminated Unions & Result Types",
          paragraphs: [
            "Messaging apps deal with events and attachments that share some properties but differ in others. Instead of stuffing twenty optional fields onto one loose interface, TypeScript lets you model each variant explicitly using a literal tag property—commonly named `kind` or `type`. This pattern is called a discriminated union.",
            "When you write a `switch (att.kind)` statement, TypeScript narrows the type inside each branch automatically. Inside `case 'image'`, `width` and `ocrText` are guaranteed to exist; inside `case 'audio'`, `durationSec` and `transcript` are guaranteed to exist.",
          ],
        },
        {
          type: "code",
          title: "Modeling Relay Attachments & API Results",
          filename: "src/shared/types.ts",
          language: "typescript",
          code: `export interface BaseAttachment {
  id: string;
  filename: string;
  mimeType: string;
  byteSize: number;
  storageKey: string;
}

export interface ImageAttachment extends BaseAttachment {
  kind: "image";
  width: number;
  height: number;
  caption?: string;
  ocrText?: string;
}

export interface AudioAttachment extends BaseAttachment {
  kind: "audio";
  durationSec: number;
  peaks: number[]; // normalized 0..1 waveform bars
  transcript?: string;
}

export type Attachment = ImageAttachment | AudioAttachment;

// Exhaustive narrowing helper: compiler errors if a new variant is missed
export function describeAttachment(att: Attachment): string {
  switch (att.kind) {
    case "image":
      return \`Image \${att.filename} (\${att.width}×\${att.height})\`;
    case "audio":
      return \`Audio \${att.filename} (\${att.durationSec.toFixed(1)}s)\`;
    default: {
      const _exhaustive: never = att;
      return _exhaustive;
    }
  }
}

// Generic API envelope + Utility Types (Pick / Omit / Partial)
export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: string; message: string } };

export interface Profile {
  userId: string;
  displayName: string;
  bio: string;
  statusText: string;
  accentColor: string;
}

// Only mutable profile fields are allowed in PATCH requests
export type UpdateProfileInput = Partial<Omit<Profile, "userId">>;`,
          caption: "Combining discriminated unions with `never` exhaustiveness checks prevents silent runtime bugs whenever new message types are added.",
        },
        {
          type: "prose",
          id: "ts-runtime-validation",
          heading: "Compile-Time Types vs. Runtime Validation",
          paragraphs: [
            "Because TypeScript erases types at runtime, it cannot stop a malicious client from sending `{ displayName: 12345 }` over HTTP. At every trust boundary (API request bodies, URL query parameters, webhooks, environment variables), validate incoming `unknown` data with **Zod 4** (or Valibot) and infer your TypeScript type directly from that schema. Zod 4 ships a unified `error` option, top-level format validators like `z.email()` / `z.uuid()`, built-in `z.toJSONSchema()`, and a tiny tree-shakable `zod/mini` build for edge/browser bundles.",
          ],
        },
        {
          type: "code",
          title: "Inferring Types from a Zod 4 Runtime Validator",
          filename: "src/shared/validators.ts",
          language: "typescript",
          code: `import { z } from "zod";

// Zod 4 uses unified \`error\` options and top-level format validators (z.email(), z.uuid())
export const CreateGroupSchema = z.object({
  title: z.string().trim().min(2).max(60),
  ownerEmail: z.email({ error: "Enter a valid email address" }),
  memberIds: z
    .array(z.string().min(1))
    .min(2, { error: "Add at least 2 other people so the group has 3+ members" }),
});

// Single source of truth: TS type stays in sync with runtime rules
export type CreateGroupInput = z.infer<typeof CreateGroupSchema>;

export function parseCreateGroup(raw: unknown): CreateGroupInput {
  return CreateGroupSchema.parse(raw);
}

// Built-in JSON Schema export (no third-party adapter needed in Zod 4)
export const createGroupJsonSchema = z.toJSONSchema(CreateGroupSchema);`,
        },
      ],
      quiz: [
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
            "TypeScript performs static checking only. Always validate untrusted network inputs at runtime with a schema validator like Zod.",
        },
      ],
    },
    {
      id: "l-1-3",
      slug: "nodejs-fundamentals",
      moduleId: "mod-01",
      number: "1.3",
      title: "Node.js Fundamentals & the Edge Bridge",
      subtitle: "Understand the event loop, async/await, ESM modules, Streams, Buffers, and how Node maps to Cloudflare Workers.",
      durationMinutes: 15,
      difficulty: "Beginner",
      relayFeatures: ["media-upload", "direct-messages", "accounts"],
      stackDimensions: [],
      embeddedLab: "ts-event-loop",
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
          id: "event-loop-phases",
          heading: "Call Stack, Microtasks & Macrotasks",
          paragraphs: [
            "Every time a JavaScript turn finishes executing synchronous code on the Call Stack, the runtime immediately drains the entire Microtask Queue (`Promise.then`, `await` continuations, `queueMicrotask`) before executing the next Timer or I/O callback from the Macrotask Queue.",
            "Understanding this rule prevents subtle bugs like assuming `setTimeout(..., 0)` runs before a resolved `Promise`. Try the interactive lab below to step through a real Relay message-dispatch event loop trace!",
          ],
        },
        {
          type: "code",
          title: "ESM, Web Crypto & Streams (Portable Across Node & Workers)",
          filename: "src/server/runtime-basics.ts",
          language: "typescript",
          code: `// Use ES Modules ("type": "module" in package.json)
// Prefer node: prefix for Node built-ins or Web Standards for edge portability

export async function sha256Hex(token: string): Promise<string> {
  // Works identically in Node 24/26, browsers, AND Cloudflare Workers
  const bytes = new TextEncoder().encode(token);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// Explicit resource management (\`using\`) + native Temporal timestamps (Node 26 default)
export function currentIsoUtc(): string {
  return typeof Temporal !== "undefined"
    ? Temporal.Now.instant().toString()
    : new Date().toISOString();
}

// Streaming a large audio file avoids buffering the entire upload in RAM
export async function countStreamBytes(stream: ReadableStream<Uint8Array>): Promise<number> {
  const reader = stream.getReader();
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
    }
    return total;
  } finally {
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
