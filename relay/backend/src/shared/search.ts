import type { MessageDTO } from "./types";

const STOP_WORDS = new Set(["a", "an", "the", "and", "or", "of", "to", "in", "on", "for", "with", "is", "are", "was", "were"]);
const FIELDS = ["body", "filename", "image", "audio"] as const;
const WEIGHTS = { body: 1.0, filename: 1.35, image: 1.5, audio: 1.45 };

export function tokenize(input: string, dropStopWords = true): string[] {
  const raw = input.toLowerCase().replace(/[_./\\:-]+/g, " ").replace(/[^a-z0-9@\s]+/g, " ").split(/\s+/).filter(Boolean);
  if (!dropStopWords) return raw;
  const filtered = raw.filter((t) => t.length > 1 && !STOP_WORDS.has(t));
  return filtered.length > 0 ? filtered : raw;
}

export function damerauLevenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i]![j] = Math.min(dp[i - 1]![j]! + 1, dp[i]![j - 1]! + 1, dp[i - 1]![j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i]![j] = Math.min(dp[i]![j]!, dp[i - 2]![j - 2]! + 1);
      }
    }
  }
  return dp[m]![n]!;
}

export function parseSearchQuery(rawQuery: string) {
  let filterKind: "image" | "audio" | undefined, fromHandle: string | undefined;
  const text = rawQuery
    .replace(/\bhas:(image|img|audio|voice)\b/gi, (_, v: string) => { filterKind = v.toLowerCase().startsWith("im") ? "image" : "audio"; return ""; })
    .replace(/\bfrom:@?([a-z0-9_.-]+)\b/gi, (_, h: string) => { fromHandle = h.toLowerCase(); return ""; })
    .replace(/\s+/g, " ").trim();
  return { text, filterKind, fromHandle };
}

function bm25(tf: number, docLen: number, avgLen: number, df: number, total: number, k1 = 1.2, b = 0.75) {
  return tf <= 0 ? 0 : Math.log(1 + (total - df + 0.5) / (df + 0.5)) * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + b * (docLen / Math.max(avgLen, 1)))));
}

export interface RankedSearchHit {
  message: MessageDTO; score: number; matchedFields: Array<"body" | "filename" | "image" | "audio" | "fuzzy">;
}

export function rankConversationMessages(messages: MessageDTO[], rawQuery: string): RankedSearchHit[] {
  const { text, filterKind, fromHandle } = parseSearchQuery(rawQuery);
  const candidates = messages.filter((m) => (!filterKind || m.attachments.some((a) => a.kind === filterKind)) && (!fromHandle || m.senderHandle.toLowerCase() === fromHandle));
  const terms = tokenize(text);
  if (!terms.length) return filterKind || fromHandle ? candidates.map((message) => ({ message, score: 1, matchedFields: [] })) : [];

  const docs = candidates.map((m) => ({
    message: m,
    body: tokenize(m.body),
    filename: tokenize(m.attachments.map((a) => a.filename).join(" "), false),
    image: tokenize(m.attachments.filter((a) => a.kind === "image").map((a) => `${a.caption ?? ""} ${a.ocrText ?? ""}`).join(" ")),
    audio: tokenize(m.attachments.filter((a) => a.kind === "audio").map((a) => a.transcript ?? "").join(" ")),
  }));

  const avgLen = Object.fromEntries(FIELDS.map((k) => {
    const ne = docs.filter((d) => d[k].length > 0);
    return [k, ne.length ? ne.reduce((s, d) => s + d[k].length, 0) / ne.length : 1];
  })) as Record<(typeof FIELDS)[number], number>;

  const hits: RankedSearchHit[] = [];
  for (const doc of docs) {
    let score = 0;
    const matchedFields = new Set<RankedSearchHit["matchedFields"][number]>();
    const matchedTerms = new Set<string>();

    for (const key of FIELDS) {
      const toks = doc[key];
      if (!toks.length) continue;
      for (const term of terms) {
        const tf = toks.reduce((s, t) => s + (t === term ? 1 : term.length >= 3 && t.startsWith(term) ? 0.7 : 0), 0);
        if (tf > 0) {
          const df = docs.filter((d) => d[key].some((t) => t === term || t.startsWith(term))).length;
          score += bm25(tf, toks.length, avgLen[key], df, docs.length) * WEIGHTS[key];
          matchedFields.add(key); matchedTerms.add(term);
        }
      }
    }

    const vocab = new Set([...doc.body, ...doc.filename, ...doc.image, ...doc.audio]);
    for (const term of terms) {
      if (matchedTerms.has(term) || term.length < 4) continue;
      for (const cand of vocab) {
        if (Math.abs(cand.length - term.length) > 2) continue;
        const d = damerauLevenshtein(term, cand);
        if (d > 0 && d <= 2) { score += (1 - d / Math.max(term.length, cand.length)) * 0.75; matchedFields.add("fuzzy"); break; }
      }
    }

    if (score > 0) {
      const ageDays = Math.max(0, (Date.now() / 1000 - doc.message.createdAt) / 86400);
      hits.push({ message: doc.message, score: Number((score + Math.exp(-ageDays / 14) * 0.15).toFixed(3)), matchedFields: [...matchedFields] });
    }
  }
  return hits.sort((a, b) => b.score - a.score);
}
