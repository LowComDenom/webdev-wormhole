// React 19 optimistic message thread: instant 0ms UI updates with auto-rollback on error
import { useOptimistic, useState, useTransition, type SubmitEvent } from "react";

export interface ThreadMessage { id: string; senderName?: string; senderAvatarUrl?: string | null; body: string; pending?: boolean; }
const initials = (name?: string) => (name ?? "You").trim().split(/\s+/).map((p) => p[0] ?? "").join("").slice(0, 2).toUpperCase();

export function ThreadHeader({ title, initialMessages, sendToApi }: {
  title: string; initialMessages: ThreadMessage[]; sendToApi: (body: string) => Promise<ThreadMessage>;
}) {
  const [messages, setMessages] = useState<ThreadMessage[]>(initialMessages);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [optimisticMsgs, addOptimistic] = useOptimistic(messages, (cur, body: string) => [
    ...cur, { id: `tmp-${Date.now()}`, senderName: "You", body, pending: true },
  ]);

  function handleSend(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft(""); setError(null);
    startTransition(async () => {
      addOptimistic(text);
      try { const saved = await sendToApi(text); setMessages((p) => [...p, saved]); }
      catch (err) { setError(err instanceof Error ? err.message : "Could not send message."); }
    });
  }

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <header className="flex items-center justify-between border-b border-border pb-2">
        <h2 className="text-sm font-bold">{title}</h2>
        <span className="text-xs text-muted-foreground">{optimisticMsgs.length} messages {isPending ? "(syncing...)" : ""}</span>
      </header>
      <ul aria-live="polite" className="space-y-2 max-h-80 overflow-y-auto pr-1">
        {optimisticMsgs.map((m) => (
          <li key={m.id} className={`animate-msg-pop flex items-start gap-2.5 rounded-lg bg-muted px-3 py-2 text-sm ${m.pending ? "opacity-60" : ""}`}>
            {m.senderAvatarUrl ? (
              <img src={m.senderAvatarUrl} alt={`${m.senderName ?? "User"} avatar`} className="mt-0.5 h-7 w-7 shrink-0 aspect-square rounded-full object-cover ring-1 ring-border" />
            ) : (
              <span aria-hidden="true" className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[10px] font-bold text-primary">
                {initials(m.senderName)}
              </span>
            )}
            <div className="min-w-0 flex-1">
              {m.senderName && <span className="block text-[11px] font-semibold text-muted-foreground">{m.senderName}</span>}
              <span>{m.body}</span>
            </div>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="text-xs text-red-600 dark:text-red-400">{error}</p>}
      <form onSubmit={handleSend} className="flex gap-2">
        <label htmlFor="relay-composer" className="sr-only">Write a message</label>
        <input id="relay-composer" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Write a message..." className="flex-1 rounded-md border border-border bg-background px-3 py-1.5 text-sm" />
        <button type="submit" className="rounded-md bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground cursor-pointer">Send</button>
      </form>
    </section>
  );
}
