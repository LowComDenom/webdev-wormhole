// Extracts has:image, has:audio, and from:@user filters and returns clean query text
export function parseSearchQuery(rawQuery: string) {
  let filterKind: "image" | "audio" | undefined, fromHandle: string | undefined;
  const text = rawQuery
    .replace(/\bhas:(image|img|audio|voice)\b/gi, (_, v: string) => { filterKind = v.toLowerCase().startsWith("im") ? "image" : "audio"; return ""; })
    .replace(/\bfrom:@?([a-z0-9_.-]+)\b/gi, (_, h: string) => { fromHandle = h.toLowerCase(); return ""; })
    .replace(/\s+/g, " ").trim();
  return { text, filterKind, fromHandle };
}

export function debounce<Args extends unknown[]>(fn: (...args: Args) => void, delayMs = 180) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return (...args: Args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), delayMs); };
}
