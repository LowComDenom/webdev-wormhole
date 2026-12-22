import { useEffect, useState } from "react";
import { connectRoomSocket, fetchConversations, fetchMe, fetchMessages, fetchStats, removeAvatar, sendMessage, updateProfile, uploadAvatar, type MeUserDto, type RelayConversationDto, type RelayMessageDto, type UserStatDto } from "./lib/api";
import { parseSearchQuery } from "./lib/parseSearch";
import { ActivityBars } from "./components/ActivityBars";
import { ProfileEditor } from "./components/ProfileEditor";
import { ThreadHeader } from "./components/ThreadHeader";

const FALLBACK_DAYS = [{ label: "Mon", count: 4 }, { label: "Tue", count: 9 }, { label: "Wed", count: 6 }, { label: "Thu", count: 12 }, { label: "Fri", count: 8 }];

export function App() {
  const [tab, setTab] = useState<"chat" | "profile" | "stats">("chat");
  const [me, setMe] = useState<MeUserDto | null>(null);
  const [conversations, setConversations] = useState<RelayConversationDto[]>([]);
  const [activeId, setActiveId] = useState("");
  const [messages, setMessages] = useState<RelayMessageDto[]>([]);
  const [stats, setStats] = useState<UserStatDto[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [statusError, setStatusError] = useState<string | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    Promise.all([fetchMe(ctrl.signal).catch(() => ({ user: null })), fetchConversations(ctrl.signal), fetchStats(ctrl.signal)])
      .then(([m, c, s]) => {
        setMe(m.user);
        setConversations(c.conversations);
        setStats(s.stats);
        if (c.conversations[0]) setActiveId(c.conversations[0].id);
        setStatusError(null);
      })
      .catch((err) => { if (!ctrl.signal.aborted) setStatusError(err instanceof Error ? err.message : "Start relay/backend with `npm run dev` to connect."); })
      .finally(() => { if (!ctrl.signal.aborted) setLoading(false); });
    return () => ctrl.abort();
  }, []);

  useEffect(() => {
    if (!activeId) return;
    const ctrl = new AbortController();
    fetchMessages(activeId, ctrl.signal).then((r) => setMessages(r.messages)).catch(() => {});
    const disconnect = connectRoomSocket(activeId, (e) => {
      if (e.type === "message" && e.payload && typeof e.payload === "object") setMessages((p) => [...p, e.payload as RelayMessageDto]);
    });
    return () => { ctrl.abort(); disconnect(); };
  }, [activeId]);

  const parsed = parseSearchQuery(searchInput);
  const filteredMessages = parsed.text ? messages.filter((m) => m.body.toLowerCase().includes(parsed.text.toLowerCase())) : messages;
  const activeConv = conversations.find((c) => c.id === activeId);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card px-4 py-3">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-primary text-xs font-bold text-primary-foreground">R</span>
            <h1 className="text-base font-bold">Relay Messaging</h1>
          </div>
          <nav aria-label="Primary views" className="flex items-center gap-1.5">
            {(["chat", "profile", "stats"] as const).map((view) => (
              <button key={view} type="button" onClick={() => setTab(view)} className={`rounded-md px-3 py-1 text-xs font-semibold capitalize cursor-pointer ${tab === view ? "bg-primary text-primary-foreground" : "border border-border bg-background text-muted-foreground hover:text-foreground"}`}>
                {view}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 space-y-4">
        {statusError && (
          <div role="status" className="rounded-lg border border-amber-500/50 bg-amber-500/10 px-4 py-3 text-xs">
            <strong>Backend not reachable yet:</strong> {statusError} Run <code>cd relay/backend && npm run dev</code> to serve API routes on <code>http://localhost:8787</code>.
          </div>
        )}

        {tab === "chat" && (
          <div className="grid gap-4 md:grid-cols-[240px_1fr]">
            <aside className="rounded-xl border border-border bg-card p-3 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Conversations</p>
              {loading ? <p className="text-xs text-muted-foreground">Loading rooms...</p> : conversations.length === 0 ? (
                <p className="text-xs text-muted-foreground">Sign in via <code>/api/auth/github</code> (or <code>/api/auth/dev-register</code>) to list rooms.</p>
              ) : (
                <ul className="space-y-1">
                  {conversations.map((c) => (
                    <li key={c.id}>
                      <button type="button" onClick={() => setActiveId(c.id)} className={`w-full rounded-md px-2.5 py-1.5 text-left text-xs cursor-pointer ${c.id === activeId ? "bg-primary text-primary-foreground font-semibold" : "hover:bg-muted"}`}>
                        {c.title ?? "Direct Message"} ({c.memberCount})
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </aside>
            <div className="space-y-3 min-w-0">
              <label htmlFor="group-search" className="sr-only">Search this conversation</label>
              <input id="group-search" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Search messages (supports has:image, has:audio, from:@user)..." className="w-full rounded-md border border-border bg-card px-3 py-1.5 text-xs" />
              <ThreadHeader
                key={activeId || "empty"}
                title={activeConv?.title ?? "General Room"}
                initialMessages={filteredMessages}
                sendToApi={(body) => (activeId ? sendMessage(activeId, body) : Promise.resolve({ id: `local-${Date.now()}`, senderName: "You", body }))}
              />
            </div>
          </div>
        )}

        {tab === "profile" && (
          <div className="max-w-lg">
            <ProfileEditor
              key={me?.id ?? "guest"}
              initial={{
                displayName: me?.displayName ?? "Relay Member",
                statusText: me?.statusText ?? "Building fullstack apps",
                bio: me?.bio ?? "Running Relay locally with Vite + Cloudflare Workers.",
                avatarUrl: me?.avatarUrl ?? null,
              }}
              onSave={async (next) => {
                const { profile } = await updateProfile(next);
                setMe((prev) => (prev ? { ...prev, ...profile } : prev));
              }}
              onUploadAvatar={async (file) => {
                const { avatarUrl, profile } = await uploadAvatar(file);
                setMe((prev) => (prev ? { ...prev, ...profile, avatarUrl } : prev));
                return avatarUrl;
              }}
              onRemoveAvatar={async () => {
                const { profile } = await removeAvatar();
                setMe((prev) => (prev ? { ...prev, ...profile, avatarUrl: null } : prev));
              }}
            />
          </div>
        )}

        {tab === "stats" && (
          <div className="space-y-4">
            <h2 className="text-base font-bold">User Activity Statistics</h2>
            <ActivityBars days={stats.length ? stats.map((s) => ({ label: `@${s.handle}`, count: s.messageCount })) : FALLBACK_DAYS} />
          </div>
        )}
      </main>
    </div>
  );
}
