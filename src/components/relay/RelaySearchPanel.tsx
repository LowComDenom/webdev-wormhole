import { useMemo, useState } from "react";
import { FileAudio, FileImage, MessageSquare, Search, X } from "lucide-react";
import {
  highlightSegments,
  searchMessages,
  type SearchableMessage,
} from "@/lib/searchEngine";
import type { RelayMessage, RelayUser } from "./relayData";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

interface RelaySearchPanelProps {
  conversationTitle: string;
  messages: RelayMessage[];
  users: RelayUser[];
  onJumpToMessage: (messageId: string) => void;
  onClose: () => void;
}

export function RelaySearchPanel({
  conversationTitle,
  messages,
  users,
  onJumpToMessage,
  onClose,
}: RelaySearchPanelProps) {
  const [query, setQuery] = useState("");
  const [filterKind, setFilterKind] = useState<"all" | "image" | "audio">("all");

  const searchable: SearchableMessage[] = useMemo(
    () =>
      messages.map((m) => {
        const sender = users.find((u) => u.id === m.senderId);
        return {
          id: m.id,
          conversationId: m.conversationId,
          senderHandle: sender?.handle ?? "unknown",
          senderName: sender?.displayName ?? "Unknown",
          body: m.body,
          createdAt: m.createdAt,
          attachments: m.attachments.map((a) => ({
            id: a.id,
            kind: a.kind,
            filename: a.filename,
            caption: a.caption,
            ocrText: a.ocrText,
            transcript: a.transcript,
          })),
        };
      }),
    [messages, users]
  );

  const results = useMemo(
    () => searchMessages(searchable, query, { algorithm: "hybrid", filterKind }),
    [searchable, query, filterKind]
  );

  return (
    <div className="border-b border-border bg-muted/35 p-3 space-y-2.5">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${conversationTitle} (text, image OCR, audio transcripts)...`}
            className="h-8 pl-8 text-xs"
          />
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
          aria-label="Close search"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex gap-1.5">
          {(["all", "image", "audio"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilterKind(k)}
              className={`rounded-md border px-2 py-0.5 capitalize font-medium cursor-pointer ${
                filterKind === k
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              }`}
            >
              {k}
            </button>
          ))}
        </div>
        <span className="text-muted-foreground">
          Try: <code>pkce</code>, <code>index</code>, or <code>hibernaton</code> (fuzzy!)
        </span>
      </div>

      {(query.trim() || filterKind !== "all") && (
        <div className="max-h-56 overflow-y-auto space-y-1.5 pt-1">
          {results.length === 0 ? (
            <p className="text-xs text-muted-foreground py-2 text-center">
              No matches inside this conversation.
            </p>
          ) : (
            results.map((r) => (
              <button
                key={r.message.id}
                type="button"
                onClick={() => onJumpToMessage(r.message.id)}
                className="w-full rounded-lg border border-border bg-background p-2.5 text-left hover:border-primary transition-colors cursor-pointer space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-semibold">{r.message.senderName}</span>
                    {r.matchedFields.map((f) => (
                      <Badge
                        key={f}
                        variant={f === "image" ? "cyan" : f === "audio" ? "rose" : f === "fuzzy" ? "amber" : "secondary"}
                        className="text-[9.5px] px-1.5 py-0 gap-1"
                      >
                        {f === "image" ? <FileImage className="h-2.5 w-2.5" /> : f === "audio" ? <FileAudio className="h-2.5 w-2.5" /> : <MessageSquare className="h-2.5 w-2.5" />}
                        {f}
                      </Badge>
                    ))}
                  </div>
                  <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                    {r.breakdown.totalScore.toFixed(2)}
                  </span>
                </div>
                <p className="text-[11.5px] text-muted-foreground line-clamp-2">
                  {highlightSegments(r.primarySnippet, r.matchedTerms).map((s, i) =>
                    s.match ? (
                      <mark key={i} className="rounded bg-amber-400/35 px-0.5 text-foreground">
                        {s.text}
                      </mark>
                    ) : (
                      <span key={i}>{s.text}</span>
                    )
                  )}
                </p>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
