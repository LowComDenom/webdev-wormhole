import type { MessageDTO } from "./types";

const STOP_WORDS = new Set([
  "a", "an", "the", "and", "or", "of", "to", "in", "on", "for", "with", "is", "are", "was", "were",
]);

export function tokenize(input: string, dropStopWords = true): string[] {
  const cleaned = input
    .toLowerCase()
    .replace(/[_./\\:-]+/g, " ")
    .replace(/[^a-z0-9@\s]+/g, " ");
  const raw = cleaned.split(/\s+/).filter(Boolean);
  if (!dropStopWords) return raw;
  const filtered = raw.filter((t) => t.length > 1 && !STOP_WORDS.has(t));
  return filtered.length > 0 ? filtered : raw;
}

export function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i]![0] = i;
  for (let j = 0; j <= n; j++) dp[0]![j] = j;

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

function bm25(tf: number, docLen: number, avgLen: number, df: number, total: number, k1 = 1.2, b = 0.75) {
  if (tf <= 0) return 0;
  const idf = Math.log(1 + (total - df + 0.5) / (df + 0.5));
  const norm = 1 - b + b * (docLen / Math.max(avgLen, 1));
  return idf * ((tf * (k1 + 1)) / (tf + k1 * norm));
}

export interface RankedSearchHit {
  message: MessageDTO;
  score: number;
  matchedFields: Array<"body" | "filename" | "image" | "audio" | "fuzzy">;
}

// Hybrid multi-field BM25 + Damerau-Levenshtein ranker across message text & attachment content
export function rankConversationMessages(messages: MessageDTO[], rawQuery: string): RankedSearchHit[] {
  const { text, filterKind, fromHandle } = parseSearchQuery(rawQuery);
  const candidates = messages.filter((m) => {
    if (filterKind && !m.attachments.some((a) => a.kind === filterKind)) return false;
    if (fromHandle && m.senderHandle.toLowerCase() !== fromHandle) return false;
    return true;
  });

  const terms = tokenize(text);
  if (terms.length === 0) {
    return filterKind || fromHandle
      ? candidates.map((message) => ({ message, score: 1, matchedFields: [] }))
      : [];
  }

  const docs = candidates.map((m) => {
    const filenames = m.attachments.map((a) => a.filename).join(" ");
    const imgText = m.attachments
      .filter((a) => a.kind === "image")
      .map((a) => `${a.caption ?? ""} ${a.ocrText ?? ""}`)
      .join(" ");
    const audioText = m.attachments
      .filter((a) => a.kind === "audio")
      .map((a) => a.transcript ?? "")
      .join(" ");
    return {
      message: m,
      body: tokenize(m.body),
      filename: tokenize(filenames, false),
      image: tokenize(imgText),
      audio: tokenize(audioText),
    };
  });

  const total = docs.length;
  const avg = (key: "body" | "filename" | "image" | "audio") => {
    const nonEmpty = docs.filter((d) => d[key].length > 0);
    return nonEmpty.length ? nonEmpty.reduce((s, d) => s + d[key].length, 0) / nonEmpty.length : 1;
  };
  const avgLen = { body: avg("body"), filename: avg("filename"), image: avg("image"), audio: avg("audio") };
  const weights = { body: 1.0, filename: 1.35, image: 1.5, audio: 1.45 };

  const hits: RankedSearchHit[] = [];
  for (const doc of docs) {
    let score = 0;
    const matchedFields = new Set<"body" | "filename" | "image" | "audio" | "fuzzy">();
    const matchedTerms = new Set<string>();

    for (const key of ["body", "filename", "image", "audio"] as const) {
      const toks = doc[key];
      if (!toks.length) continue;
      for (const term of terms) {
        let tf = 0;
        for (const tok of toks) {
          if (tok === term) tf += 1;
          else if (term.length >= 3 && tok.startsWith(term)) tf += 0.7;
        }
        if (tf > 0) {
          const df = docs.filter((d) => d[key].some((t) => t === term || t.startsWith(term))).length;
          score += bm25(tf, toks.length, avgLen[key], df, total) * weights[key];
          matchedFields.add(key);
          matchedTerms.add(term);
        }
      }
    }

    // Fuzzy fallback for typos (edit distance <= 2)
    const vocab = new Set([...doc.body, ...doc.filename, ...doc.image, ...doc.audio]);
    for (const term of terms) {
      if (matchedTerms.has(term) || term.length < 4) continue;
      for (const candidate of vocab) {
        if (Math.abs(candidate.length - term.length) > 2) continue;
        const d = damerauLevenshtein(term, candidate);
        if (d > 0 && d <= 2) {
          score += (1 - d / Math.max(term.length, candidate.length)) * 0.75;
          matchedFields.add("fuzzy");
          break;
        }
      }
    }

    if (score > 0) {
      const ageDays = Math.max(0, (Date.now() / 1000 - doc.message.createdAt) / 86400);
      score += Math.exp(-ageDays / 14) * 0.15;
      hits.push({
        message: doc.message,
        score: Number(score.toFixed(3)),
        matchedFields: Array.from(matchedFields),
      });
    }
  }

  return hits.sort((a, b) => b.score - a.score);
}
