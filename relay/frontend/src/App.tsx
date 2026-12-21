import { useEffect, useState } from "react";
import {
  connectRoomSocket,
  fetchConversations,
  fetchMessages,
  fetchStats,
  sendMessage,
  updateProfile,
  type RelayConversationDto,
  type RelayMessageDto,
  type UserStatDto,
} from "./lib/api";
import { parseSearchQuery } from "./lib/parseSearch";
import { ActivityBars } from "./components/ActivityBars";
import { ProfileEditor } from "./components/ProfileEditor";
import { ThreadHeader } from "./components/ThreadHeader";

type ViewTab = "chat" | "profile" | "stats";

export function App() {
  const [tab, setTab] = useState<ViewTab>("chat");
  const [conversations, setConversations] = useState<RelayConversationDto[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [messages, setMessages] = useState<RelayMessageDto[]>([]);
  const [stats, setStats] = useState<UserStatDto[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [statusError, setStatusError] = useState<string | null>(null);

  // Load conversations & stats on mount with AbortController cleanup
  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    Promise.all([fetchConversations(ctrl.signal), fetchStats(ctrl.signal)])
      .then(([convRes, statRes]) => {
        setConversations(convRes.conversations);
        setStats(statRes.stats);
        if (convRes.conversations[0]) {
          setActiveId(convRes.conversations[0].id);
        }
        setStatusError(null);
      })
      .catch((err) => {
        if (!ctrl.signal.aborted) {
          setStatusError(
            err instanceof Error
              ? err.message
              : "Start relay/backend with `npm run dev` to connect the API."
          );
        }
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
  }, []);

  // Load thread history + subscribe to live Durable Object WebSocket for the active room
  useEffect(() => {
    if (!activeId) return;
    const ctrl = new AbortController();

    fetchMessages(activeId, ctrl.signal)
      .then((res) => setMessages(res.messages))
      .catch(() => {
        // Handled by status banner when backend is offline
      });

    const disconnect = connectRoomSocket(activeId, (event) => {
      if (event.type === "message" && event.payload && typeof event.payload === "object") {
        setMessages((prev) => [...prev, event.payload as RelayMessageDto]);
      }
    });

    return () => {
      ctrl.abort();
      disconnect();
    };
  }, [activeId]);

  const parsedSearch = parseSearchQuery(searchInput);
  const filteredMessages = parsedSearch.text
    ? messages.filter((m) =>
        m.body.toLowerCase().includes(parsedSearch.text.toLowerCase())
      )
    : messages;

  const activeConv = conversations.find((c) => c.id === activeId);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card px-4 py-3">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-primary text-xs font-bold text-primary-foreground">
              R
            </span>
            <h1 className="text-base font-bold">Relay Messaging</h1>
          </div>

          <nav aria-label="Primary views" className="flex items-center gap-1.5">
            {(["chat", "profile", "stats"] as const).map((view) => (
              <button
                key={view}
                type="button"
                onClick={() => setTab(view)}
                className={`rounded-md px-3 py-1 text-xs font-semibold capitalize cursor-pointer ${
                  tab === view
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                {view}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 space-y-4">
        {statusError && (
          <div
            role="status"
            className="rounded-lg border border-amber-500/50 bg-amber-500/10 px-4 py-3 text-xs"
          >
            <strong>Backend not reachable yet:</strong> {statusError} Run{" "}
            <code>cd relay/backend && npm run dev</code> to serve API routes on{" "}
            <code>http://localhost:8787</code>.
          </div>
        )}

        {tab === "chat" && (
          <div className="grid gap-4 md:grid-cols-[240px_1fr]">
            <aside className="rounded-xl border border-border bg-card p-3 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Conversations
              </p>
              {loading ? (
                <p className="text-xs text-muted-foreground">Loading rooms...</p>
              ) : conversations.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Sign in via <code>/auth/github/start</code> or seed local D1 to list rooms.
                </p>
              ) : (
                <ul className="space-y-1">
                  {conversations.map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => setActiveId(c.id)}
                        className={`w-full rounded-md px-2.5 py-1.5 text-left text-xs cursor-pointer ${
                          c.id === activeId
                            ? "bg-primary text-primary-foreground font-semibold"
                            : "hover:bg-muted"
                        }`}
                      >
                        {c.title ?? "Direct Message"} ({c.memberCount})
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </aside>

            <div className="space-y-3 min-w-0">
              <div className="flex items-center gap-2">
                <label htmlFor="group-search" className="sr-only">
                  Search this conversation
                </label>
                <input
                  id="group-search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search messages (supports has:image, has:audio, from:@user)..."
                  className="w-full rounded-md border border-border bg-card px-3 py-1.5 text-xs"
                />
              </div>

              <ThreadHeader
                key={activeId || "empty"}
                title={activeConv?.title ?? "General Room"}
                initialMessages={filteredMessages}
                sendToApi={async (body) => {
                  if (!activeId) {
                    return { id: `local-${Date.now()}`, senderName: "You", body };
                  }
                  return sendMessage(activeId, body);
                }}
              />
            </div>
          </div>
        )}

        {tab === "profile" && (
          <div className="max-w-lg">
            <ProfileEditor
              initial={{
                displayName: "Relay Member",
                statusText: "Building fullstack apps",
                bio: "Running Relay locally with Vite + Cloudflare Workers.",
              }}
              onSave={async (next) => {
                await updateProfile(next);
              }}
            />
          </div>
        )}

        {tab === "stats" && (
          <div className="space-y-4">
            <h2 className="text-base font-bold">User Activity Statistics</h2>
            <ActivityBars
              days={
                stats.length > 0
                  ? stats.map((s) => ({ label: `@${s.handle}`, count: s.messageCount }))
                  : [
                      { label: "Mon", count: 4 },
                      { label: "Tue", count: 9 },
                      { label: "Wed", count: 6 },
                      { label: "Thu", count: 12 },
                      { label: "Fri", count: 8 },
                    ]
              }
            />
          </div>
        )}
      </main>
    </div>
  );
}
