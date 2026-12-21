import { useMemo, useState } from "react";
import { FileAudio, FileImage, MessageSquare, Search, SlidersHorizontal } from "lucide-react";
import {
  DEFAULT_WEIGHTS,
  highlightSegments,
  searchMessages,
  type SearchAlgorithm,
  type SearchableMessage,
} from "@/lib/searchEngine";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";

const SAMPLE_CORPUS: SearchableMessage[] = [
  {
    id: "s1",
    conversationId: "c_edge",
    senderHandle: "maya",
    senderName: "Maya Chen",
    body: "Kickoff! Moving Relay storage to Cloudflare D1 SQLite before Friday launch.",
    createdAt: Date.now() - 1000 * 60 * 60 * 50,
    attachments: [],
  },
  {
    id: "s2",
    conversationId: "c_edge",
    senderHandle: "noah",
    senderName: "Noah Patel",
    body: "Here is the query plan screenshot after adding our composite index.",
    createdAt: Date.now() - 1000 * 60 * 60 * 24,
    attachments: [
      {
        id: "a1",
        kind: "image",
        filename: "d1-query-plan.png",
        caption: "EXPLAIN QUERY PLAN showing covering index scan",
        ocrText: "SEARCH messages USING INDEX idx_messages_conv_time (conversation_id=?)",
      },
    ],
  },
  {
    id: "s3",
    conversationId: "c_edge",
    senderHandle: "omar",
    senderName: "Omar Haddad",
    body: "Uploaded the auth security review diagram for OAuth login.",
    createdAt: Date.now() - 1000 * 60 * 60 * 12,
    attachments: [
      {
        id: "a2",
        kind: "image",
        filename: "oauth-pkce-diagram.png",
        caption: "OAuth 2.0 Authorization Code flow with S256 PKCE",
        ocrText: "code_verifier -> SHA-256 -> code_challenge -> token exchange",
      },
    ],
  },
  {
    id: "s4",
    conversationId: "c_edge",
    senderHandle: "kai",
    senderName: "Kai Sato",
    body: "Quick audio note from the edge deploy standup.",
    createdAt: Date.now() - 1000 * 60 * 60 * 4,
    attachments: [
      {
        id: "a3",
        kind: "audio",
        filename: "hibernation-notes.wav",
        transcript: "Durable Objects keep WebSocket connections alive at the edge while hibernating isolate memory between frames.",
      },
    ],
  },
  {
    id: "s5",
    conversationId: "c_edge",
    senderHandle: "sofia",
    senderName: "Sofia Rossi",
    body: "Waveform scrub bar supports 1x, 1.5x, and 2x speeds with HTTP 206 Range streaming.",
    createdAt: Date.now() - 1000 * 60 * 30,
    attachments: [
      {
        id: "a4",
        kind: "audio",
        filename: "waveform-scrub-test.wav",
        transcript: "Testing forty eight normalized waveform peaks with byte range requests.",
      },
    ],
  },
];

export function SearchAlgorithmLab() {
  const [query, setQuery] = useState("pkce hibernaton");
  const [algorithm, setAlgorithm] = useState<SearchAlgorithm>("hybrid");
  const [k1, setK1] = useState(1.2);
  const [b, setB] = useState(0.75);
  const [imageWeight, setImageWeight] = useState(DEFAULT_WEIGHTS.imageContent);
  const [audioWeight, setAudioWeight] = useState(DEFAULT_WEIGHTS.audioTranscript);
  const [filterKind, setFilterKind] = useState<"all" | "image" | "audio">("all");

  const results = useMemo(
    () =>
      searchMessages(SAMPLE_CORPUS, query, {
        algorithm,
        k1,
        b,
        filterKind,
        weights: { imageContent: imageWeight, audioTranscript: audioWeight },
      }),
    [query, algorithm, k1, b, filterKind, imageWeight, audioWeight]
  );

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/50 px-4 py-3">
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4 text-cyan-500" />
          <span className="text-sm font-semibold">Group Search & Ranking Sandbox</span>
        </div>
        <div className="flex flex-wrap gap-1">
          {(["substring", "tfidf", "bm25", "hybrid"] as const).map((alg) => (
            <button
              key={alg}
              type="button"
              onClick={() => setAlgorithm(alg)}
              className={`rounded-md border px-2 py-0.5 text-[11px] font-medium uppercase cursor-pointer ${
                algorithm === alg
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              }`}
            >
              {alg}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 space-y-4">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Try: pkce, hibernaton (typo!), index, has:audio"
              className="pl-9"
            />
          </div>
          <div className="flex gap-1.5">
            {(["all", "image", "audio"] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilterKind(k)}
                className={`rounded-md border px-2.5 py-1.5 text-xs font-medium capitalize cursor-pointer ${
                  filterKind === k
                    ? "border-primary bg-primary/15 text-primary"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                {k}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 rounded-lg border border-border bg-muted/30 p-3 text-xs">
          <div>
            <div className="flex justify-between mb-1"><span>BM25 k1</span><span className="font-mono">{k1.toFixed(1)}</span></div>
            <Slider min={0.4} max={2.5} step={0.1} value={[k1]} onValueChange={([v]) => setK1(v)} />
          </div>
          <div>
            <div className="flex justify-between mb-1"><span>BM25 b</span><span className="font-mono">{b.toFixed(2)}</span></div>
            <Slider min={0} max={1} step={0.05} value={[b]} onValueChange={([v]) => setB(v)} />
          </div>
          <div>
            <div className="flex justify-between mb-1"><span>Image OCR Weight</span><span className="font-mono">{imageWeight.toFixed(2)}×</span></div>
            <Slider min={0.5} max={3} step={0.1} value={[imageWeight]} onValueChange={([v]) => setImageWeight(v)} />
          </div>
          <div>
            <div className="flex justify-between mb-1"><span>Audio Transcript</span><span className="font-mono">{audioWeight.toFixed(2)}×</span></div>
            <Slider min={0.5} max={3} step={0.1} value={[audioWeight]} onValueChange={([v]) => setAudioWeight(v)} />
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {results.length} ranked result(s) · Try typing typo <code>hibernaton</code> in <strong>hybrid</strong> vs <strong>bm25</strong>
          </span>
        </div>

        <div className="space-y-2.5">
          {results.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
              No matches found for "{query}" using <strong>{algorithm}</strong>. Switch to <strong>hybrid</strong> to rescue typos!
            </div>
          ) : (
            results.map((r, rank) => (
              <div key={r.message.id} className="rounded-lg border border-border bg-background p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-primary/15 px-1.5 py-0.5 font-mono text-[11px] font-bold text-primary">
                      #{rank + 1}
                    </span>
                    <span className="text-xs font-semibold">{r.message.senderName}</span>
                    <span className="text-[11px] text-muted-foreground">@{r.message.senderHandle}</span>
                    {r.matchedFields.map((f) => (
                      <Badge key={f} variant={f === "image" ? "cyan" : f === "audio" ? "rose" : f === "fuzzy" ? "amber" : "secondary"} className="gap-1 text-[10px]">
                        {f === "image" ? <FileImage className="h-2.5 w-2.5" /> : f === "audio" ? <FileAudio className="h-2.5 w-2.5" /> : <MessageSquare className="h-2.5 w-2.5" />}
                        {f}
                      </Badge>
                    ))}
                  </div>
                  <span className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    score {r.breakdown.totalScore.toFixed(3)}
                  </span>
                </div>

                <p className="text-xs text-foreground/90 leading-relaxed">
                  {highlightSegments(r.primarySnippet, r.matchedTerms).map((seg, i) =>
                    seg.match ? (
                      <mark key={i} className="rounded bg-amber-400/35 px-0.5 text-foreground font-medium">
                        {seg.text}
                      </mark>
                    ) : (
                      <span key={i}>{seg.text}</span>
                    )
                  )}
                </p>

                <div className="flex flex-wrap gap-3 text-[10.5px] font-mono text-muted-foreground pt-1 border-t border-border/60">
                  <span>body:{r.breakdown.bodyScore}</span>
                  <span>file:{r.breakdown.filenameScore}</span>
                  <span>image:{r.breakdown.imageScore}</span>
                  <span>audio:{r.breakdown.audioScore}</span>
                  <span>fuzzy:{r.breakdown.fuzzyScore}</span>
                  <span>recency:{r.breakdown.recencyBonus}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
