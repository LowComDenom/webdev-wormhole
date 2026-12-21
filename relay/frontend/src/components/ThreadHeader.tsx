import { useOptimistic, useState, useTransition, type FormEvent } from "react";

export interface ThreadMessage {
  id: string;
  senderName?: string;
  body: string;
  pending?: boolean;
}

export function ThreadHeader({
  title,
  initialMessages,
  sendToApi,
}: {
  title: string;
  initialMessages: ThreadMessage[];
  sendToApi: (body: string) => Promise<ThreadMessage>;
}) {
  const [messages, setMessages] = useState<ThreadMessage[]>(initialMessages);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const [optimisticMsgs, addOptimistic] = useOptimistic(
    messages,
    (current, newBody: string) => [
      ...current,
      { id: `tmp-${Date.now()}`, senderName: "You", body: newBody, pending: true },
    ]
  );

  function handleSend(e: FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    setError(null);

    startTransition(async () => {
      addOptimistic(text);
      try {
        const saved = await sendToApi(text);
        setMessages((prev) => [...prev, saved]);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not send message.");
      }
    });
  }

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <header className="flex items-center justify-between border-b border-border pb-2">
        <h2 className="text-sm font-bold">{title}</h2>
        <span className="text-xs text-muted-foreground">
          {optimisticMsgs.length} messages {isPending ? "(syncing...)" : ""}
        </span>
      </header>

      {/* aria-live="polite" announces incoming chat messages for screen readers */}
      <ul aria-live="polite" className="space-y-2 max-h-80 overflow-y-auto pr-1">
        {optimisticMsgs.map((m) => (
          <li
            key={m.id}
            className={`animate-msg-pop rounded-lg bg-muted px-3 py-2 text-sm ${
              m.pending ? "opacity-60" : ""
            }`}
          >
            {m.senderName && (
              <span className="block text-[11px] font-semibold text-muted-foreground">
                {m.senderName}
              </span>
            )}
            <span>{m.body}</span>
          </li>
        ))}
      </ul>

      {error && (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <form onSubmit={handleSend} className="flex gap-2">
        <label htmlFor="relay-composer" className="sr-only">
          Write a message
        </label>
        <input
          id="relay-composer"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Write a message..."
          className="flex-1 rounded-md border border-border bg-background px-3 py-1.5 text-sm"
        />
        <button
          type="submit"
          className="rounded-md bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground cursor-pointer"
        >
          Send
        </button>
      </form>
    </section>
  );
}
