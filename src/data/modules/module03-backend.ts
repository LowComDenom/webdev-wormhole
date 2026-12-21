import type { CurriculumModule } from "../types";

export const module03: CurriculumModule = {
  id: "mod-03",
  number: 3,
  title: "Backend Architecture: Zero-Framework vs Express",
  shortTitle: "Backend API",
  description:
    "Build Relay's HTTP router, composable middleware pipeline, REST APIs for accounts/DMs/groups, and real-time WebSocket fan-out.",
  accent: "emerald",
  icon: "Server",
  lessons: [
    {
      id: "l-3-1",
      slug: "routing-middleware-pipelines",
      moduleId: "mod-03",
      number: "3.1",
      title: "Routing & Composable Middleware Pipelines",
      subtitle: "Compare building a tiny Web Standard router from scratch against Express 5.",
      durationMinutes: 14,
      difficulty: "Intermediate",
      relayFeatures: ["accounts", "profiles", "direct-messages", "group-chats"],
      stackDimensions: ["backend"],
      embeddedLab: "middleware-pipeline",
      sections: [
        {
          type: "prose",
          id: "middleware-pattern",
          heading: "The Onion Model of Middleware",
          paragraphs: [
            "Every incoming request passes through cross-cutting layers—CORS headers, request timing, session cookie verification, rate limiting, and error catching—before reaching the route handler that touches SQLite. Understanding how to compose middleware without a framework makes Express, Hono, and Cloudflare Workers completely transparent.",
          ],
        },
        {
          type: "adaptiveCode",
          title: "Router + Auth Middleware + Error Boundary",
          dimension: "backend",
          variants: {
            none: {
              label: "No Framework (Web Standard)",
              language: "typescript",
              filename: "src/server/router.ts",
              code: `export interface AppContext {
  request: Request;
  env: Env;
  params: Record<string, string>;
  userId?: string;
}

export type Handler = (ctx: AppContext) => Promise<Response> | Response;
export type Middleware = (ctx: AppContext, next: () => Promise<Response>) => Promise<Response>;

interface Route {
  method: string;
  pattern: URLPattern;
  handler: Handler;
}

export class EdgeRouter {
  private routes: Route[] = [];
  private middlewares: Middleware[] = [];

  use(mw: Middleware) {
    this.middlewares.push(mw);
  }

  on(method: string, pathname: string, handler: Handler) {
    this.routes.push({ method, pattern: new URLPattern({ pathname }), handler });
  }

  async handle(request: Request, env: Env): Promise<Response> {
    const match = this.routes.find(
      (r) => r.method === request.method && r.pattern.test(request.url)
    );
    const params = match?.pattern.exec(request.url)?.pathname.groups ?? {};
    const ctx: AppContext = { request, env, params: params as Record<string, string> };

    const dispatch = async (idx: number): Promise<Response> => {
      if (idx < this.middlewares.length) {
        return this.middlewares[idx](ctx, () => dispatch(idx + 1));
      }
      if (!match) {
        return Response.json({ error: "Route not found" }, { status: 404 });
      }
      return match.handler(ctx);
    };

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
              filename: "src/server/app.express.ts",
              code: `import express, { type Request, type Response, type NextFunction } from "express";

export const app = express();
app.use(express.json({ limit: "2mb" }));

// Request timing middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  const start = performance.now();
  res.on("finish", () => {
    const ms = (performance.now() - start).toFixed(1);
    console.log(\`\${req.method} \${req.originalUrl} -> \${res.statusCode} (\${ms}ms)\`);
  });
  next();
});

// Require authenticated session cookie
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.cookie?.match(/relay_session=([^;]+)/)?.[1];
  if (!token) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  res.locals.sessionToken = token;
  next();
}

// Express 5 automatically forwards rejected async promises to this error handler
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
      subtitle: "Enforce membership authorization, validate payloads, and expose clean CRUD endpoints.",
      durationMinutes: 15,
      difficulty: "Intermediate",
      relayFeatures: ["profiles", "direct-messages", "group-chats", "user-stats"],
      stackDimensions: ["backend"],
      sections: [
        {
          type: "prose",
          id: "authz-rule",
          heading: "Authentication vs. Authorization",
          paragraphs: [
            "Knowing *who* is calling (`userId` from session) is authentication. Checking whether that user is actually a member of `conversation_id = :id` before reading or sending messages is authorization. Never skip membership checks—otherwise changing a URL ID leaks private direct messages (IDOR vulnerability).",
          ],
        },
        {
          type: "adaptiveCode",
          title: "POST /api/conversations/:id/messages",
          dimension: "backend",
          variants: {
            none: {
              label: "No Framework (Web Standard)",
              language: "typescript",
              filename: "src/server/routes/messages.ts",
              code: `import { z } from "zod";
import type { AppContext } from "../router";

const SendMessageSchema = z.object({
  body: z.string().trim().min(1).max(4000),
});

export async function postMessage(ctx: AppContext): Promise<Response> {
  if (!ctx.userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const convId = ctx.params.id;

  // Authorization: confirm caller belongs to this DM or group
  const membership = await ctx.env.DB.prepare(
    "SELECT member_role FROM conversation_members WHERE conversation_id = ? AND user_id = ?"
  )
    .bind(convId, ctx.userId)
    .first();

  if (!membership) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = SendMessageSchema.safeParse(await ctx.request.json());
  if (!parsed.success) {
    return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const id = crypto.randomUUID();
  const createdAt = Math.floor(Date.now() / 1000);
  await ctx.env.DB.prepare(
    "INSERT INTO messages (id, conversation_id, sender_id, body, created_at) VALUES (?, ?, ?, ?, ?)"
  )
    .bind(id, convId, ctx.userId, parsed.data.body, createdAt)
    .run();

  return Response.json({ id, conversationId: convId, body: parsed.data.body, createdAt }, { status: 201 });
}`,
            },
            express: {
              label: "Express 5",
              language: "typescript",
              filename: "src/server/routes/messages.express.ts",
              code: `import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../app.express";

const SendMessageSchema = z.object({
  body: z.string().trim().min(1).max(4000),
});

export const messagesRouter = Router();

messagesRouter.post("/conversations/:id/messages", requireAuth, async (req, res) => {
  const userId = res.locals.userId as string;
  const convId = req.params.id;

  const member = db
    .prepare("SELECT member_role FROM conversation_members WHERE conversation_id = ? AND user_id = ?")
    .get(convId, userId);

  if (!member) {
    res.status(403).json({ error: "You are not a member of this conversation" });
    return;
  }

  const parsed = SendMessageSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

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
      subtitle: "Fan out group messages and typing indicators with zero polling overhead.",
      durationMinutes: 14,
      difficulty: "Advanced",
      relayFeatures: ["direct-messages", "group-chats"],
      stackDimensions: [],
      sections: [
        {
          type: "prose",
          id: "realtime-options",
          heading: "Choosing Between Polling, SSE & WebSockets",
          paragraphs: [
            "Server-Sent Events (SSE) are great for one-way server-to-browser streams, while WebSockets allow full-duplex messaging and ephemeral typing indicators over a single persistent connection.",
            "On Cloudflare Workers, a single Durable Object represents one conversation room. Using the Hibernation API (`state.acceptWebSocket(ws)`), idle chat rooms consume zero memory while still keeping thousands of sockets connected globally.",
          ],
        },
        {
          type: "code",
          title: "Cloudflare Durable Object Chat Room with Hibernatable WebSockets",
          filename: "src/server/chat-room.ts",
          language: "typescript",
          code: `import { DurableObject } from "cloudflare:workers";

export class ChatRoom extends DurableObject<Env> {
  async fetch(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("Expected WebSocket upgrade", { status: 426 });
    }
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    // Hibernatable WebSocket: memory sleeps when no frames arrive
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    if (typeof raw !== "string") return;
    const event = JSON.parse(raw) as { type: "message" | "typing"; payload: unknown };

    // Broadcast to every connected member in this DM or 3+ person group
    for (const peer of this.ctx.getWebSockets()) {
      if (event.type === "typing" && peer === ws) continue;
      peer.send(JSON.stringify({ ...event, sentAt: Date.now() }));
    }
  }

  async webSocketClose(ws: WebSocket) {
    ws.close(1000, "Closed cleanly");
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
