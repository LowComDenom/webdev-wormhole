import { DurableObject } from "cloudflare:workers";
import type { Env } from "../env";

// Hibernatable WebSocket coordinator: one Durable Object instance per conversation_id
export class ChatRoom extends DurableObject<Env> {
  async fetch(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade") !== "websocket") return new Response("Expected WebSocket upgrade", { status: 426 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server!); // Hibernation keeps sockets open with zero idle RAM
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    if (typeof raw !== "string") return;
    const event = JSON.parse(raw) as { type: "message" | "typing"; payload: unknown };
    for (const peer of this.ctx.getWebSockets()) {
      if (event.type === "typing" && peer === ws) continue;
      peer.send(JSON.stringify({ ...event, sentAt: Date.now() }));
    }
  }

  async webSocketClose(ws: WebSocket) { ws.close(1000, "Closed cleanly"); }
}
