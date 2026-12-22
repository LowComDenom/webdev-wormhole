// Cloudflare Workers entrypoint wiring REST routes, R2 media streaming, Durable Objects, and SPA assets
import type { Env } from "./env";
import { buildApiRouter } from "./server/routes/api";
import { serveMediaRange } from "./server/routes/media";

// Re-export the Durable Object class so Wrangler binds `env.ROOMS` to ChatRoom
export { ChatRoom } from "./server/chat-room";

// Build the route table once per isolate startup (reused across all incoming requests)
const router = buildApiRouter();

export default {
  async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    const { pathname } = new URL(request.url);

    // 1) Real-time WebSocket upgrades: deterministically route each roomId to one ChatRoom Durable Object
    if (pathname.startsWith("/api/ws/")) {
      const roomId = pathname.replace("/api/ws/", "") || "global";
      return env.ROOMS.get(env.ROOMS.idFromName(roomId)).fetch(request);
    }

    // 2) Media delivery: stream images & seekable HTTP 206 Range audio directly from Cloudflare R2
    if (request.method === "GET" && pathname.startsWith("/api/media/")) {
      return serveMediaRange(request, env, pathname.replace("/api/media/", ""));
    }

    // 3) JSON REST API: dispatch auth, profile, conversations, messages, search, and stats endpoints
    if (pathname.startsWith("/api/")) {
      return (await router.handle(request, env)) ?? Response.json({ error: "API route not found" }, { status: 404 });
    }

    // 4) Single-origin frontend fallback: serve the built SPA from ../frontend/dist via Workers Static Assets
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
