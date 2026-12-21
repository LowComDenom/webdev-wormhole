import { useState } from "react";
import { Highlight, themes } from "prism-react-renderer";
import { Check, Copy, FileCode2 } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { cn } from "@/lib/utils";
import { renderInlineText } from "./inlineText";

interface CodeBlockProps {
  code: string;
  language: string;
  filename?: string;
  caption?: string;
  showLineNumbers?: boolean;
  className?: string;
}

function normalizeLanguage(lang: string): string {
  const lower = lang.toLowerCase();
  if (lower === "svelte" || lower === "vue" || lower === "html") return "markup";
  if (lower === "prisma") return "graphql";
  if (lower === "jsonc") return "json";
  if (lower === "toml") return "yaml";
  return lower;
}

export function CodeBlock({
  code,
  language,
  filename,
  caption,
  showLineNumbers = true,
  className,
}: CodeBlockProps) {
  const { theme } = useTheme();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border border-border bg-card nebula-glass-sm",
        className
      )}
    >
      <div className="flex items-center justify-between border-b border-border bg-muted/55 px-3.5 py-2 text-xs">
        <div className="flex items-center gap-2 text-muted-foreground min-w-0">
          <FileCode2 className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span className="truncate font-mono font-medium text-foreground">
            {filename || language}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {!filename && (
            <span className="rounded-md bg-background/70 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground border border-border">
              {language}
            </span>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-[11px] font-medium text-foreground transition-colors hover:bg-accent cursor-pointer"
            aria-label="Copy code"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-500" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                Copy
              </>
            )}
          </button>
        </div>
      </div>

      <Highlight
        theme={theme === "dark" ? themes.nightOwl : themes.github}
        code={code.trimEnd()}
        language={normalizeLanguage(language)}
      >
        {({ className: hlClass, style, tokens, getLineProps, getTokenProps }) => (
          <pre
            className={cn(hlClass, "overflow-x-auto p-4 text-[12.5px] leading-relaxed font-mono nebula-well")}
            style={{
              ...style,
              backgroundColor: theme === "dark" ? "#070818" : "#f6f7fe",
              margin: 0,
            }}
          >
            {tokens.map((line, i) => (
              <div key={i} {...getLineProps({ line })} className="table-row">
                {showLineNumbers && (
                  <span className="table-cell select-none pr-4 text-right text-[11px] text-muted-foreground/50">
                    {i + 1}
                  </span>
                )}
                <span className="table-cell">
                  {line.map((token, key) => (
                    <span key={key} {...getTokenProps({ token })} />
                  ))}
                </span>
              </div>
            ))}
          </pre>
        )}
      </Highlight>

      {caption && (
        <div className="border-t border-border bg-muted/40 px-4 py-2 text-xs text-muted-foreground">
          {renderInlineText(caption)}
        </div>
      )}
    </div>
  );
}
