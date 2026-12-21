import type { CurriculumModule } from "../types";
import routerRaw from "../../../relay/backend/src/server/router.ts?raw";
import chatRoomRaw from "../../../relay/backend/src/server/chat-room.ts?raw";
import { codeBlock, file, prose, quiz, table } from "./dsl";

export const module03: CurriculumModule = {
  id: "mod-03", number: 3, title: "Backend Architecture: Zero-Framework vs Express", shortTitle: "Backend API",
  description: "Expose Relay's database over HTTP with a composable router and middleware pipeline, role-checked REST endpoints for DMs/groups, and real-time Durable Object WebSocket rooms.",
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
        prose("middleware-pattern", "The Middleware Onion Model", [
          "Cross-cutting concerns—CORS, request timing, session auth, and error catching—wrap your route handlers like an **onion**: code *before* `await next()` runs on the way in, and code *after* `await next()` finalizes the outgoing `Response`.",
          "Because `URLPattern` handles `:id` parameter extraction natively, our `Router` composes middleware layers in order and wraps the entire chain in one top-level `try/catch` error boundary.",
        ], undefined, { backend: ["none"] }),
        prose("middleware-pattern-express", "The Middleware Onion Model in Express 5", [
          "Cross-cutting concerns—JSON body limits, request timing, session auth, and error handling—wrap your route handlers like an **onion**: `app.use(...)` layers run top-to-bottom until a middleware either calls `next()` or short-circuits by sending a response.",
          "In **Express 5**, any rejected promise inside an `async` route handler forwards automatically to your 4-argument `(err, req, res, next)` error middleware.",
        ], undefined, { backend: ["express"] }),
        {
          type: "adaptiveCode", title: "Step 1: Build Relay's Router & Middleware Runner", dimension: "backend",
          variants: {
            none: { label: "No Framework (Web Standard)", language: "typescript", filename: "backend/src/server/router.ts", code: routerRaw.trim() },
            express: {
              label: "Express 5", language: "typescript", filename: "backend/src/server/app.express.ts",
              code: `import express, { type Request, type Response, type NextFunction } from "express";

export const app = express();
app.use(express.json({ limit: "2mb" })); // Cap incoming JSON payload size
app.use((req, res, next) => {
  const t0 = performance.now();
  res.on("finish", () => console.log(\`\${req.method} \${req.originalUrl} -> \${res.statusCode} (\${(performance.now() - t0).toFixed(1)}ms)\`));
  next();
});

// Auth guard: short-circuits with 401 when relay_session cookie is missing
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.cookie?.match(/relay_session=([^;]+)/)?.[1];
  if (!token) { res.status(401).json({ error: "Authentication required" }); return; }
  res.locals.sessionToken = token;
  next();
}
// Express 5 4-arg error middleware catches rejected async handlers automatically
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => { console.error(err); res.status(500).json({ error: "Internal server error" }); });`,
            },
          },
        },
      ],
      quiz: [quiz("In the middleware onion model, what happens if an auth middleware returns `401` WITHOUT calling `next()`?", ["The route handler still executes in the background", "Execution short-circuits and the 401 response flows back through upstream middleware", "Node.js crashes with an unhandled rejection", "The database rolls back automatically"], 1, "Skipping `next()` blocks downstream handlers while letting upstream middleware (logging, CORS) finalize the 401 response.")],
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
          ["PATCH /api/profile", "Upsert caller's display name, status & bio", "200 OK", "400 / 401"],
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
const SendMessageSchema = z.object({ body: z.string().trim().min(1).max(4000) });

export async function postMessage(ctx: AppContext): Promise<Response> {
  if (!ctx.userId) return Response.json({ error: "Unauthorized" }, { status: 401 }); // 1) AuthN
  const convId = ctx.params.id;
  // 2) AuthZ (IDOR guard): verify caller belongs to this DM/group
  const member = await ctx.env.DB.prepare("SELECT member_role FROM conversation_members WHERE conversation_id = ? AND user_id = ?").bind(convId, ctx.userId).first();
  if (!member) return Response.json({ error: "Forbidden" }, { status: 403 });
  // 3) Zod 4 validation using top-level z.flattenError()
  const parsed = SendMessageSchema.safeParse(await ctx.request.json());
  if (!parsed.success) return Response.json({ error: z.flattenError(parsed.error) }, { status: 400 });
  // 4) Persist & return 201 Created
  const id = crypto.randomUUID(), createdAt = Math.floor(Date.now() / 1000);
  await ctx.env.DB.prepare("INSERT INTO messages (id, conversation_id, sender_id, body, created_at) VALUES (?, ?, ?, ?, ?)").bind(id, convId, ctx.userId, parsed.data.body, createdAt).run();
  return Response.json({ id, conversationId: convId, body: parsed.data.body, createdAt }, { status: 201 });
}`,
            },
            express: {
              label: "Express 5", language: "typescript", filename: "backend/src/server/routes/api.express.ts",
              code: `import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../app.express";
const SendMessageSchema = z.object({ body: z.string().trim().min(1).max(4000) });
export const messagesRouter = Router();

messagesRouter.post("/conversations/:id/messages", requireAuth, async (req, res) => {
  const userId = res.locals.userId as string, convId = req.params.id;
  // IDOR guard: verify caller belongs to this conversation
  if (!db.prepare("SELECT 1 FROM conversation_members WHERE conversation_id = ? AND user_id = ?").get(convId, userId)) {
    res.status(403).json({ error: "Not a member" }); return;
  }
  const parsed = SendMessageSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: z.flattenError(parsed.error) }); return; }
  const id = crypto.randomUUID(), createdAt = Math.floor(Date.now() / 1000);
  db.prepare("INSERT INTO messages (id, conversation_id, sender_id, body, created_at) VALUES (?, ?, ?, ?, ?)").run(id, convId, userId, parsed.data.body, createdAt);
  res.status(201).json({ id, conversationId: convId, body: parsed.data.body, createdAt });
});`,
            },
          },
        },
      ],
      quiz: [quiz("Which HTTP status code should be returned when a logged-in user tries to read a DM they do not belong to?", ["200 OK", "301 Moved Permanently", "403 Forbidden (or 404 to hide existence)", "500 Internal Server Error"], 2, "401 means unauthenticated; 403 means authenticated but not authorized (or 404 to avoid leaking thread existence).")],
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
        milestoneAfter: "Relay supports real-time group fan-out without polling—next, Module 4 secures accounts with OAuth PKCE and Passkeys.",
        createdFiles: [file("backend/src/server/chat-room.ts", "Cloudflare Durable Object coordinating live WebSocket connections per conversation.")],
      },
      sections: [
        prose("realtime-options", "Polling vs. SSE vs. WebSockets & Durable Objects", [
          "**Short polling** wastes requests and adds lag; **SSE** gives one-way server push; **WebSockets** (`101 Switching Protocols`) open a full-duplex pipe ideal for chat messages and typing indicators.",
          "A **Cloudflare Durable Object** assigns one strongly consistent coordinator per `conversation_id`. Using the **Hibernation API** (`this.ctx.acceptWebSocket(server)`), Cloudflare sleeps idle isolates between frames so open sockets cost zero idle memory.",
        ]),
        codeBlock("Step 1: Build Relay's Hibernatable ChatRoom Durable Object", "backend/src/server/chat-room.ts", "typescript", chatRoomRaw.trim()),
      ],
      quiz: [quiz("Why do Cloudflare Durable Objects fit group chat rooms so well?", ["Each room gets a single strongly consistent coordinator anywhere on the edge for fan-out", "They bypass HTTPS encryption", "They store raw MP4 video inside CPU registers", "They eliminate the need for client-side JavaScript"], 0, "Mapping one Durable Object per `conversation_id` provides a single authoritative hub for all connected WebSockets in that thread.")],
    },
  ],
};
