import { useState } from "react";
import { Columns2 } from "lucide-react";
import { useStack, type StackSelection } from "@/context/StackContext";
import type { CodeVariant, StackDimension } from "@/data/types";
import { CodeBlock } from "./CodeBlock";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function AdaptiveCodeBlock({ title, description, dimension, variants, stackOverride }: {
  title: string; description?: string; dimension: StackDimension; variants: Record<string, CodeVariant>; stackOverride?: StackSelection;
}) {
  const { stack: currentStack } = useStack();
  const stack = stackOverride ?? currentStack;
  const [compareMode, setCompareMode] = useState(false);
  const keys = Object.keys(variants);
  const activeKey = dimension === "frontend"
    ? stack.frontend
    : dimension === "backend"
      ? stack.backend
      : dimension === "database"
        ? stack.database
        : dimension === "packageManager"
          ? stack.packageManager
          : stack.shell;
  const activeVariant = variants[activeKey] ?? variants[keys[0]];
  const secondaryKey = keys.find((k) => k !== activeKey) ?? keys[0];
  const [compareKey, setCompareKey] = useState(secondaryKey);
  const effectiveCompare = compareKey === activeKey ? secondaryKey : compareKey;

  return (
    <div className="space-y-2.5 rounded-2xl border border-border bg-card nebula-glass-sm p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-sm font-semibold">{title}</h4>
            <Badge variant="default" className="text-[10.5px]">{activeVariant.label}</Badge>
          </div>
          {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
        {keys.length > 1 && (
          <Button variant={compareMode ? "default" : "outline"} size="sm" onClick={() => setCompareMode((v) => !v)} className="h-7 text-xs">
            <Columns2 className="h-3.5 w-3.5" />{compareMode ? "Single View" : "Compare Side-by-Side"}
          </Button>
        )}
      </div>

      {!compareMode ? (
        <CodeBlock code={activeVariant.code} language={activeVariant.language} filename={activeVariant.filename} caption={activeVariant.note} />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          <div className="space-y-2 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-medium text-muted-foreground">Active:</span>
              <Badge variant="default">{activeVariant.label}</Badge>
            </div>
            <CodeBlock code={activeVariant.code} language={activeVariant.language} filename={activeVariant.filename} />
          </div>
          <div className="space-y-2 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-medium text-muted-foreground">Compare with:</span>
              {keys.filter((k) => k !== activeKey).map((k) => (
                <button key={k} type="button" onClick={() => setCompareKey(k)} className={`rounded-md px-2 py-0.5 text-[11px] font-medium border transition-colors cursor-pointer ${effectiveCompare === k ? "border-primary bg-primary/15 text-primary" : "border-border bg-background text-muted-foreground hover:text-foreground"}`}>
                  {variants[k].label}
                </button>
              ))}
            </div>
            <CodeBlock code={variants[effectiveCompare].code} language={variants[effectiveCompare].language} filename={variants[effectiveCompare].filename} />
          </div>
        </div>
      )}
    </div>
  );
}
