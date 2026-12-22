import type { ReactNode } from "react";

/**
 * Safely renders inline `code`, **bold** (including nested **`code`**), and *italic*
 * markers from curriculum text into semantic React elements without dangerouslySetInnerHTML.
 */
export function renderInlineText(text: string): ReactNode[] {
  // Match bold code spans (**`...`**) first so '*' inside code like **`RETURNING *`** or **`VITE_*`** never breaks bold parsing
  const pattern = /(\*\*`[^`]+`\*\*|\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  const parts = text.split(pattern);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-foreground">
          {renderInlineText(part.slice(2, -2))}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="inline-block max-w-full rounded border border-border bg-muted/80 px-1 py-px font-mono text-[0.84em] leading-snug text-foreground break-words align-baseline"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return part;
  });
}
