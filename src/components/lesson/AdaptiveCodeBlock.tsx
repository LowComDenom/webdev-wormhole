import { useState } from "react";
import { Columns2, Layers } from "lucide-react";
import {
  useStack,
  type BackendPath,
  type DatabasePath,
  type FrontendPath,
} from "@/context/StackContext";
import type { CodeVariant, StackDimension } from "@/data/types";
import { CodeBlock } from "./CodeBlock";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface AdaptiveCodeBlockProps {
  title: string;
  description?: string;
  dimension: StackDimension;
  variants: Record<string, CodeVariant>;
}

export function AdaptiveCodeBlock({
  title,
  description,
  dimension,
  variants,
}: AdaptiveCodeBlockProps) {
  const { stack, setFrontend, setBackend, setDatabase } = useStack();
  const [compareMode, setCompareMode] = useState(false);

  const keys = Object.keys(variants);
  const activeKey =
    dimension === "frontend"
      ? stack.frontend
      : dimension === "backend"
        ? stack.backend
        : stack.database;

  const secondaryKey = keys.find((k) => k !== activeKey) ?? keys[0];
  const [compareKey, setCompareKey] = useState(secondaryKey);

  const handleSelect = (val: string) => {
    if (dimension === "frontend") setFrontend(val as FrontendPath);
    else if (dimension === "backend") setBackend(val as BackendPath);
    else setDatabase(val as DatabasePath);
  };

  return (
    <div className="space-y-2.5 rounded-xl border border-border bg-card/60 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="text-sm font-semibold">{title}</h4>
            <Badge variant="indigo" className="gap-1">
              <Layers className="h-3 w-3" />
              {dimension === "frontend"
                ? "5 Frameworks"
                : dimension === "backend"
                  ? "2 Backend Paths"
                  : "3 DB Paths"}
            </Badge>
          </div>
          {description && (
            <p className="mt-1 text-xs text-muted-foreground">{description}</p>
          )}
        </div>

        <Button
          variant={compareMode ? "default" : "outline"}
          size="sm"
          onClick={() => setCompareMode((v) => !v)}
          className="h-7 text-xs"
        >
          <Columns2 className="h-3.5 w-3.5" />
          {compareMode ? "Single View" : "Compare Side-by-Side"}
        </Button>
      </div>

      {!compareMode ? (
        <Tabs value={activeKey} onValueChange={handleSelect}>
          <TabsList>
            {keys.map((key) => (
              <TabsTrigger key={key} value={key}>
                {variants[key].label}
              </TabsTrigger>
            ))}
          </TabsList>
          {keys.map((key) => (
            <TabsContent key={key} value={key}>
              <CodeBlock
                code={variants[key].code}
                language={variants[key].language}
                filename={variants[key].filename}
                caption={variants[key].note}
              />
            </TabsContent>
          ))}
        </Tabs>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          <div className="space-y-2 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-medium text-muted-foreground">Active:</span>
              <Badge variant="default">{variants[activeKey]?.label}</Badge>
            </div>
            <CodeBlock
              code={variants[activeKey].code}
              language={variants[activeKey].language}
              filename={variants[activeKey].filename}
            />
          </div>
          <div className="space-y-2 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-medium text-muted-foreground">Compare with:</span>
              {keys
                .filter((k) => k !== activeKey)
                .map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setCompareKey(k)}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-medium border transition-colors cursor-pointer ${
                      compareKey === k
                        ? "border-primary bg-primary/15 text-primary"
                        : "border-border bg-background text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {variants[k].label}
                  </button>
                ))}
            </div>
            <CodeBlock
              code={variants[compareKey === activeKey ? secondaryKey : compareKey].code}
              language={variants[compareKey === activeKey ? secondaryKey : compareKey].language}
              filename={variants[compareKey === activeKey ? secondaryKey : compareKey].filename}
            />
          </div>
        </div>
      )}
    </div>
  );
}
