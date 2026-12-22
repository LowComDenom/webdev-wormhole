// Typed HTTP & WebSocket client connecting relay/frontend to relay/backend.
// Blank in dev/same-origin deploys (uses Vite proxy or Workers Assets); set via VITE_API_BASE_URL for separate CDNs.
const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");

// Shared camelCase DTO shapes matching the JSON returned by relay/backend/src/server/routes/api.ts
export interface RelayMessageDto {
  id: string; conversationId: string; senderId: string; senderHandle: string;
  senderName: string; body: string; createdAt: number; pending?: boolean;
}
export interface RelayConversationDto { id: string; kind: "dm" | "group"; title: string | null; memberCount: number; }
export interface ProfileDto { userId: string; displayName: string; bio: string; statusText: string; accentColor: string; }
export interface UserStatDto { handle: string; messageCount: number; attachmentCount: number; avgReplySec: number | null; activityRank: number; }

// Generic JSON fetch wrapper: attaches HttpOnly session cookies and converts HTTP 4xx/5xx into thrown Errors
export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: "include", // Required so the browser sends our HttpOnly relay_session cookie
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text().catch(() => res.statusText)}`);
  return (await res.json()) as T;
}

// Endpoint helpers forwarding optional AbortSignal so callers can cancel stale requests on room switches
export const fetchConversations = (signal?: AbortSignal) => apiFetch<{ conversations: RelayConversationDto[] }>("/api/conversations", { signal });
export const fetchMessages = (id: string, signal?: AbortSignal) => apiFetch<{ messages: RelayMessageDto[] }>(`/api/conversations/${encodeURIComponent(id)}/messages`, { signal });
export const sendMessage = (id: string, body: string) => apiFetch<RelayMessageDto>(`/api/conversations/${encodeURIComponent(id)}/messages`, { method: "POST", body: JSON.stringify({ body }) });
export const updateProfile = (input: Omit<ProfileDto, "userId" | "accentColor">) => apiFetch<{ profile: ProfileDto }>("/api/profile", { method: "PATCH", body: JSON.stringify(input) });
export const fetchStats = (signal?: AbortSignal) => apiFetch<{ stats: UserStatDto[] }>("/api/stats", { signal });

// Opens a Durable Object WebSocket room with exponential-backoff reconnect (500ms -> 1s -> 2s -> ... capped at 10s)
export function connectRoomSocket(conversationId: string, onEvent: (e: { type: "message" | "typing"; payload: unknown }) => void): () => void {
  let closed = false, attempt = 0, ws: WebSocket | null = null, timer: ReturnType<typeof setTimeout> | undefined;

  const open = () => {
    if (closed) return;
    // Derive ws:// or wss:// automatically from API_BASE or the current page protocol
    const base = API_BASE ? API_BASE.replace(/^http/, "ws") : `${location.protocol === "https:" ? "wss:" : "ws:"}//${location.host}`;
    ws = new WebSocket(`${base}/api/ws/${encodeURIComponent(conversationId)}`);
    ws.onopen = () => { attempt = 0; }; // Reset backoff delay after a healthy connection
    ws.onmessage = (m) => { try { onEvent(JSON.parse(String(m.data))); } catch { /* ignore malformed frame */ } };
    ws.onclose = () => {
      // Schedule reconnect with capped exponential backoff unless the caller explicitly disconnected
      if (!closed) timer = setTimeout(open, Math.min(10_000, 500 * 2 ** attempt++));
    };
  };

  open();
  // Return a cleanup callback for framework effects (useEffect / $effect / onCleanup)
  return () => { closed = true; clearTimeout(timer); ws?.close(1000, "Unmounted"); };
}
