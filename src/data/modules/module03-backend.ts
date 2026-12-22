import type { CurriculumModule } from "../types";
import routerRaw from "../../../relay/backend/src/server/router.ts?raw";
import chatRoomRaw from "../../../relay/backend/src/server/chat-room.ts?raw";
import testAuthScriptRaw from "../../../relay/backend/scripts/test-auth-profile.sh?raw";
import testMessagingScriptRaw from "../../../relay/backend/scripts/test-messaging-idor.sh?raw";
import testAuthPs1Raw from "../../../relay/backend/scripts/test-auth-profile.ps1?raw";
import testMessagingPs1Raw from "../../../relay/backend/scripts/test-messaging-idor.ps1?raw";
import { callout, codeBlock, file, prose, quiz, steps, table } from "./dsl";

export const module03: CurriculumModule = {
  id: "mod-03", number: 3, title: "Backend Architecture: Zero-Framework vs Express", shortTitle: "Backend API",
  description: "Expose Relay's database over HTTP with a composable router and middleware pipeline, role-checked REST endpoints for DMs/groups, real-time Durable Object WebSocket rooms, and automated curl verification scripts.",
  accent: "emerald", icon: "Server",
  lessons: [
    {
      id: "l-3-1", slug: "routing-middleware-pipelines", moduleId: "mod-03", number: "3.1",
      title: "Routing & Composable Middleware Pipelines",
      subtitle: "Build Relay's HTTP router and composable middleware onion pipeline.",
      durationMinutes: 15, difficulty: "Intermediate",
      relayFeatures: ["accounts", "profiles", "direct-messages", "group-chats"], stackDimensions: ["backend"], embeddedLab: "middleware-pipeline",
      walkthrough: {
        previousRecap: "In Module 2 we built Relay's relational schema, transactions, pagination, analytics, and full-text search.",
        buildGoal: "Build the core HTTP router and middleware runner (`backend/src/server/{routerFile}`) that matches paths, extracts `:id` params, runs shared layers, and catches errors.",
        milestoneAfter: "Relay accepts HTTP requests, matches parameterized routes, runs middleware in order, and returns clean JSON errors.",
        createdFiles: [file("backend/src/server/{routerFile}", "Core HTTP router, middleware pipeline, and centralized error boundary.")],
      },
      sections: [
        prose("what-is-web-standard", "Why Zero-Framework Web Standards?", [
          "Instead of installing a heavy HTTP framework, Relay's **No Framework** path builds directly on the **Fetch Standard** (`Request`, `Response`, `Headers`, `URL`) and **`URLPattern`**—APIs built natively into Cloudflare Workers, Deno, Bun, and modern Node.js 24/26.",
          "With roughly 25 lines of TypeScript and zero third-party routing dependencies, you get named path parameters (`/api/conversations/:id/messages`), a tiny bundle with instant cold starts, and full clarity over every byte of the request/response lifecycle.",
        ], undefined, { backend: ["none"] }),
        prose("what-is-express", "What Is Express?", [
          "**Express** is the most widely used minimalist web framework for Node.js. Rather than imposing a rigid MVC folder hierarchy, Express gives you two clean primitives: an **`app` / `Router`** for mapping HTTP methods and URL paths (`/conversations/:id/messages`) to handler functions, and composable **`(req, res, next)` middleware** functions for parsing JSON, checking auth cookies, logging, and error handling.",
          "**Express 5** modernizes the classic API with automatic forwarding of rejected `async` route promises straight to your 4-argument error middleware—eliminating repetitive `try/catch` wrappers on every handler.",
        ], undefined, { backend: ["express"] }),
        prose("middleware-pattern", "Routers, Middleware & the Onion Model", [
          "An **HTTP router** inspects an incoming method and URL path (e.g., `POST /api/conversations/42/messages`) and dispatches it to the matching handler. **Middleware** are reusable functions wrapped around routes for cross-cutting concerns like **CORS (Cross-Origin Resource Sharing—browser rules governing cross-domain requests)**, request timing, session auth, and error catching.",
          "Middleware layers run like an **onion**: code *before* `await next()` executes on the way in, and code *after* `await next()` finalizes the outgoing `Response`. Because `URLPattern` handles `:id` parameter extraction natively, our `Router` composes layers in order inside one top-level `try/catch` error boundary.",
        ], undefined, { backend: ["none"] }),
        prose("middleware-pattern-express", "Routers, Middleware & the Onion Model in Express 5", [
          "An **HTTP router** matches an incoming method and URL path to its handler, while **middleware** (`app.use(...)`) are reusable `(req, res, next)` functions layered around routes for JSON body limits, **CORS (Cross-Origin Resource Sharing)**, request timing, session auth, and error handling.",
          "Layers run top-to-bottom like an **onion** until a middleware either calls `next()` or short-circuits by sending a response. In **Express 5**, any rejected promise inside an `async` route handler forwards automatically to your 4-argument `(err, req, res, next)` error middleware.",
        ], undefined, { backend: ["express"] }),
        {
          type: "adaptiveCode", title: "Step 1: Build Relay's Router & Middleware Runner", dimension: "backend",
          variants: {
            none: { label: "No Framework (Web Standard)", language: "typescript", filename: "backend/src/server/router.ts", code: routerRaw.trim() },
            express: {
              label: "Express 5", language: "typescript", filename: "backend/src/server/app.express.ts",
              code: `import express, { type Request, type Response, type NextFunction } from "express";

// Create the root Express application instance
export const app = express();

// 1) Parse incoming JSON bodies while capping payload size at 2 MB to block memory DoS
app.use(express.json({ limit: "2mb" }));

// 2) Request-timing middleware: runs before every route, then logs latency once the response finishes
app.use((req, res, next) => {
  const t0 = performance.now();
  res.on("finish", () => {
    console.log(\`\${req.method} \${req.originalUrl} -> \${res.statusCode} (\${(performance.now() - t0).toFixed(1)}ms)\`);
  });
  // Hand control down to the next middleware or matched route handler
  next();
});

// 3) Reusable auth guard: short-circuits with 401 when the HttpOnly relay_session cookie is missing
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.cookie?.match(/relay_session=([^;]+)/)?.[1];
  if (!token) {
    res.status(401).json({ error: "Authentication required" });
    return; // Do NOT call next() — downstream handlers must not execute
  }
  // Attach verified session metadata onto res.locals for downstream route handlers
  res.locals.sessionToken = token;
  next();
}

// 4) Centralized Express 5 error boundary (4 arguments): catches rejected async handlers automatically
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error("[Relay Express Error]", err);
  res.status(500).json({ error: "Internal server error" });
});`,
            },
          },
        },
      ],
      quiz: [
        quiz("In the middleware onion model, what happens if an auth middleware returns `401` WITHOUT calling `next()`?", ["The route handler still executes in the background", "Execution short-circuits and the 401 response flows back through upstream middleware", "Node.js crashes with an unhandled rejection", "The database rolls back automatically"], 1, "Skipping `next()` blocks downstream handlers while letting upstream middleware (logging, CORS) finalize the 401 response."),
        quiz("How does an HTTP router differ from middleware in a backend server?", ["A router matches an incoming method + URL path to one specific handler, while middleware runs shared cross-cutting logic (auth, timing, CORS) around many routes", "Middleware replaces SQL databases", "Routers only handle `GET` requests", "Middleware runs only in the web browser"], 0, "Separating routing from shared middleware keeps cross-cutting concerns out of every individual route handler."),
        quiz("Why wrap your entire route pipeline in a single centralized error boundary?", ["So unexpected runtime exceptions log safely server-side and return a clean `500` JSON response without crashing the process or leaking internal stack traces", "To convert `404` responses into `200 OK`", "Because TypeScript forbids `try/catch` inside routes", "To disable request body size limits"], 0, "A top-level error boundary guarantees consistent JSON error shapes and prevents sensitive internal details from leaking to clients."),
      ],
    },
    {
      id: "l-3-2", slug: "rest-apis-dm-groups", moduleId: "mod-03", number: "3.2",
      title: "REST APIs for Accounts, Profiles, DMs & Groups",
      subtitle: "Learn REST fundamentals, then build Relay's message endpoint with the 4-step guard: authenticate, authorize against IDOR, validate with Zod 4, and persist.",
      durationMinutes: 15, difficulty: "Intermediate",
      relayFeatures: ["profiles", "direct-messages", "group-chats", "user-stats"], stackDimensions: ["backend"],
      walkthrough: {
        previousRecap: "In Lesson 3.1 we built Relay's router and middleware pipeline.",
        buildGoal: "Create `backend/src/server/routes/api{backendSuffix}` implementing `POST /api/conversations/:id/messages` with membership authorization and Zod 4 validation.",
        milestoneAfter: "Authenticated Relay users can post messages to any DM or 3+ group they belong to, while non-members receive HTTP `403`.",
        createdFiles: [file("backend/src/server/routes/api{backendSuffix}", "REST endpoints for conversations, validated messages, profiles, and stats.")],
      },
      sections: [
        prose("what-is-rest", "What Is REST? Resources, HTTP Methods & Status Codes", [
          "**REST (Representational State Transfer)** models your backend as **resources (nouns)** at predictable URLs—`/api/profile`, `/api/conversations`, `/api/conversations/:id/messages`—manipulated with standard **HTTP methods (verbs)**.",
          "REST APIs are **stateless** (every request carries its own `HttpOnly` session cookie) and signal outcomes with standard **status codes**: `2xx` success (`200 OK`, `201 Created`), `4xx` client error (`400`, `401`, `403`, `404`), and `5xx` server failure.",
        ], [
          "**`GET`** — Read a resource safely without modifying data.",
          "**`POST`** — Create a new resource (returns `201 Created`).",
          "**`PATCH` / `PUT`** — Update an existing resource (`PATCH` partial, `PUT` full).",
          "**`DELETE`** — Remove a resource (e.g., `DELETE /api/sessions/current`).",
        ]),
        table("Relay's Core REST Endpoints", ["HTTP Method & URL", "Resource Action", "Success Status", "Common Error Status"], [
          ["GET /api/conversations", "List caller's DMs & 3+ person groups", "200 OK", "401 Unauthorized"],
          ["POST /api/conversations/:id/messages", "Create a new message in a thread", "201 Created", "400 / 401 / 403"],
          ["PATCH /api/profile", "Upsert caller's display name, status, bio & accent color", "200 OK", "400 / 401"],
          ["POST /api/profile/avatar", "Upload a PNG/JPEG/WebP avatar (<= 2 MB) to R2 & update profile", "200 OK", "401 / 413 / 415"],
          ["DELETE /api/profile/avatar", "Remove active avatar from R2 and revert to initials fallback", "200 OK", "401 Unauthorized"],
          ["GET /api/stats", "Fetch user activity & reply-latency analytics", "200 OK", "401 Unauthorized"],
        ]),
        prose("authz-rule", "Authentication, Authorization & Preventing IDOR", [
          "**Authentication** checks *who* is calling (`401`); **Authorization** checks *whether they may access this resource* (`403`). Skipping membership checks enables **IDOR (Insecure Direct Object Reference)**—where any user reads or posts to another user's private DM by guessing its ID.",
          "Every mutating Relay endpoint runs four guards: (1) session check (`401`), (2) `conversation_members` check (`403`), (3) Zod 4 `safeParse` (`400`), and (4) parameterized insert (`201`).",
        ]),
        {
          type: "adaptiveCode", title: "Step 1: Implement POST /api/conversations/:id/messages", dimension: "backend",
          variants: {
            none: {
              label: "No Framework (Web Standard)", language: "typescript", filename: "backend/src/server/routes/api.ts",
              code: `import { z } from "zod";
import type { AppContext } from "../router";

// Zod 4 runtime schema: trims whitespace and rejects empty or oversized (>4,000 char) bodies
const SendMessageSchema = z.object({ body: z.string().trim().min(1).max(4000) });

export async function postMessage(ctx: AppContext): Promise<Response> {
  // Guard 1 — Authentication (AuthN): reject anonymous callers before touching the DB
  if (!ctx.userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const convId = ctx.params.id;

  // Guard 2 — Authorization (IDOR defense): confirm caller is actually a member of this DM/group
  const member = await ctx.env.DB
    .prepare("SELECT member_role FROM conversation_members WHERE conversation_id = ? AND user_id = ?")
    .bind(convId, ctx.userId)
    .first();
  if (!member) return Response.json({ error: "Forbidden" }, { status: 403 });

  // Guard 3 — Runtime validation: parse JSON with Zod 4 and return clean field errors via z.flattenError()
  const parsed = SendMessageSchema.safeParse(await ctx.request.json());
  if (!parsed.success) return Response.json({ error: z.flattenError(parsed.error) }, { status: 400 });

  // Guard 4 — Parameterized persistence: bind values safely and return 201 Created
  const id = crypto.randomUUID();
  const createdAt = Math.floor(Date.now() / 1000);
  await ctx.env.DB
    .prepare("INSERT INTO messages (id, conversation_id, sender_id, body, created_at) VALUES (?, ?, ?, ?, ?)")
    .bind(id, convId, ctx.userId, parsed.data.body, createdAt)
    .run();
  return Response.json({ id, conversationId: convId, body: parsed.data.body, createdAt }, { status: 201 });
}`,
            },
            express: {
              label: "Express 5", language: "typescript", filename: "backend/src/server/routes/api.express.ts",
              code: `import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../app.express";

// Zod 4 runtime schema shared with our validation layer
const SendMessageSchema = z.object({ body: z.string().trim().min(1).max(4000) });
export const messagesRouter = Router();

// Guard 1 — AuthN runs via requireAuth middleware before this handler executes
messagesRouter.post("/conversations/:id/messages", requireAuth, async (req, res) => {
  const userId = res.locals.userId as string;
  const convId = req.params.id;

  // Guard 2 — Authorization (IDOR defense): verify membership in conversation_members
  const member = db
    .prepare("SELECT 1 FROM conversation_members WHERE conversation_id = ? AND user_id = ?")
    .get(convId, userId);
  if (!member) {
    res.status(403).json({ error: "Not a member" });
    return;
  }

  // Guard 3 — Validate parsed JSON body with Zod 4; return 400 with flattened error map on failure
  const parsed = SendMessageSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: z.flattenError(parsed.error) });
    return;
  }

  // Guard 4 — Persist via parameterized SQL placeholders and respond with 201 Created
  const id = crypto.randomUUID();
  const createdAt = Math.floor(Date.now() / 1000);
  db.prepare("INSERT INTO messages (id, conversation_id, sender_id, body, created_at) VALUES (?, ?, ?, ?, ?)")
    .run(id, convId, userId, parsed.data.body, createdAt);
  res.status(201).json({ id, conversationId: convId, body: parsed.data.body, createdAt });
});`,
            },
          },
        },
      ],
      quiz: [
        quiz("Which HTTP status code should be returned when a logged-in user tries to read a DM they do not belong to?", ["200 OK", "301 Moved Permanently", "403 Forbidden (or 404 to hide existence)", "500 Internal Server Error"], 2, "401 means unauthenticated; 403 means authenticated but not authorized (or 404 to avoid leaking thread existence)."),
        quiz("Which REST HTTP method and success status code pair best represents creating a new message in `/api/conversations/:id/messages`?", ["`GET` returning `204 No Content`", "`POST` returning `201 Created`", "`DELETE` returning `302 Found`", "`PATCH` returning `401 Unauthorized`"], 1, "`POST` creates a new resource on the collection URL and responds with `201 Created`."),
        quiz("What is the safest execution order for Relay's 4-step guard inside a mutating endpoint like `POST /api/conversations/:id/messages`?", ["Database insert → Zod validation → AuthZ → AuthN", "AuthN (`401`) → AuthZ membership check (`403`) → Zod 4 validation (`400`) → Parameterized DB write (`201`)", "Zod validation → Database insert → AuthN → AuthZ", "AuthZ → Database insert → Zod validation"], 1, "Always verify who is calling and whether they belong to the room before accepting or persisting untrusted payloads."),
      ],
    },
    {
      id: "l-3-3", slug: "realtime-websockets-durable-objects", moduleId: "mod-03", number: "3.3",
      title: "Real-Time Messaging: WebSockets, SSE & Durable Objects",
      subtitle: "Compare Polling, SSE, and WebSockets—then build Relay's hibernatable Cloudflare Durable Object chat room for instant group fan-out.",
      durationMinutes: 13, difficulty: "Advanced",
      relayFeatures: ["direct-messages", "group-chats"], stackDimensions: [],
      walkthrough: {
        previousRecap: "In Lesson 3.2 we built the HTTP REST endpoint that persists new messages to SQLite.",
        buildGoal: "Create `backend/src/server/chat-room.ts`, a Cloudflare Durable Object that accepts WebSockets and broadcasts live messages and typing events.",
        milestoneAfter: "Relay supports real-time group fan-out without polling—next, Lesson 3.4 writes automated curl scripts to test our entire backend.",
        createdFiles: [file("backend/src/server/chat-room.ts", "Cloudflare Durable Object coordinating live WebSocket connections per conversation.")],
      },
      sections: [
        prose("realtime-options", "Polling vs. SSE vs. WebSockets & Durable Objects", [
          "Standard HTTP requests only respond when the client asks first. Real-time chat chooses among three push patterns:",
        ], [
          "**Short polling** — the client asks the server for new messages on a fixed timer (simple, but wastes requests and adds lag).",
          "**SSE (Server-Sent Events)** — a one-way HTTP stream where the server pushes updates down to the browser.",
          "**WebSockets (`101 Switching Protocols`)** — upgrades HTTP into a single persistent, two-way pipe ideal for instant chat and typing indicators.",
          "**Cloudflare Durable Objects** — assigns one strongly consistent coordinator per `conversation_id`. With the **Hibernation API** (`this.ctx.acceptWebSocket(server)`), Cloudflare sleeps idle isolates between frames so open sockets cost zero idle memory.",
        ]),
        codeBlock("Step 1: Build Relay's Hibernatable ChatRoom Durable Object", "backend/src/server/chat-room.ts", "typescript", chatRoomRaw.trim()),
      ],
      quiz: [
        quiz("Why do Cloudflare Durable Objects fit group chat rooms so well?", ["Each room gets a single strongly consistent coordinator anywhere on the edge for fan-out", "They bypass HTTPS encryption", "They store raw MP4 video inside CPU registers", "They eliminate the need for client-side JavaScript"], 0, "Mapping one Durable Object per `conversation_id` provides a single authoritative hub for all connected WebSockets in that thread."),
        quiz("How do WebSockets differ from Server-Sent Events (SSE) and short polling?", ["Short polling repeats requests on a timer, SSE is a one-way server-to-client stream, and WebSockets open a persistent two-way (full-duplex) connection", "WebSockets only allow the client to send messages", "SSE cannot run over HTTPS", "Short polling uses less bandwidth than WebSockets in busy chats"], 0, "WebSockets avoid repeated HTTP handshake overhead and support simultaneous bidirectional frames like chat and typing indicators."),
        quiz("What does Cloudflare's WebSocket Hibernation API (`this.ctx.acceptWebSocket(server)`) save during quiet periods in a chat room?", ["It deletes the room's SQLite message history", "It lets Cloudflare sleep the idle Durable Object isolate in memory while keeping client WebSocket connections open", "It closes all user sockets after 5 seconds", "It switches the client back to short polling"], 1, "Hibernation wakes the isolate only when an actual message or close frame arrives, eliminating idle memory charges for open connections."),
      ],
    },
    {
      id: "l-3-4", slug: "curl-api-testing-scripts", moduleId: "mod-03", number: "3.4",
      title: "Testing Your Backend with curl Scripts",
      subtitle: "Master essential curl flags, cookie jars, and HTTP status assertions—then write reusable Bash or PowerShell scripts that test Relay's auth, profile, group chat, and IDOR boundaries end-to-end.",
      durationMinutes: 14, difficulty: "Beginner",
      relayFeatures: ["accounts", "profiles", "direct-messages", "group-chats", "user-stats"], stackDimensions: ["backend", "shell"],
      walkthrough: {
        previousRecap: "In Lessons 3.1–3.3 we built Relay's router, validated REST endpoints, and Durable Object WebSocket room.",
        buildGoal: "Create `backend/scripts/test-auth-profile.{shellExt}` and `backend/scripts/test-messaging-idor.{shellExt}` so you can verify your running backend with one repeatable terminal command before writing any frontend code.",
        milestoneAfter: "You have a fast, repeatable curl smoke-test suite proving Relay's auth cookies, profile upserts, 3+ person groups, Zod 4 validation, and 403 IDOR guards all work—next, Module 4 dives deep into OAuth PKCE and Passkeys.",
        createdFiles: [
          file("backend/scripts/test-auth-profile.{shellExt}", "Executable curl smoke test verifying 401 blocks, cookie jars (-c/-b), /api/me, PATCH /api/profile, avatar upload/delete, and logout."),
          file("backend/scripts/test-messaging-idor.{shellExt}", "Executable curl script seeding 3 members + 1 outsider to test 3+ groups, 400 Zod validation, and 403 IDOR guards."),
        ],
        modifiedFiles: [file("backend/package.json", "Adds npm run test:curl and npm run test:curl:pwsh scripts to run backend verification.")],
      },
      sections: [
        prose("what-is-curl", "Why Test Your Newly Built Backend with curl Scripts?", [
          "**`curl`** is a command-line HTTP client preinstalled on macOS, Linux, and Windows. Before writing any frontend UI, testing your REST API directly with `curl` isolates backend bugs immediately—showing exact HTTP status codes, raw cookies, and JSON error bodies with zero browser caching noise.",
          "Saving those calls into version-controlled scripts gives you a repeatable test suite you can run locally or in CI. Here are the key concepts used in the scripts below:",
        ], [
          "**Smoke test** — a fast automated check that exercises critical routes end-to-end to catch obvious breakage before deeper testing.",
          "**HTTP headers & status codes** — key-value metadata sent with requests/responses (`Content-Type`, `Set-Cookie`) and 3-digit outcome codes (`200/201` success, `400` invalid input, `401` unauthenticated, `403` forbidden, `415` wrong file format).",
          "**Cookie jar** — a small temporary text file where `curl` saves incoming `Set-Cookie` headers (`-c`) and replays them (`-b`) on later calls to simulate a logged-in browser.",
          "**Multipart form-data (`-F`)** — the HTTP body format used to upload binary files (like PNG profile pictures) alongside form fields.",
          "**Magic-byte check** — inspecting the first raw bytes of an uploaded file on the server so a renamed text file (`fake.png`) is rejected with `415`.",
        ]),
        table("Essential curl Flags for Backend API Testing", ["Flag", "What It Does", "Relay Testing Use Case"], [
          ["`-sS`", "Silent progress bar, but still print network/TLS errors", "Keeps test script output crisp while surfacing real failures"],
          ["`-i`", "Include raw HTTP response headers above the body", "Inspect `Set-Cookie: relay_session=...; HttpOnly; SameSite=Lax`"],
          ["`-X <METHOD>`", "Choose HTTP verb (`POST`, `PATCH`, `DELETE`)", "Send `PATCH /api/profile` or `POST /api/conversations`"],
          ["`-H \"Key: Val\"`", "Attach a custom request header", "Set `-H \"Content-Type: application/json\"` on JSON endpoints"],
          ["`-d '<json>'` / `--data-binary \"@-\"`", "Send raw request body bytes (inline or piped from stdin)", "Transmit JSON payloads reliably without shell quote-stripping"],
          ["`-c <file>`", "Write incoming `Set-Cookie` headers to a cookie jar file", "Save `relay_session` right after `POST /api/auth/dev-register`"],
          ["`-b <file>`", "Read cookies from a cookie jar and send `Cookie:` header", "Authenticate subsequent calls to `/api/me`, `/api/profile`, and rooms"],
          ["`-o <null> -w \"%{http_code}\"`", "Discard body and print only the 3-digit HTTP status code", "Assert exact `401`, `400`, `403`, or `201` responses in shell scripts"],
          ["`--fail-with-body`", "Exit non-zero on HTTP 4xx/5xx while printing error JSON", "Fail fast when a setup request breaks and still see Zod errors"],
        ]),
        prose("cookie-jars-assertions", "Bash Scripting Essentials: Strict Mode, Cookie Jars & Cleanup", [
          "Because Relay stores sessions in **`HttpOnly` cookies** (not `localStorage`), `curl` uses **`-c \"$COOKIE_JAR\"`** (*cookie-jar*, save incoming cookies) and **`-b \"$COOKIE_JAR\"`** (*cookie*, send saved cookies back). To keep shell scripts safe and portable without requiring extra installs like `jq`, our Bash scripts rely on five core primitives:",
        ], [
          "**Shebang (`#!/usr/bin/env bash`)** — tells the OS to execute the file with Bash when invoked directly.",
          "**Strict mode (`set -euo pipefail`)** — aborts immediately on any failing command (`-e`), unset variable (`-u`), or failed pipe (`-o pipefail`).",
          "**`/dev/null`** — the Unix 'black hole' file; passing `-o /dev/null` discards response bodies when we only want the `-w \"%{http_code}\"` status code.",
          "**`mktemp` & `trap ... EXIT`** — creates safe temporary files (cookie jars & test PNGs) and guarantees they are deleted even if an assertion fails mid-script.",
          "**Portable JSON parsing (`node -e`)** — pipes JSON into Node (already installed for Relay) to extract IDs like `conversation.id` (if you have `jq`, `jq -r '.conversation.id'` is a drop-in equivalent).",
        ], { shell: ["bash"] }),
        prose("cookie-jars-powershell", "PowerShell Essentials: `curl.exe`, Pipelines & `try / finally` Cleanup", [
          "Because Relay stores sessions in **`HttpOnly` cookies**, `curl.exe` uses `-c $CookieJar` (save) and `-b $CookieJar` (replay). Five PowerShell concepts make `.ps1` API scripts rock-solid on both Windows PowerShell 5.1 and cross-platform PowerShell 7 (`pwsh`):",
        ], [
          "**`curl.exe` vs. bare `curl` alias** — in Windows PowerShell 5.1, bare `curl` is an alias for `Invoke-WebRequest` (which rejects standard curl flags); calling `curl.exe` explicitly invokes the real libcurl binary everywhere.",
          "**`$ErrorActionPreference = \"Stop\"`** — turns cmdlet errors into terminating exceptions so scripts fail fast instead of continuing past broken steps.",
          "**Pipeline & stdin (`|` + `--data-binary \"@-\"`)** — piping `@{ ... } | ConvertTo-Json -Compress` into `curl.exe`'s standard input avoids Windows command-line quote-escaping bugs completely.",
          "**`NUL` / `/dev/null` & `ConvertFrom-Json`** — `$NullDevice` discards response bodies when checking status codes (`-w \"%{http_code}\"`), while `ConvertFrom-Json` parses JSON natively with zero external tools.",
          "**`New-TemporaryFile` & `try / finally`** — allocates temporary cookie jars and PNG fixtures and guarantees `Remove-Item -Force` cleans them up even when an assertion throws.",
        ], { shell: ["powershell"] }),
        callout("tip", "Prefer native PowerShell HTTP cmdlets over curl.exe?", "PowerShell also ships with `Invoke-RestMethod`, which tracks `HttpOnly` cookies in memory via `-SessionVariable` / `-WebSession` and auto-parses JSON with zero temporary files:", {
          collapsible: true,
          when: { shell: ["powershell"] },
          codeExample: {
            language: "powershell",
            filename: "native-irm-example.ps1",
            code: `# 1) Register and capture HttpOnly cookies directly in an in-memory WebRequestSession
$body = @{ email = "irm@relay.dev"; handle = "irm_user"; displayName = "IRM User" } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "http://localhost:8787/api/auth/dev-register" \`
  -ContentType "application/json" -Body $body -SessionVariable relaySession | Out-Null

# 2) Replay the session automatically and read parsed JSON properties directly
$me = Invoke-RestMethod -Uri "http://localhost:8787/api/me" -WebSession $relaySession
Write-Host "Authenticated via Invoke-RestMethod as @$($me.user.handle)"`,
          },
        }),
        {
          type: "adaptiveCode",
          title: "Step 1: Write the Auth, Cookie Jar, Profile & Avatar Smoke Test",
          description: "Tests anonymous 401 protection, session cookie storage (-c), authenticated reads (-b), profile upsert, magic-byte avatar upload/delete, and logout revocation.",
          dimension: "shell",
          variants: {
            bash: { label: "Bash (macOS/Linux)", language: "bash", filename: "backend/scripts/test-auth-profile.sh", code: testAuthScriptRaw.trim() },
            powershell: { label: "PowerShell (Windows/7+)", language: "powershell", filename: "backend/scripts/test-auth-profile.ps1", code: testAuthPs1Raw.trim() },
          },
        },
        {
          type: "adaptiveCode",
          title: "Step 2: Write the 3+ Group, Zod Validation & 403 IDOR Script",
          description: "Creates 4 isolated cookie jars (3 group members + 1 outsider) to prove membership authorization blocks IDOR reads and writes.",
          dimension: "shell",
          variants: {
            bash: { label: "Bash (macOS/Linux)", language: "bash", filename: "backend/scripts/test-messaging-idor.sh", code: testMessagingScriptRaw.trim() },
            powershell: { label: "PowerShell (Windows/7+)", language: "powershell", filename: "backend/scripts/test-messaging-idor.ps1", code: testMessagingPs1Raw.trim() },
          },
        },
        steps("Run Your curl Verification Scripts Against Local Wrangler", [
          { title: "Terminal 1: Start Relay Backend on :8787", detail: "Apply local D1 migrations and boot Wrangler Miniflare.", command: "cd relay/backend && npm run db:migrate:local && npm run dev" },
          { title: "Terminal 2: Make Scripts Executable & Run Both Tests", detail: "Run the combined `test:curl` script (defaults `BASE_URL` to `http://localhost:8787`).", command: "cd relay/backend && chmod +x scripts/*.sh && npm run test:curl" },
          { title: "Inspect Raw Headers Manually (Optional)", detail: "Pass `-i` to observe the exact `Set-Cookie` flags returned on sign-in.", command: "curl -i -X POST http://localhost:8787/api/auth/dev-register -H \"Content-Type: application/json\" -d '{\"email\":\"peek@relay.dev\",\"handle\":\"peek\",\"displayName\":\"Peek\"}'" },
        ], { backend: ["none"], shell: ["bash"] }),
        steps("Run Your PowerShell Verification Scripts Against Local Wrangler", [
          { title: "Terminal 1: Start Relay Backend on :8787", detail: "Apply local D1 migrations and boot Wrangler Miniflare.", command: "Set-Location relay/backend; npm run db:migrate:local; npm run dev" },
          { title: "Terminal 2: Run Both PowerShell Test Scripts", detail: "Execute both `.ps1` scripts directly (or run `npm run test:curl:pwsh` if PowerShell 7 `pwsh` is installed).", command: "Set-Location relay/backend; .\\scripts\\test-auth-profile.ps1; .\\scripts\\test-messaging-idor.ps1" },
          { title: "Inspect Raw Headers Manually (Optional)", detail: "Pipe JSON into `curl.exe -i` to observe the exact `Set-Cookie` flags returned on sign-in.", command: "'{\"email\":\"peek@relay.dev\",\"handle\":\"peek\",\"displayName\":\"Peek\"}' | curl.exe -i -X POST http://localhost:8787/api/auth/dev-register -H \"Content-Type: application/json\" --data-binary \"@-\"" },
        ], { backend: ["none"], shell: ["powershell"] }),
        steps("Run Your curl Verification Scripts Against Local Express 5", [
          { title: "Terminal 1: Start Your Local Express 5 Server on :3000", detail: "Boot your Node.js Express server listening on `http://localhost:3000`.", command: "cd relay/backend && node src/server/app.express.ts" },
          { title: "Terminal 2: Point BASE_URL at :3000 & Run Both Scripts", detail: "Override `BASE_URL` so both curl scripts target your Express server.", command: "cd relay/backend && chmod +x scripts/*.sh && BASE_URL=http://localhost:3000 npm run test:curl" },
          { title: "Inspect Raw Headers Manually (Optional)", detail: "Pass `-i` to inspect `Set-Cookie` and status headers directly.", command: "curl -i -X POST http://localhost:3000/api/auth/dev-register -H \"Content-Type: application/json\" -d '{\"email\":\"peek@relay.dev\",\"handle\":\"peek\",\"displayName\":\"Peek\"}'" },
        ], { backend: ["express"], shell: ["bash"] }),
        steps("Run Your PowerShell Verification Scripts Against Local Express 5", [
          { title: "Terminal 1: Start Your Local Express 5 Server on :3000", detail: "Boot your Node.js Express server listening on `http://localhost:3000`.", command: "Set-Location relay/backend; node src/server/app.express.ts" },
          { title: "Terminal 2: Pass -BaseUrl http://localhost:3000 to Both Scripts", detail: "Target your local Express server using the `-BaseUrl` script parameter.", command: "Set-Location relay/backend; .\\scripts\\test-auth-profile.ps1 -BaseUrl http://localhost:3000; .\\scripts\\test-messaging-idor.ps1 -BaseUrl http://localhost:3000" },
          { title: "Inspect Raw Headers Manually (Optional)", detail: "Pipe JSON into `curl.exe -i` to inspect `Set-Cookie` and status headers directly.", command: "'{\"email\":\"peek@relay.dev\",\"handle\":\"peek\",\"displayName\":\"Peek\"}' | curl.exe -i -X POST http://localhost:3000/api/auth/dev-register -H \"Content-Type: application/json\" --data-binary \"@-\"" },
        ], { backend: ["express"], shell: ["powershell"] }),
      ],
      quiz: [
        quiz("Which pair of `curl` flags saves Relay's `HttpOnly` session cookie from a login response and replays it on subsequent API calls?", [
          "`-H` to save and `-X` to replay",
          "`-c <jar>` to save incoming cookies and `-b <jar>` to send them back",
          "`-i` to save and `-d` to replay",
          "`-w` to save and `-o` to replay",
        ], 1, "`-c` (--cookie-jar) writes `Set-Cookie` headers to a file, and `-b` (--cookie) reads that file to send `Cookie:` headers on later requests."),
        quiz("Why does `test-messaging-idor` register a 4th authenticated user (`eve`) who is NOT in the group?", [
          "Because Relay groups require 4 people minimum",
          "To prove that a valid logged-in session still receives `403 Forbidden` when trying to read or post to a private group it does not belong to",
          "Because `curl` can only open one cookie jar per script",
          "To trigger SQLite WAL checkpoints",
        ], 1, "Testing with an authenticated non-member proves your authorization (IDOR) guard enforces `conversation_members` membership—not just login status."),
        quiz("In Bash verification scripts, what do `set -euo pipefail` and `trap 'rm -f ...' EXIT` guarantee?", [
          "They automatically open a browser window after each request",
          "The script aborts immediately on any failed command/unset variable and always deletes temporary cookie jars and test PNGs on exit",
          "They disable HTTP status code checks",
          "They install `jq` globally before running `curl`",
        ], 1, "Pairing strict mode with an `EXIT` trap prevents silent false-passes and keeps temporary auth cookies from lingering on disk.", { shell: ["bash"] }),
        quiz("Why do PowerShell scripts on Windows call `curl.exe` instead of bare `curl`?", [
          "Windows does not include a `curl` binary",
          "In Windows PowerShell 5.1, bare `curl` is a built-in alias for `Invoke-WebRequest`, which rejects standard curl flags like `-sS`, `-c`, and `-w`",
          "Bare `curl` disables TLS encryption",
          "`curl.exe` automatically installs Node.js",
        ], 1, "Calling `curl.exe` explicitly invokes the real libcurl binary across Windows PowerShell 5.1 and PowerShell 7+, avoiding the legacy `Invoke-WebRequest` alias.", { shell: ["powershell"] }),
      ],
    },
  ],
};
