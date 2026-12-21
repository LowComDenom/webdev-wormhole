// Typed HTTP & WebSocket client connecting relay/frontend to relay/backend.
const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");

export interface RelayMessageDto {
  id: string; conversationId: string; senderId: string; senderHandle: string;
  senderName: string; body: string; createdAt: number; pending?: boolean;
}
export interface RelayConversationDto { id: string; kind: "dm" | "group"; title: string | null; memberCount: number; }
export interface ProfileDto { userId: string; displayName: string; bio: string; statusText: string; accentColor: string; }
export interface UserStatDto { handle: string; messageCount: number; attachmentCount: number; avgReplySec: number | null; activityRank: number; }

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text().catch(() => res.statusText)}`);
  return (await res.json()) as T;
}

export const fetchConversations = (signal?: AbortSignal) => apiFetch<{ conversations: RelayConversationDto[] }>("/api/conversations", { signal });
export const fetchMessages = (id: string, signal?: AbortSignal) => apiFetch<{ messages: RelayMessageDto[] }>(`/api/conversations/${encodeURIComponent(id)}/messages`, { signal });
export const sendMessage = (id: string, body: string) => apiFetch<RelayMessageDto>(`/api/conversations/${encodeURIComponent(id)}/messages`, { method: "POST", body: JSON.stringify({ body }) });
export const updateProfile = (input: Omit<ProfileDto, "userId" | "accentColor">) => apiFetch<{ profile: ProfileDto }>("/api/profile", { method: "PATCH", body: JSON.stringify(input) });
export const fetchStats = (signal?: AbortSignal) => apiFetch<{ stats: UserStatDto[] }>("/api/stats", { signal });

export function connectRoomSocket(conversationId: string, onEvent: (e: { type: "message" | "typing"; payload: unknown }) => void): () => void {
  let closed = false, attempt = 0, ws: WebSocket | null = null, timer: ReturnType<typeof setTimeout> | undefined;
  const open = () => {
    if (closed) return;
    const base = API_BASE ? API_BASE.replace(/^http/, "ws") : `${location.protocol === "https:" ? "wss:" : "ws:"}//${location.host}`;
    ws = new WebSocket(`${base}/api/ws/${encodeURIComponent(conversationId)}`);
    ws.onopen = () => { attempt = 0; };
    ws.onmessage = (m) => { try { onEvent(JSON.parse(String(m.data))); } catch { /* ignore */ } };
    ws.onclose = () => { if (!closed) timer = setTimeout(open, Math.min(10_000, 500 * 2 ** attempt++)); };
  };
  open();
  return () => { closed = true; clearTimeout(timer); ws?.close(1000, "Unmounted"); };
}
