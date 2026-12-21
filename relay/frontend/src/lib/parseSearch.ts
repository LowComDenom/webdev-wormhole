// Extracts structured filters (has:image, has:audio, from:@user) and returns clean remaining query text
export function parseSearchQuery(rawQuery: string) {
  let filterKind: "image" | "audio" | undefined;
  let fromHandle: string | undefined;

  const text = rawQuery
    .replace(/\bhas:(image|img|audio|voice)\b/gi, (_, val: string) => {
      filterKind = val.toLowerCase().startsWith("im") ? "image" : "audio";
      return "";
    })
    .replace(/\bfrom:@?([a-z0-9_.-]+)\b/gi, (_, handle: string) => {
      fromHandle = handle.toLowerCase();
      return "";
    })
    .replace(/\s+/g, " ")
    .trim();

  return { text, filterKind, fromHandle };
}

// Generic debounce helper: waits delayMs after the last call before firing
export function debounce<Args extends unknown[]>(
  fn: (...args: Args) => void,
  delayMs = 180
): (...args: Args) => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return (...args: Args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delayMs);
  };
}
