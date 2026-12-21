import { useState } from "react";
import { Play, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { CodeBlock } from "@/components/lesson/CodeBlock";

export function AnimationStudioLab() {
  const [x1, setX1] = useState(0.34);
  const [y1, setY1] = useState(1.56);
  const [x2, setX2] = useState(0.64);
  const [y2, setY2] = useState(1.0);
  const [durationMs, setDurationMs] = useState(420);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [replayKey, setReplayKey] = useState(0);

  const bezier = `cubic-bezier(${x1.toFixed(2)}, ${y1.toFixed(2)}, ${x2.toFixed(2)}, ${y2.toFixed(2)})`;

  const generatedCss = `.message-enter {
  animation: msg-pop-in ${reducedMotion ? "0.01ms" : `${durationMs}ms`} ${bezier} both;
}

.glow-card {
  /* Powered by CSS Houdini @property --wormhole-angle */
  border: 1.5px solid transparent;
  animation: wormhole-spin ${reducedMotion ? "0s" : "5s"} linear infinite;
}`;

  // SVG cubic bezier path in 160x120 box
  const px1 = 20 + x1 * 120;
  const py1 = 100 - y1 * 70;
  const px2 = 20 + x2 * 120;
  const py2 = 100 - y2 * 70;

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/50 px-4 py-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-indigo-500" />
          <span className="text-sm font-semibold">Tailwind & CSS Motion Studio</span>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
            <Switch checked={reducedMotion} onCheckedChange={setReducedMotion} />
            prefers-reduced-motion
          </label>
          <Button size="sm" onClick={() => setReplayKey((k) => k + 1)} className="h-7 text-xs">
            <Play className="h-3 w-3" />
            Replay Pop-In
          </Button>
        </div>
      </div>

      <div className="p-4 grid gap-4 lg:grid-cols-2">
        <div className="space-y-4 min-w-0">
          {/* Curve preview + Live Controls (uses @container so narrow lesson panes stack cleanly!) */}
          <div className="@container rounded-xl border border-border bg-background p-4">
            <div className="flex flex-col @md:flex-row gap-4 items-center">
              <svg viewBox="0 -34 160 168" className="w-40 h-36 shrink-0 overflow-hidden rounded-lg border border-border/50 bg-muted/20">
                <rect x="20" y="30" width="120" height="70" fill="none" stroke="currentColor" className="text-border" strokeDasharray="3 3" />
                <line x1="20" y1="100" x2={px1} y2={py1} stroke="#6366f1" strokeWidth="1.2" opacity="0.7" />
                <line x1="140" y1="30" x2={px2} y2={py2} stroke="#06b6d4" strokeWidth="1.2" opacity="0.7" />
                <path d={`M 20 100 C ${px1} ${py1}, ${px2} ${py2}, 140 30`} fill="none" stroke="#818cf8" strokeWidth="3" />
                <circle cx={px1} cy={py1} r="4.5" fill="#6366f1" />
                <circle cx={px2} cy={py2} r="4.5" fill="#06b6d4" />
              </svg>
              <div className="w-full min-w-0 flex-1 space-y-2.5 text-xs">
                <div>
                  <div className="flex flex-wrap justify-between gap-1 mb-1"><span>P1 X / Y (Overshoot)</span><span className="font-mono">{x1.toFixed(2)}, {y1.toFixed(2)}</span></div>
                  <Slider min={-0.3} max={1.8} step={0.05} value={[y1]} onValueChange={([v]) => setY1(v)} />
                </div>
                <div>
                  <div className="flex flex-wrap justify-between gap-1 mb-1"><span>P2 X / Y (Settle)</span><span className="font-mono">{x2.toFixed(2)}, {y2.toFixed(2)}</span></div>
                  <Slider min={0.1} max={1.3} step={0.05} value={[y2]} onValueChange={([v]) => setY2(v)} />
                </div>
                <div>
                  <div className="flex flex-wrap justify-between gap-1 mb-1"><span>Duration</span><span className="font-mono">{durationMs}ms</span></div>
                  <Slider min={150} max={900} step={30} value={[durationMs]} onValueChange={([v]) => setDurationMs(v)} />
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <Button size="sm" variant="outline" className="h-6 px-2 text-[10px]" onClick={() => { setX1(0.34); setY1(1.56); setX2(0.64); setY2(1); }}>Spring</Button>
                  <Button size="sm" variant="outline" className="h-6 px-2 text-[10px]" onClick={() => { setX1(0.22); setY1(1); setX2(0.36); setY2(1); }}>Snappy</Button>
                  <Button size="sm" variant="outline" className="h-6 px-2 text-[10px]" onClick={() => { setX1(0.4); setY1(0); setX2(0.2); setY2(1); }}>Smooth</Button>
                </div>
              </div>
            </div>
          </div>

          <CodeBlock code={generatedCss} language="css" filename="generated-motion.css" showLineNumbers={false} />
        </div>

        {/* Live Showcase */}
        <div className="space-y-3 min-w-0 rounded-xl border border-border bg-muted/30 p-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Live Preview</span>
              <Badge variant="emerald">{reducedMotion ? "Motion Frozen" : "60fps GPU"}</Badge>
            </div>

            <div
              key={replayKey}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm text-primary-foreground shadow-md max-w-[85%] ml-auto"
              style={{
                animation: reducedMotion ? "none" : `msg-pop-in ${durationMs}ms ${bezier} both`,
              }}
            >
              Spring physics make chat feel tactile and alive!
            </div>

            <div className={`rounded-xl p-4 ${reducedMotion ? "border border-primary bg-card" : "wormhole-border"}`}>
              <p className="text-xs font-semibold">CSS Houdini @property Rotating Border</p>
              <p className="text-[11px] text-muted-foreground mt-1">
                Zero JS intervals—the browser interpolates <code>--wormhole-angle</code> directly on the compositor thread.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border bg-background px-3.5 py-2.5">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>Maya is typing</span>
              <span className="flex gap-1">
                {[0, 1, 2].map((d) => (
                  <span
                    key={d}
                    className={`h-1.5 w-1.5 rounded-full bg-indigo-500 ${reducedMotion ? "" : "animate-typing-dot"}`}
                    style={{ animationDelay: `${d * 160}ms` }}
                  />
                ))}
              </span>
            </div>
            <div className="flex items-end gap-0.5 h-5">
              {[0.5, 0.9, 0.65, 1, 0.45, 0.8].map((h, i) => (
                <span
                  key={i}
                  className={`w-1 rounded-full bg-cyan-500 ${reducedMotion ? "" : "animate-waveform-bar"}`}
                  style={{ height: `${h * 100}%`, animationDelay: `${i * 120}ms` }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
