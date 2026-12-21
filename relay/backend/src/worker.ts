import type { Env } from "./env";
import { buildApiRouter } from "./server/routes/api";
import { serveMediaRange } from "./server/routes/media";

export { ChatRoom } from "./server/chat-room";
const router = buildApiRouter();

export default {
  async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith("/api/ws/")) {
      const roomId = pathname.replace("/api/ws/", "") || "global";
      return env.ROOMS.get(env.ROOMS.idFromName(roomId)).fetch(request);
    }
    if (request.method === "GET" && pathname.startsWith("/api/media/")) {
      return serveMediaRange(request, env, pathname.replace("/api/media/", ""));
    }
    if (pathname.startsWith("/api/")) {
      return (await router.handle(request, env)) ?? Response.json({ error: "API route not found" }, { status: 404 });
    }
    // Serve built Vite SPA from ../frontend/dist via Cloudflare Workers Static Assets
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
