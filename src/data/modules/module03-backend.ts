import type { CurriculumModule } from "../types";

export const module03: CurriculumModule = {
  id: "mod-03",
  number: 3,
  title: "Backend Architecture: Zero-Framework vs Express",
  shortTitle: "Backend API",
  description:
    "Expose Relay's database over HTTP with a composable router and middleware pipeline, role-checked REST endpoints for DMs/groups, and real-time Durable Object WebSocket rooms.",
  accent: "emerald",
  icon: "Server",
  lessons: [
    {
      id: "l-3-1",
      slug: "routing-middleware-pipelines",
      moduleId: "mod-03",
      number: "3.1",
      title: "Routing & Composable Middleware Pipelines",
      subtitle:
        "Build Relay's HTTP router with Web Standard URLPattern and the middleware onion model—or compare it against Express 5.",
      durationMinutes: 15,
      difficulty: "Intermediate",
      relayFeatures: ["accounts", "profiles", "direct-messages", "group-chats"],
      stackDimensions: ["backend"],
      embeddedLab: "middleware-pipeline",
      walkthrough: {
        previousRecap:
          "In Module 2 we built Relay's entire relational schema, write transactions, pagination, analytics, and full-text search layer.",
        buildGoal:
          "Build the core HTTP router and middleware runner (`backend/src/server/{routerFile}`) that matches URL paths, extracts `:id` parameters, runs auth/CORS/timing layers, and catches unexpected errors.",
        milestoneAfter:
          "Relay can accept HTTP requests, match parameterized routes, run shared middleware in order, and return clean JSON errors.",
        createdFiles: [
          { path: "backend/src/server/{routerFile}", note: "Core HTTP router, middleware pipeline, and centralized error boundary." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "middleware-pattern",
          heading: "URLPattern Routing & The Middleware Onion Model",
          paragraphs: [
            "Every incoming request passes through cross-cutting layers—CORS headers, request timing, session cookie verification, rate limiting, and error catching—before reaching the route handler that touches SQLite. This pattern is called the **middleware onion**: each middleware receives a `next()` function; code *before* `await next()` runs on the way in, and code *after* `await next()` inspects or modifies the outgoing `Response` on the way back out.",
            "On the **No Framework** path, we use the browser/Workers-native **`URLPattern`** API (`new URLPattern({ pathname: '/api/conversations/:id/messages' })`) to match routes and extract named path parameters (`:id`) in under 45 lines of zero-dependency TypeScript. On the **Express 5** path, `express()` manages the router and middleware stack—and Express 5 automatically forwards rejected `async` promises straight to your error handler.",
          ],
        },
        {
          type: "adaptiveCode",
          title: "Step 1: Build Relay's Router & Middleware Runner",
          dimension: "backend",
          variants: {
            none: {
              label: "No Framework (Web Standard)",
              language: "typescript",
              filename: "backend/src/server/router.ts",
              code: `// Shared context object passed down through every middleware and into the route handler
export interface AppContext {
  request: Request;
  env: Env;                      // Cloudflare Workers bindings (DB, MEDIA, secrets)
  params: Record<string, string>; // Extracted URL parameters like { id: "c_edge" }
  userId?: string;               // Populated by auth middleware once session is verified
}

export type Handler = (ctx: AppContext) => Promise<Response> | Response;
// Calling \`next()\` invokes the next middleware in the chain (or the final route handler)
export type Middleware = (ctx: AppContext, next: () => Promise<Response>) => Promise<Response>;

interface Route {
  method: string;
  pattern: URLPattern; // Built-in Web Standard URL matcher supporting :param segments
  handler: Handler;
}

export class EdgeRouter {
  private routes: Route[] = [];
  private middlewares: Middleware[] = [];

  // Register a global middleware (runs for every request in registration order)
  use(mw: Middleware) {
    this.middlewares.push(mw);
  }

  // Register an HTTP route such as router.on("POST", "/api/conversations/:id/messages", postMessage)
  on(method: string, pathname: string, handler: Handler) {
    this.routes.push({ method, pattern: new URLPattern({ pathname }), handler });
  }

  async handle(request: Request, env: Env): Promise<Response> {
    // 1) Find the first route whose HTTP method and URLPattern match this request
    const match = this.routes.find(
      (r) => r.method === request.method && r.pattern.test(request.url)
    );
    // 2) Extract named :params (e.g. ":id" -> params.id)
    const params = match?.pattern.exec(request.url)?.pathname.groups ?? {};
    const ctx: AppContext = { request, env, params: params as Record<string, string> };

    // 3) Recursive onion dispatcher: runs middleware[0] -> [1] -> ... -> route handler
    const dispatch = async (idx: number): Promise<Response> => {
      if (idx < this.middlewares.length) {
        return this.middlewares[idx](ctx, () => dispatch(idx + 1));
      }
      if (!match) {
        return Response.json({ error: "Route not found" }, { status: 404 });
      }
      return match.handler(ctx);
    };

    // 4) Top-level error boundary ensures unhandled exceptions return clean JSON 500s
    try {
      return await dispatch(0);
    } catch (err) {
      console.error("Unhandled error:", err);
      return Response.json({ error: "Internal server error" }, { status: 500 });
    }
  }
}`,
            },
            express: {
              label: "Express 5",
              language: "typescript",
              filename: "backend/src/server/app.express.ts",
              code: `import express, { type Request, type Response, type NextFunction } from "express";

export const app = express();
// Built-in JSON body parser with a 2 MB safety cap to block oversized JSON payloads
app.use(express.json({ limit: "2mb" }));

// Middleware #1: log HTTP method, path, status, and latency once the response finishes
app.use((req: Request, res: Response, next: NextFunction) => {
  const start = performance.now();
  res.on("finish", () => {
    const ms = (performance.now() - start).toFixed(1);
    console.log(\`\${req.method} \${req.originalUrl} -> \${res.statusCode} (\${ms}ms)\`);
  });
  next(); // Hand control to the next middleware
});

// Reusable route-level auth guard: short-circuits with 401 if no session cookie is present
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.cookie?.match(/relay_session=([^;]+)/)?.[1];
  if (!token) {
    // Returning without calling next() stops the route handler from executing
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  // Attach verified data to res.locals for downstream route handlers
  res.locals.sessionToken = token;
  next();
}

// Express 5 error middleware (4 arguments): catches both sync throws AND rejected async handlers
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});`,
            },
          },
        },
      ],
      quiz: [
        {
          question: "In the middleware onion model, what happens if an auth middleware returns a `401` Response WITHOUT calling `next()`?",
          options: [
            "The route handler still executes in the background",
            "Execution short-circuits and the 401 response flows back through upstream middleware",
            "Node.js crashes with an unhandled rejection",
            "The database rolls back automatically",
          ],
          correctIndex: 1,
          explanation:
            "Skipping `next()` prevents downstream handlers from running while letting earlier middleware (like logging or CORS headers) finalize the 401 response.",
        },
      ],
    },
    {
      id: "l-3-2",
      slug: "rest-apis-dm-groups",
      moduleId: "mod-03",
      number: "3.2",
      title: "REST APIs for Accounts, Profiles, DMs & Groups",
      subtitle:
        "Learn the fundamentals of REST APIs, then implement Relay's message endpoint with the 4-step guard pattern: authenticate, authorize against IDOR, validate with Zod 4, and persist.",
      durationMinutes: 17,
      difficulty: "Intermediate",
      relayFeatures: ["profiles", "direct-messages", "group-chats", "user-stats"],
      stackDimensions: ["backend"],
      walkthrough: {
        previousRecap:
          "In Lesson 3.1 we built Relay's router and middleware pipeline.",
        buildGoal:
          "Create `backend/src/server/routes/api{backendSuffix}` implementing Relay's REST endpoints—including `POST /api/conversations/:id/messages`—with strict group-membership authorization and Zod 4 validation.",
        milestoneAfter:
          "Authenticated Relay users can post messages to any DM or 3+ person group they belong to, while non-members are blocked with HTTP `403`.",
        createdFiles: [
          { path: "backend/src/server/routes/api{backendSuffix}", note: "REST endpoints for conversations, validated messages, profiles, and stats." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "what-is-rest",
          heading: "What Is REST? Resources, HTTP Methods & Status Codes",
          paragraphs: [
            "**REST (Representational State Transfer)** is the standard architectural style for designing HTTP APIs. Instead of inventing arbitrary RPC URLs like `/doSendMsg` or `/getUser2`, REST models your application as **resources (nouns)** at predictable URLs—like `/api/profile`, `/api/conversations`, and `/api/conversations/:id/messages`—and uses standard **HTTP methods (verbs)** to express what action to take:",
            "REST APIs are also **stateless**: every HTTP request carries everything the server needs to verify the caller (such as Relay's `HttpOnly` session cookie), rather than relying on fragile in-memory server state across requests. Finally, REST communicates outcomes using standard **HTTP status codes**—`2xx` for success (`200 OK`, `201 Created`), `4xx` when the client sent an invalid or unauthorized request (`400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`), and `5xx` for unexpected server failures.",
          ],
          bullets: [
            "**`GET`** — Read a resource safely without modifying data (e.g., `GET /api/conversations/:id/messages`).",
            "**`POST`** — Create a new resource (e.g., `POST /api/conversations/:id/messages` returns `201 Created`).",
            "**`PATCH` / `PUT`** — Update an existing resource (`PATCH` for partial fields like bio/status; `PUT` for full replacement).",
            "**`DELETE`** — Remove a resource (e.g., `DELETE /api/sessions/current` to sign out).",
          ],
        },
        {
          type: "comparisonTable",
          title: "Relay's Core REST Endpoints",
          headers: ["HTTP Method & URL", "Resource Action", "Success Status", "Common Error Status"],
          rows: [
            ["GET /api/conversations", "List caller's DMs & 3+ person groups", "200 OK", "401 Unauthorized"],
            ["POST /api/conversations/:id/messages", "Create a new message in a thread", "201 Created", "400 / 401 / 403"],
            ["PATCH /api/profile", "Upsert caller's display name, status & bio", "200 OK", "400 / 401"],
            ["GET /api/stats", "Fetch user activity & reply-latency analytics", "200 OK", "401 Unauthorized"],
          ],
        },
        {
          type: "prose",
          id: "authz-rule",
          heading: "Authentication, Authorization & Preventing IDOR",
          paragraphs: [
            "**Authentication** answers *\"Who is calling?\"* (`401 Unauthorized` if missing). **Authorization** answers *\"Is this specific user allowed to access this resource?\"* (`403 Forbidden` if not). Skipping authorization lets any logged-in user swap `/conversations/c_edge/messages` for someone else's private DM ID—a critical bug known as **IDOR (Insecure Direct Object Reference)**.",
            "Every state-changing REST endpoint in Relay follows the same four-step checklist: (1) verify `userId` from session (`401`), (2) confirm membership in `conversation_members` (`403`), (3) validate the JSON body with Zod 4 (`400`), and (4) insert into SQLite and return `201 Created`.",
          ],
        },
        {
          type: "adaptiveCode",
          title: "Step 1: Implement POST /api/conversations/:id/messages",
          dimension: "backend",
          variants: {
            none: {
              label: "No Framework (Web Standard)",
              language: "typescript",
              filename: "backend/src/server/routes/api.ts",
              code: `import { z } from "zod";
import type { AppContext } from "../router";

// Runtime validation schema: reject empty strings or huge spam blobs
const SendMessageSchema = z.object({
  body: z.string().trim().min(1).max(4000),
});

export async function postMessage(ctx: AppContext): Promise<Response> {
  // Step 1 — Authentication: ensure auth middleware identified the caller
  if (!ctx.userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const convId = ctx.params.id;

  // Step 2 — Authorization (IDOR guard): verify caller is a member of this DM or group
  const membership = await ctx.env.DB.prepare(
    "SELECT member_role FROM conversation_members WHERE conversation_id = ? AND user_id = ?"
  )
    .bind(convId, ctx.userId)
    .first();

  if (!membership) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  // Step 3 — Validation: safeParse returns { success: false } instead of throwing;
  // Zod 4 replaces instance .flatten() with top-level z.flattenError()
  const parsed = SendMessageSchema.safeParse(await ctx.request.json());
  if (!parsed.success) {
    return Response.json({ error: z.flattenError(parsed.error) }, { status: 400 });
  }

  // Step 4 — Persistence: insert parameterized row and return 201 Created
  const id = crypto.randomUUID();
  const createdAt = Math.floor(Date.now() / 1000);
  await ctx.env.DB.prepare(
    "INSERT INTO messages (id, conversation_id, sender_id, body, created_at) VALUES (?, ?, ?, ?, ?)"
  )
    .bind(id, convId, ctx.userId, parsed.data.body, createdAt)
    .run();

  return Response.json(
    { id, conversationId: convId, body: parsed.data.body, createdAt },
    { status: 201 }
  );
}`,
            },
            express: {
              label: "Express 5",
              language: "typescript",
              filename: "backend/src/server/routes/api.express.ts",
              code: `import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../app.express";

const SendMessageSchema = z.object({
  body: z.string().trim().min(1).max(4000),
});

// Modular Express sub-router mounted under /api in app.express.ts
export const messagesRouter = Router();

// requireAuth runs first; if it passes, our async handler executes
messagesRouter.post("/conversations/:id/messages", requireAuth, async (req, res) => {
  const userId = res.locals.userId as string;
  const convId = req.params.id;

  // Authorization (IDOR guard): verify caller belongs to this conversation
  const member = db
    .prepare("SELECT member_role FROM conversation_members WHERE conversation_id = ? AND user_id = ?")
    .get(convId, userId);

  if (!member) {
    res.status(403).json({ error: "You are not a member of this conversation" });
    return;
  }

  // Validate request body parsed by express.json() using Zod 4's z.flattenError()
  const parsed = SendMessageSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: z.flattenError(parsed.error) });
    return;
  }

  // Persist the message and respond with 201 Created
  const id = crypto.randomUUID();
  const createdAt = Math.floor(Date.now() / 1000);
  db.prepare(
    "INSERT INTO messages (id, conversation_id, sender_id, body, created_at) VALUES (?, ?, ?, ?, ?)"
  ).run(id, convId, userId, parsed.data.body, createdAt);

  res.status(201).json({ id, conversationId: convId, body: parsed.data.body, createdAt });
});`,
            },
          },
        },
      ],
      quiz: [
        {
          question: "Which HTTP status code should be returned when a logged-in user tries to read a DM they do not belong to?",
          options: ["200 OK", "301 Moved Permanently", "403 Forbidden (or 404 to hide existence)", "500 Internal Server Error"],
          correctIndex: 2,
          explanation:
            "401 means unauthenticated (who are you?); 403 means authenticated but not authorized (you may not access this resource). Some apps return 404 to avoid leaking thread existence.",
        },
      ],
    },
    {
      id: "l-3-3",
      slug: "realtime-websockets-durable-objects",
      moduleId: "mod-03",
      number: "3.3",
      title: "Real-Time Messaging: WebSockets, SSE & Durable Objects",
      subtitle:
        "Compare Polling, SSE, and WebSockets—then build Relay's hibernatable Cloudflare Durable Object chat room for instant group fan-out.",
      durationMinutes: 15,
      difficulty: "Advanced",
      relayFeatures: ["direct-messages", "group-chats"],
      stackDimensions: [],
      walkthrough: {
        previousRecap:
          "In Lesson 3.2 we built the HTTP REST endpoint that persists new messages to SQLite.",
        buildGoal:
          "Create `backend/src/server/chat-room.ts`, a Cloudflare Durable Object that upgrades browsers to persistent WebSockets and broadcasts live messages and typing indicators to every group member.",
        milestoneAfter:
          "Relay supports real-time group fan-out and typing indicators without polling—next, Module 4 secures user accounts with OAuth PKCE and Passkeys.",
        createdFiles: [
          { path: "backend/src/server/chat-room.ts", note: "Cloudflare Durable Object coordinating live WebSocket connections per conversation." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "realtime-options",
          heading: "Polling vs. SSE vs. WebSockets & Durable Objects",
          paragraphs: [
            "**Short polling** (`setInterval(fetch, 3000)`) wastes requests when a chat is quiet and adds 3 seconds of lag. **Server-Sent Events (SSE)** open a single HTTP stream for one-way server-to-browser pushes (great for notifications), while **WebSockets** upgrade an HTTP request (`101 Switching Protocols`) into a full-duplex pipe where both client and server send frames anytime—ideal for chat messages and ephemeral typing indicators.",
            "Normally, stateless serverless functions cannot hold open WebSockets across multiple users because two members might hit two different servers. A **Cloudflare Durable Object** solves this by assigning one strongly consistent, globally addressable instance per `conversation_id`. Using the **Hibernation API** (`this.ctx.acceptWebSocket(server)`), Cloudflare puts the isolate to sleep between messages so idle chat rooms cost zero memory while keeping sockets alive.",
          ],
        },
        {
          type: "code",
          title: "Step 1: Build Relay's Hibernatable ChatRoom Durable Object",
          filename: "backend/src/server/chat-room.ts",
          language: "typescript",
          code: `import { DurableObject } from "cloudflare:workers";

// One ChatRoom instance exists per conversation_id (both 1-on-1 DMs and 3+ groups)
export class ChatRoom extends DurableObject<Env> {
  // Called when a browser hits /api/ws/:conversationId with an Upgrade header
  async fetch(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade") !== "websocket") {
      // 426 Upgrade Required tells non-WS callers to use the WebSocket protocol
      return new Response("Expected WebSocket upgrade", { status: 426 });
    }

    // Create a linked pair of sockets: client goes back to the browser, server stays here
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    // Register the server socket with Hibernation API (memory sleeps when idle)
    this.ctx.acceptWebSocket(server);
    // HTTP 101 Switching Protocols completes the WebSocket handshake
    return new Response(null, { status: 101, webSocket: client });
  }

  // Automatically wakes the Durable Object whenever any member sends a WebSocket frame
  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    if (typeof raw !== "string") return; // Ignore binary frames on the chat control channel
    const event = JSON.parse(raw) as { type: "message" | "typing"; payload: unknown };

    // Fan out to every connected WebSocket in this conversation room
    for (const peer of this.ctx.getWebSockets()) {
      // Don't echo a user's own "is typing..." indicator back to their own tab
      if (event.type === "typing" && peer === ws) continue;
      peer.send(JSON.stringify({ ...event, sentAt: Date.now() }));
    }
  }

  // Clean up cleanly when a browser tab closes or loses connectivity
  async webSocketClose(ws: WebSocket) {
    ws.close(1000, "Closed cleanly"); // 1000 = standard normal closure code
  }
}`,
        },
      ],
      quiz: [
        {
          question: "Why do Cloudflare Durable Objects fit group chat rooms so well?",
          options: [
            "Each room gets a single strongly consistent coordinator anywhere on the edge for fan-out",
            "They bypass HTTPS encryption",
            "They store raw MP4 video inside CPU registers",
            "They eliminate the need for client-side JavaScript",
          ],
          correctIndex: 0,
          explanation:
            "Mapping one Durable Object per `conversation_id` gives you a single authoritative hub for all connected WebSockets in that DM or group chat.",
        },
      ],
    },
  ],
};
