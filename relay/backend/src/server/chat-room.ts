// Hibernatable WebSocket coordinator: one Durable Object instance per conversation_id
import { DurableObject } from "cloudflare:workers";
import type { Env } from "../env";

export class ChatRoom extends DurableObject<Env> {
  // Called whenever a client opens `/api/ws/:roomId` targeting this room's unique Durable Object
  async fetch(request: Request): Promise<Response> {
    // 1) Reject plain HTTP requests that did not ask for a WebSocket protocol upgrade
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("Expected WebSocket upgrade", { status: 426 });
    }

    // 2) Create a connected pair of sockets: return `client` in the 101 response, keep `server` inside the DO
    const [client, server] = Object.values(new WebSocketPair());

    // 3) Register `server` with the Hibernation API so Cloudflare sleeps this isolate with zero idle RAM
    this.ctx.acceptWebSocket(server!);
    return new Response(null, { status: 101, webSocket: client });
  }

  // Triggered automatically by Cloudflare whenever any hibernated socket receives a frame
  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    if (typeof raw !== "string") return; // Ignore unexpected binary frames
    const event = JSON.parse(raw) as { type: "message" | "typing"; payload: unknown };

    // Broadcast to every connected peer in this room (skip echoing typing indicators back to sender)
    for (const peer of this.ctx.getWebSockets()) {
      if (event.type === "typing" && peer === ws) continue;
      peer.send(JSON.stringify({ ...event, sentAt: Date.now() }));
    }
  }

  // Cleanly acknowledge client disconnect frames with standard code 1000 (Normal Closure)
  async webSocketClose(ws: WebSocket) {
    ws.close(1000, "Closed cleanly");
  }
}
