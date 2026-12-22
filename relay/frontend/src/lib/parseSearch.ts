// Extracts inline search operators (has:image, has:audio, from:@user) and returns clean query text for BM25
export function parseSearchQuery(rawQuery: string) {
  let filterKind: "image" | "audio" | undefined;
  let fromHandle: string | undefined;

  const text = rawQuery
    // 1) Strip `has:image` / `has:audio` operators into a structured attachment filter
    .replace(/\bhas:(image|img|audio|voice)\b/gi, (_, v: string) => {
      filterKind = v.toLowerCase().startsWith("im") ? "image" : "audio";
      return "";
    })
    // 2) Strip `from:@handle` into a lowercase sender handle filter
    .replace(/\bfrom:@?([a-z0-9_.-]+)\b/gi, (_, h: string) => {
      fromHandle = h.toLowerCase();
      return "";
    })
    // 3) Collapse leftover whitespace so BM25 receives only clean keyword terms
    .replace(/\s+/g, " ")
    .trim();

  return { text, filterKind, fromHandle };
}

// Generic debounce helper: waits `delayMs` after the final keystroke before firing a network search
export function debounce<Args extends unknown[]>(fn: (...args: Args) => void, delayMs = 180) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return (...args: Args) => {
    clearTimeout(timer); // Cancel any pending search from earlier keystrokes
    timer = setTimeout(() => fn(...args), delayMs);
  };
}
