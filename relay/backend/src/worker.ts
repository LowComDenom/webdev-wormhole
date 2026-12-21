import type { Env } from "./env";
import { buildApiRouter } from "./server/routes/api";
import { serveMediaRange } from "./server/routes/media";

// Re-export Durable Object class so Wrangler binds ROOMS -> ChatRoom
export { ChatRoom } from "./server/chat-room";

const router = buildApiRouter();

export default {
  async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // 1) WebSocket room upgrades: /api/ws/:conversationId
    if (url.pathname.startsWith("/api/ws/")) {
      const roomId = url.pathname.replace("/api/ws/", "") || "global";
      const stub = env.ROOMS.get(env.ROOMS.idFromName(roomId));
      return stub.fetch(request);
    }

    // 2) R2 media streaming with HTTP 206 Range support: /api/media/:key
    if (request.method === "GET" && url.pathname.startsWith("/api/media/")) {
      const key = url.pathname.replace("/api/media/", "");
      return serveMediaRange(request, env, key);
    }

    // 3) REST API routes
    if (url.pathname.startsWith("/api/")) {
      const apiRes = await router.handle(request, env);
      return apiRes ?? Response.json({ error: "API route not found" }, { status: 404 });
    }

    // 4) Serve frontend SPA from ./public via Cloudflare Workers Static Assets
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
