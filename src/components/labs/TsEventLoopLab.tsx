import { useState } from "react";
import { Play, RotateCcw, SkipForward, Terminal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface TraceFrame {
  label: string;
  callStack: string[];
  microtasks: string[];
  macrotasks: string[];
  output: string[];
  note: string;
}

const TRACE: TraceFrame[] = [
  {
    label: "1. Script Start",
    callStack: ["handleSendMessage()"],
    microtasks: [],
    macrotasks: [],
    output: [],
    note: "A new HTTP request arrives at our Node.js / Cloudflare Worker handler.",
  },
  {
    label: "2. Sync Log + Schedule",
    callStack: ["handleSendMessage()"],
    microtasks: ["Promise.then(updateSearchIndex)"],
    macrotasks: ["setTimeout(flushTelemetry, 0)"],
    output: ["1. Validate payload with Zod"],
    note: "Both a Promise microtask and a 0ms timer macrotask are queued; neither interrupts synchronous code.",
  },
  {
    label: "3. Call Stack Clears",
    callStack: [],
    microtasks: ["Promise.then(updateSearchIndex)"],
    macrotasks: ["setTimeout(flushTelemetry, 0)"],
    output: ["1. Validate payload with Zod", "2. Return 201 Created response"],
    note: "The synchronous handler finishes. The event loop checks the Microtask Queue FIRST before timers.",
  },
  {
    label: "4. Drain Microtasks",
    callStack: ["updateSearchIndex()"],
    microtasks: [],
    macrotasks: ["setTimeout(flushTelemetry, 0)"],
    output: [
      "1. Validate payload with Zod",
      "2. Return 201 Created response",
      "3. Microtask: Index message + OCR tokens",
    ],
    note: "Every resolved Promise / await continuation runs to completion before the loop moves to timers.",
  },
  {
    label: "5. Run Macrotask",
    callStack: ["flushTelemetry()"],
    microtasks: [],
    macrotasks: [],
    output: [
      "1. Validate payload with Zod",
      "2. Return 201 Created response",
      "3. Microtask: Index message + OCR tokens",
      "4. Timer: Flush telemetry batch",
    ],
    note: "Finally the 0ms timer executes. Notice how microtasks ALWAYS outrun setTimeout(..., 0)!",
  },
];

const UNION_SAMPLES = {
  image: {
    kind: "image" as const,
    filename: "oauth-pkce-diagram.png",
    mimeType: "image/png",
    width: 1440,
    height: 900,
    caption: "OAuth 2.0 + PKCE flow",
    ocrText: "code_verifier -> SHA-256 -> code_challenge",
  },
  audio: {
    kind: "audio" as const,
    filename: "hibernation-notes.wav",
    mimeType: "audio/wav",
    durationSec: 4.2,
    peaks: [0.32, 0.78, 0.65, 0.91, 0.44],
    transcript: "Durable Objects keep WebSockets connected while hibernating memory.",
  },
};

export function TsEventLoopLab() {
  const [step, setStep] = useState(0);
  const [variant, setVariant] = useState<"image" | "audio">("image");
  const frame = TRACE[step];
  const payload = UNION_SAMPLES[variant];

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/50 px-4 py-3">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-primary" />
          <span className="text-sm font-semibold">TS Unions & Node Event Loop Simulator</span>
        </div>
        <Badge variant="cyan">Interactive Trace</Badge>
      </div>

      <Tabs defaultValue="loop" className="p-4">
        <TabsList>
          <TabsTrigger value="loop">Node.js Event Loop</TabsTrigger>
          <TabsTrigger value="union">TypeScript Discriminated Union</TabsTrigger>
        </TabsList>

        <TabsContent value="loop" className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              onClick={() => setStep((s) => Math.min(TRACE.length - 1, s + 1))}
              disabled={step === TRACE.length - 1}
            >
              {step === 0 ? <Play className="h-3.5 w-3.5" /> : <SkipForward className="h-3.5 w-3.5" />}
              Next Step ({step + 1}/{TRACE.length})
            </Button>
            <Button size="sm" variant="outline" onClick={() => setStep(0)}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
            <span className="text-xs font-medium text-muted-foreground ml-1">{frame.label}</span>
          </div>

          <div className="grid gap-3 md:grid-cols-4">
            {[
              { title: "Call Stack", items: frame.callStack, tone: "border-indigo-500/40 bg-indigo-500/8" },
              { title: "Microtask Queue", items: frame.microtasks, tone: "border-emerald-500/40 bg-emerald-500/8" },
              { title: "Timer / Macrotask", items: frame.macrotasks, tone: "border-amber-500/40 bg-amber-500/8" },
              { title: "Console Output", items: frame.output, tone: "border-cyan-500/40 bg-cyan-500/8" },
            ].map((col) => (
              <div key={col.title} className={`min-w-0 rounded-lg border p-3 min-h-[120px] ${col.tone}`}>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                  {col.title}
                </p>
                <div className="space-y-1.5">
                  {col.items.length === 0 ? (
                    <p className="text-[11px] text-muted-foreground/60 italic">(empty)</p>
                  ) : (
                    col.items.map((item) => (
                      <div
                        key={item}
                        className="rounded border border-border bg-background px-2 py-1 font-mono text-[11px] break-all animate-msg-pop"
                      >
                        {item}
                      </div>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>

          <p className="rounded-lg bg-muted/60 px-3.5 py-2.5 text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">Why: </span>
            {frame.note}
          </p>
        </TabsContent>

        <TabsContent value="union" className="space-y-3">
          <div className="flex gap-2">
            <Button
              size="sm"
              variant={variant === "image" ? "default" : "outline"}
              onClick={() => setVariant("image")}
            >
              kind: "image"
            </Button>
            <Button
              size="sm"
              variant={variant === "audio" ? "default" : "outline"}
              onClick={() => setVariant("audio")}
            >
              kind: "audio"
            </Button>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="min-w-0 rounded-lg border border-border bg-muted/40 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                Narrowed Branch Inside switch(att.kind)
              </p>
              <p className="font-mono text-xs text-emerald-600 dark:text-emerald-400">
                {variant === "image"
                  ? "case 'image': // TS guarantees width, height, caption, ocrText"
                  : "case 'audio': // TS guarantees durationSec, peaks, transcript"}
              </p>
              <pre className="mt-2 overflow-x-auto text-[11.5px] font-mono text-foreground">
                {JSON.stringify(payload, null, 2)}
              </pre>
            </div>
            <div className="min-w-0 rounded-lg border border-border bg-muted/40 p-3.5 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Compile-Time Guarantees
              </p>
              <ul className="space-y-1.5 text-xs text-muted-foreground">
                <li>
                  {variant === "image" ? "✅" : "❌"} <code>att.width</code> / <code>att.ocrText</code>{" "}
                  {variant === "image" ? "accessible safely" : "blocked by TypeScript!"}
                </li>
                <li>
                  {variant === "audio" ? "✅" : "❌"} <code>att.durationSec</code> / <code>att.transcript</code>{" "}
                  {variant === "audio" ? "accessible safely" : "blocked by TypeScript!"}
                </li>
                <li>✅ <code>att.filename</code> &amp; <code>att.mimeType</code> always available</li>
              </ul>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
