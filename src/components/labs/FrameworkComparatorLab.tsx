import { useState } from "react";
import { LayoutTemplate, MessageSquarePlus, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface FrameworkSpec {
  id: string;
  name: string;
  model: string;
  stateSyntax: string;
  derivedSyntax: string;
  domNodesTouched: string;
  accent: string;
}

const FRAMEWORKS: FrameworkSpec[] = [
  {
    id: "react",
    name: "React 19",
    model: "Compiler + Fiber / Actions / <ViewTransition>",
    stateSyntax: "const [msgs, setMsgs] = useState([])",
    derivedSyntax: "useOptimistic() / useTransition()",
    domNodesTouched: "Compiler memoizes subtrees -> reconciles changed <li>",
    accent: "#06b6d4",
  },
  {
    id: "svelte",
    name: "Svelte 5",
    model: "Compiled Runes + Plain Fn Components",
    stateSyntax: "let msgs = $state([])",
    derivedSyntax: "let count = $derived(msgs.length)",
    domNodesTouched: "Directly updates exact text node (no VDOM diff)",
    accent: "#f97316",
  },
  {
    id: "solid",
    name: "SolidJS 2",
    model: "Fine-Grained Async Signal Graph",
    stateSyntax: "const [msgs, setMsgs] = createSignal([])",
    derivedSyntax: "createMemo(async () => fetchStats())",
    domNodesTouched: "Async-aware signal graph mutates DOM with zero VDOM",
    accent: "#3b82f6",
  },
  {
    id: "vue",
    name: "Vue 3.6",
    model: "Alien Signals + Opt-In Vapor Mode",
    stateSyntax: "const msgs = ref([])",
    derivedSyntax: "const count = computed(() => msgs.value.length)",
    domNodesTouched: "Vapor Mode compiles straight to fine-grained DOM ops",
    accent: "#10b981",
  },
  {
    id: "angular",
    name: "Angular 22",
    model: "Zoneless + Default OnPush + Signal Forms",
    stateSyntax: "msgs = signal([]); f = form(model)",
    derivedSyntax: "httpResource(() => '/api/stats')",
    domNodesTouched: "Updates only signal-bound views without Zone.js",
    accent: "#ec4899",
  },
  {
    id: "gpui",
    name: "GPUI (Rust)",
    model: "GPU-Accelerated Entity / Render Tree (120fps)",
    stateSyntax: "Entity<ThreadView> via cx.new(|cx| ...)",
    derivedSyntax: "cx.spawn() + cx.notify() on state update",
    domNodesTouched: "No DOM — batches GPU quads & glyphs directly on Metal/Vulkan/DX",
    accent: "#f59e0b",
  },
];

export function FrameworkComparatorLab() {
  const [pulse, setPulse] = useState(0);
  const [msgCount, setMsgCount] = useState(4);

  const fireEvent = () => {
    setMsgCount((c) => c + 1);
    setPulse((p) => p + 1);
  };

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/50 px-4 py-3">
        <div className="flex items-center gap-2">
          <LayoutTemplate className="h-4 w-4 text-indigo-500" />
          <span className="text-sm font-semibold">6-Framework UI Reactivity Comparator</span>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="indigo">Messages: {msgCount}</Badge>
          <Button size="sm" onClick={fireEvent} className="h-7 text-xs">
            <MessageSquarePlus className="h-3.5 w-3.5" />
            Emit New Message
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setMsgCount(4)}
            className="h-7 text-xs"
          >
            <RefreshCw className="h-3 w-3" />
          </Button>
        </div>
      </div>

      <div className="p-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {FRAMEWORKS.map((fw) => (
          <div
            key={`${fw.id}-${pulse}`}
            className="rounded-xl border border-border bg-background p-3.5 space-y-2 animate-msg-pop"
            style={{ borderTopColor: fw.accent, borderTopWidth: 3 }}
          >
            <div className="flex items-center justify-between">
              <span className="font-semibold text-sm">{fw.name}</span>
              <span
                className="rounded px-1.5 py-0.5 text-[10px] font-mono"
                style={{ backgroundColor: `${fw.accent}20`, color: fw.accent }}
              >
                {msgCount} msgs
              </span>
            </div>
            <p className="text-[11px] font-medium text-muted-foreground">{fw.model}</p>
            <code className="block rounded bg-muted/70 px-2 py-1 font-mono text-[10.5px] break-all">
              {fw.stateSyntax}
            </code>
            <code className="block rounded bg-muted/70 px-2 py-1 font-mono text-[10.5px] break-all">
              {fw.derivedSyntax}
            </code>
            <p className="text-[11px] text-muted-foreground pt-1 leading-snug">
              <span className="font-semibold text-foreground">Update path: </span>
              {fw.domNodesTouched}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
