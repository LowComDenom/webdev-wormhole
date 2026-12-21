// Typed HTTP & WebSocket client connecting relay/frontend to relay/backend.
// Uses VITE_API_BASE_URL when deployed standalone, or same-origin relative paths when proxied/bundled.
const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");

export interface RelayMessageDto {
  id: string;
  conversationId: string;
  senderId: string;
  senderHandle: string;
  senderName: string;
  body: string;
  createdAt: number;
  pending?: boolean;
}

export interface RelayConversationDto {
  id: string;
  kind: "dm" | "group";
  title: string | null;
  memberCount: number;
}

export interface ProfileDto {
  userId: string;
  displayName: string;
  bio: string;
  statusText: string;
  accentColor: string;
}

export interface UserStatDto {
  handle: string;
  messageCount: number;
  attachmentCount: number;
  avgReplySec: number | null;
  activityRank: number;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    // Always include HttpOnly session cookies for authenticated Relay API routes
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`HTTP ${res.status}: ${errText}`);
  }
  return (await res.json()) as T;
}

export function fetchConversations(signal?: AbortSignal) {
  return apiFetch<{ conversations: RelayConversationDto[] }>("/api/conversations", { signal });
}

export function fetchMessages(conversationId: string, signal?: AbortSignal) {
  return apiFetch<{ messages: RelayMessageDto[] }>(
    `/api/conversations/${encodeURIComponent(conversationId)}/messages`,
    { signal }
  );
}

export function sendMessage(conversationId: string, body: string) {
  return apiFetch<RelayMessageDto>(
    `/api/conversations/${encodeURIComponent(conversationId)}/messages`,
    {
      method: "POST",
      body: JSON.stringify({ body }),
    }
  );
}

export function updateProfile(input: Omit<ProfileDto, "userId" | "accentColor">) {
  return apiFetch<{ profile: ProfileDto }>("/api/profile", {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function fetchStats(signal?: AbortSignal) {
  return apiFetch<{ stats: UserStatDto[] }>("/api/stats", { signal });
}

// Reconnecting WebSocket helper for Relay's Cloudflare Durable Object ChatRoom
export function connectRoomSocket(
  conversationId: string,
  onEvent: (event: { type: "message" | "typing"; payload: unknown }) => void
): () => void {
  let closed = false;
  let attempt = 0;
  let ws: WebSocket | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const open = () => {
    if (closed) return;
    const base = API_BASE
      ? API_BASE.replace(/^http/, "ws")
      : `${location.protocol === "https:" ? "wss:" : "ws:"}//${location.host}`;
    ws = new WebSocket(`${base}/api/ws/${encodeURIComponent(conversationId)}`);

    ws.onopen = () => {
      attempt = 0;
    };
    ws.onmessage = (msg) => {
      try {
        onEvent(JSON.parse(String(msg.data)) as { type: "message" | "typing"; payload: unknown });
      } catch {
        // Ignore malformed frames
      }
    };
    ws.onclose = () => {
      if (closed) return;
      // Exponential backoff (500ms -> 1s -> 2s -> ... capped at 10s)
      const delay = Math.min(10_000, 500 * 2 ** attempt);
      attempt += 1;
      timer = setTimeout(open, delay);
    };
  };

  open();

  return () => {
    closed = true;
    clearTimeout(timer);
    ws?.close(1000, "Component unmounted");
  };
}
