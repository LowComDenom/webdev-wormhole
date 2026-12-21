import { useMemo, useState } from "react";
import { FileAudio, FileImage, MessageSquare, Search, SlidersHorizontal } from "lucide-react";
import { DEFAULT_WEIGHTS, highlightSegments, searchMessages, type SearchAlgorithm, type SearchableMessage } from "@/lib/searchEngine";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { LabFrame } from "./LabFrame";

const H = 3_600_000;
const SAMPLE_CORPUS: SearchableMessage[] = [
  { id: "s1", conversationId: "c_edge", senderHandle: "maya", senderName: "Maya Chen", body: "Kickoff! Moving Relay storage to Cloudflare D1 SQLite before Friday launch.", createdAt: Date.now() - 50 * H, attachments: [] },
  { id: "s2", conversationId: "c_edge", senderHandle: "noah", senderName: "Noah Patel", body: "Here is the query plan screenshot after adding our composite index.", createdAt: Date.now() - 24 * H, attachments: [{ id: "a1", kind: "image", filename: "d1-query-plan.png", caption: "EXPLAIN QUERY PLAN showing covering index scan", ocrText: "SEARCH messages USING INDEX idx_messages_conv_time (conversation_id=?)" }] },
  { id: "s3", conversationId: "c_edge", senderHandle: "omar", senderName: "Omar Haddad", body: "Uploaded the auth security review diagram for OAuth login.", createdAt: Date.now() - 12 * H, attachments: [{ id: "a2", kind: "image", filename: "oauth-pkce-diagram.png", caption: "OAuth 2.0 Authorization Code flow with S256 PKCE", ocrText: "code_verifier -> SHA-256 -> code_challenge -> token exchange" }] },
  { id: "s4", conversationId: "c_edge", senderHandle: "kai", senderName: "Kai Sato", body: "Quick audio note from the edge deploy standup.", createdAt: Date.now() - 4 * H, attachments: [{ id: "a3", kind: "audio", filename: "hibernation-notes.wav", transcript: "Durable Objects keep WebSocket connections alive at the edge while hibernating isolate memory between frames." }] },
  { id: "s5", conversationId: "c_edge", senderHandle: "sofia", senderName: "Sofia Rossi", body: "Waveform scrub bar supports 1x, 1.5x, and 2x speeds with HTTP 206 Range streaming.", createdAt: Date.now() - 0.5 * H, attachments: [{ id: "a4", kind: "audio", filename: "waveform-scrub-test.wav", transcript: "Testing forty eight normalized waveform peaks with byte range requests." }] },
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
    () => searchMessages(SAMPLE_CORPUS, query, { algorithm, k1, b, filterKind, weights: { imageContent: imageWeight, audioTranscript: audioWeight } }),
    [query, algorithm, k1, b, filterKind, imageWeight, audioWeight]
  );

  const sliders = [
    { label: "BM25 k1", value: k1, fmt: k1.toFixed(1), min: 0.4, max: 2.5, step: 0.1, set: setK1 },
    { label: "BM25 b", value: b, fmt: b.toFixed(2), min: 0, max: 1, step: 0.05, set: setB },
    { label: "Image OCR Weight", value: imageWeight, fmt: `${imageWeight.toFixed(2)}×`, min: 0.5, max: 3, step: 0.1, set: setImageWeight },
    { label: "Audio Transcript", value: audioWeight, fmt: `${audioWeight.toFixed(2)}×`, min: 0.5, max: 3, step: 0.1, set: setAudioWeight },
  ];

  return (
    <LabFrame
      icon={<Search className="h-4 w-4 text-cyan-500" />}
      title="Group Search & Ranking Sandbox"
      actions={
        <div className="flex flex-wrap gap-1">
          {(["substring", "tfidf", "bm25", "hybrid"] as const).map((alg) => (
            <button key={alg} type="button" onClick={() => setAlgorithm(alg)} className={`rounded-md border px-2 py-0.5 text-[11px] font-medium uppercase cursor-pointer ${algorithm === alg ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground hover:text-foreground"}`}>
              {alg}
            </button>
          ))}
        </div>
      }
    >
      <div className="p-4 space-y-4">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Try: pkce, hibernaton (typo!), index, has:audio" className="pl-9" />
          </div>
          <div className="flex gap-1.5">
            {(["all", "image", "audio"] as const).map((k) => (
              <button key={k} type="button" onClick={() => setFilterKind(k)} className={`rounded-md border px-2.5 py-1.5 text-xs font-medium capitalize cursor-pointer ${filterKind === k ? "border-primary bg-primary/15 text-primary" : "border-border bg-background text-muted-foreground hover:text-foreground"}`}>
                {k}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 rounded-lg border border-border bg-muted/30 p-3 text-xs">
          {sliders.map((s) => (
            <div key={s.label}>
              <div className="flex justify-between mb-1"><span>{s.label}</span><span className="font-mono">{s.fmt}</span></div>
              <Slider min={s.min} max={s.max} step={s.step} value={[s.value]} onValueChange={([v]) => s.set(v)} />
            </div>
          ))}
        </div>

        <div className="flex items-center text-xs text-muted-foreground gap-1.5">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>{results.length} ranked result(s) · Try typing typo <code>hibernaton</code> in <strong>hybrid</strong> vs <strong>bm25</strong></span>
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
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="rounded bg-primary/15 px-1.5 py-0.5 font-mono text-[11px] font-bold text-primary">#{rank + 1}</span>
                    <span className="text-xs font-semibold">{r.message.senderName}</span>
                    <span className="text-[11px] text-muted-foreground">@{r.message.senderHandle}</span>
                    {r.matchedFields.map((f) => (
                      <Badge key={f} variant={f === "image" ? "cyan" : f === "audio" ? "rose" : f === "fuzzy" ? "amber" : "secondary"} className="gap-1 text-[10px]">
                        {f === "image" ? <FileImage className="h-2.5 w-2.5" /> : f === "audio" ? <FileAudio className="h-2.5 w-2.5" /> : <MessageSquare className="h-2.5 w-2.5" />}
                        {f}
                      </Badge>
                    ))}
                  </div>
                  <span className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">score {r.breakdown.totalScore.toFixed(3)}</span>
                </div>
                <p className="text-xs text-foreground/90 leading-relaxed">
                  {highlightSegments(r.primarySnippet, r.matchedTerms).map((seg, i) =>
                    seg.match ? <mark key={i} className="rounded bg-amber-400/35 px-0.5 text-foreground font-medium">{seg.text}</mark> : <span key={i}>{seg.text}</span>
                  )}
                </p>
                <div className="flex flex-wrap gap-3 text-[10.5px] font-mono text-muted-foreground pt-1 border-t border-border/60">
                  <span>body:{r.breakdown.bodyScore}</span><span>file:{r.breakdown.filenameScore}</span><span>image:{r.breakdown.imageScore}</span>
                  <span>audio:{r.breakdown.audioScore}</span><span>fuzzy:{r.breakdown.fuzzyScore}</span><span>recency:{r.breakdown.recencyBonus}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </LabFrame>
  );
}
