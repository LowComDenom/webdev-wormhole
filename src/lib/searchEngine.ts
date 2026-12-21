export type SearchAlgorithm = "substring" | "tfidf" | "bm25" | "hybrid";
export type MatchedField = "body" | "filename" | "image" | "audio" | "fuzzy";

export interface SearchableAttachment { id: string; kind: "image" | "audio"; filename: string; caption?: string; ocrText?: string; transcript?: string }
export interface SearchableMessage { id: string; conversationId: string; senderHandle: string; senderName: string; body: string; createdAt: number; attachments: SearchableAttachment[] }
export interface SearchWeights { body: number; filename: number; imageContent: number; audioTranscript: number; fuzzy: number; recencyDecay: number }
export interface SearchOptions { algorithm?: SearchAlgorithm; k1?: number; b?: number; maxEditDistance?: number; filterKind?: "all" | "image" | "audio"; fromHandle?: string; weights?: Partial<SearchWeights>; nowMs?: number }
export interface ScoreBreakdown { bodyScore: number; filenameScore: number; imageScore: number; audioScore: number; fuzzyScore: number; recencyBonus: number; totalScore: number }
export interface SearchResult { message: SearchableMessage; score: number; breakdown: ScoreBreakdown; matchedFields: MatchedField[]; matchedTerms: string[]; primarySnippet: string; primaryField: MatchedField }

export const DEFAULT_WEIGHTS: SearchWeights = { body: 1.0, filename: 1.35, imageContent: 1.5, audioTranscript: 1.45, fuzzy: 0.65, recencyDecay: 0.15 };

const STOP_WORDS = new Set(["a","an","the","and","or","of","to","in","on","for","with","at","by","is","are","was","were","be","been","this","that","it","as"]);
const FIELD_META = [
  ["body", "body", "body"],
  ["filename", "filename", "filename"],
  ["imageContent", "imageContent", "image"],
  ["audioTranscript", "audioTranscript", "audio"],
] as const;

export function tokenize(input: string, dropStopWords = true): string[] {
  const raw = input.toLowerCase().replace(/[_./\\:-]+/g, " ").replace(/[^a-z0-9@\s]+/g, " ").split(/\s+/).filter(Boolean);
  const filtered = dropStopWords ? raw.filter((t) => t.length > 1 && !STOP_WORDS.has(t)) : raw;
  return filtered.length > 0 ? filtered : raw;
}

export function damerauLevenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  const dp = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
    }
  }
  return dp[m][n];
}

export function parseSearchQuery(rawQuery: string): { text: string; filterKind?: "image" | "audio"; fromHandle?: string } {
  let filterKind: "image" | "audio" | undefined;
  let fromHandle: string | undefined;
  const text = rawQuery
    .replace(/\bhas:(image|img|audio|voice)\b/gi, (_, v: string) => { filterKind = v.toLowerCase().startsWith("im") ? "image" : "audio"; return ""; })
    .replace(/\bfrom:@?([a-z0-9_.-]+)\b/gi, (_, h: string) => { fromHandle = h.toLowerCase(); return ""; })
    .replace(/\s+/g, " ")
    .trim();
  return { text, filterKind, fromHandle };
}

function extractFields(msg: SearchableMessage) {
  return {
    body: msg.body,
    filename: msg.attachments.map((a) => a.filename).join(" "),
    imageContent: msg.attachments.filter((a) => a.kind === "image").flatMap((a) => [a.caption, a.ocrText]).filter(Boolean).join(" "),
    audioTranscript: msg.attachments.filter((a) => a.kind === "audio").map((a) => a.transcript).filter(Boolean).join(" "),
  };
}

function extractSnippet(text: string, terms: string[], maxLen = 130): string {
  if (!text) return "";
  const lower = text.toLowerCase();
  const matchIdx = terms.reduce((best, t) => { const i = lower.indexOf(t); return i !== -1 && (best === -1 || i < best) ? i : best; }, -1);
  if (matchIdx === -1) return text.length > maxLen ? `${text.slice(0, maxLen).trim()}...` : text;
  const start = Math.max(0, matchIdx - 38), end = Math.min(text.length, matchIdx + maxLen - 38);
  return `${start > 0 ? "..." : ""}${text.slice(start, end).trim()}${end < text.length ? "..." : ""}`;
}

export function searchMessages(messages: SearchableMessage[], rawQuery: string, options: SearchOptions = {}): SearchResult[] {
  const parsed = parseSearchQuery(rawQuery);
  const { algorithm = "hybrid", k1 = 1.2, b = 0.75, maxEditDistance = 2, nowMs = Date.now() } = options;
  const weights: SearchWeights = { ...DEFAULT_WEIGHTS, ...options.weights };
  const filterKind = options.filterKind && options.filterKind !== "all" ? options.filterKind : parsed.filterKind;
  const fromHandle = (options.fromHandle || parsed.fromHandle)?.replace(/^@/, "").toLowerCase();

  const candidates = messages.filter((m) =>
    (!filterKind || m.attachments.some((a) => a.kind === filterKind)) &&
    (!fromHandle || m.senderHandle.toLowerCase() === fromHandle)
  );

  const queryTerms = tokenize(parsed.text);
  if (!queryTerms.length) {
    if (!filterKind && !fromHandle) return [];
    return [...candidates].sort((a, z) => z.createdAt - a.createdAt).map((message) => ({
      message, score: 1,
      breakdown: { bodyScore: 0, filenameScore: 0, imageScore: 0, audioScore: 0, fuzzyScore: 0, recencyBonus: 1, totalScore: 1 },
      matchedFields: [], matchedTerms: [], primaryField: "body",
      primarySnippet: message.body || message.attachments.map((a) => a.filename).join(", "),
    }));
  }

  const docs = candidates.map((message) => {
    const raw = extractFields(message);
    return {
      message, raw,
      tokens: { body: tokenize(raw.body), filename: tokenize(raw.filename, false), imageContent: tokenize(raw.imageContent), audioTranscript: tokenize(raw.audioTranscript) },
    };
  });

  const totalDocs = docs.length;
  const avgLens = Object.fromEntries(FIELD_META.map(([f]) => {
    const nonEmpty = docs.filter((d) => d.tokens[f].length > 0);
    return [f, nonEmpty.length ? nonEmpty.reduce((s, d) => s + d.tokens[f].length, 0) / nonEmpty.length : 1];
  })) as Record<keyof ReturnType<typeof extractFields>, number>;

  const dfMaps = Object.fromEntries(FIELD_META.map(([f]) => [
    f,
    new Map(queryTerms.map((term) => [term, docs.filter((d) => d.tokens[f].some((tok) => tok === term || tok.startsWith(term))).length])),
  ])) as Record<keyof ReturnType<typeof extractFields>, Map<string, number>>;

  const lowerQuery = parsed.text.toLowerCase();
  const results: SearchResult[] = [];

  for (const doc of docs) {
    const scores = { body: 0, filename: 0, image: 0, audio: 0, fuzzy: 0 };
    const matchedFields = new Set<MatchedField>();
    const matchedTerms = new Set<string>();

    if (algorithm === "substring") {
      for (const [f, wKey, label] of FIELD_META) {
        if (doc.raw[f].toLowerCase().includes(lowerQuery)) { scores[label] = weights[wKey]; matchedFields.add(label); }
      }
      if (matchedFields.size) queryTerms.forEach((t) => matchedTerms.add(t));
    } else {
      for (const [f, wKey, label] of FIELD_META) {
        const toks = doc.tokens[f];
        if (!toks.length) continue;
        let fieldTotal = 0;
        for (const term of queryTerms) {
          const tf = toks.reduce((s, tok) => s + (tok === term ? 1 : term.length >= 3 && tok.startsWith(term) ? 0.7 : 0), 0);
          if (tf <= 0) continue;
          matchedFields.add(label);
          matchedTerms.add(term);
          const df = dfMaps[f].get(term) ?? 1;
          fieldTotal += algorithm === "tfidf"
            ? (tf / toks.length) * (Math.log((totalDocs + 1) / (df + 1)) + 1) * 4
            : Math.log(1 + (totalDocs - df + 0.5) / (df + 0.5)) * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + b * (toks.length / Math.max(avgLens[f], 1)))));
        }
        scores[label] = fieldTotal * weights[wKey];
      }

      if (algorithm === "hybrid") {
        const allToks = new Set([...doc.tokens.body, ...doc.tokens.filename, ...doc.tokens.imageContent, ...doc.tokens.audioTranscript]);
        for (const term of queryTerms) {
          if (matchedTerms.has(term) || term.length < 4) continue;
          let bestDist = maxEditDistance + 1, bestTok = "";
          for (const cand of allToks) {
            if (Math.abs(cand.length - term.length) > maxEditDistance) continue;
            const d = damerauLevenshtein(term, cand);
            if (d > 0 && d <= maxEditDistance && d < bestDist) { bestDist = d; bestTok = cand; }
          }
          if (bestTok) {
            scores.fuzzy += (1 - bestDist / Math.max(term.length, bestTok.length)) * 1.15 * weights.fuzzy;
            matchedFields.add("fuzzy");
            matchedTerms.add(bestTok);
          }
        }
      }
    }

    const baseTotal = scores.body + scores.filename + scores.image + scores.audio + scores.fuzzy;
    if (baseTotal <= 0) continue;
    const ageDays = Math.max(0, (nowMs - doc.message.createdAt) / 86_400_000);
    const recencyBonus = algorithm === "hybrid" ? Math.exp(-ageDays / 14) * weights.recencyDecay : 0;
    const totalScore = baseTotal + recencyBonus;
    const rankedFields = FIELD_META.map(([f, , label]) => ({ field: label as MatchedField, score: scores[label], text: doc.raw[f] })).sort((a, z) => z.score - a.score);
    const best = rankedFields[0].score > 0 ? rankedFields[0] : { field: "body" as MatchedField, text: doc.raw.body };
    const r = (n: number) => Number(n.toFixed(3));

    results.push({
      message: doc.message, score: totalScore,
      breakdown: { bodyScore: r(scores.body), filenameScore: r(scores.filename), imageScore: r(scores.image), audioScore: r(scores.audio), fuzzyScore: r(scores.fuzzy), recencyBonus: r(recencyBonus), totalScore: r(totalScore) },
      matchedFields: [...matchedFields], matchedTerms: [...matchedTerms],
      primaryField: best.field, primarySnippet: extractSnippet(best.text || doc.raw.body, matchedTerms.size ? [...matchedTerms] : queryTerms),
    });
  }

  return results.sort((a, z) => z.score - a.score || z.message.createdAt - a.message.createdAt);
}

export function highlightSegments(text: string, terms: string[]): Array<{ text: string; match: boolean }> {
  const escaped = [...new Set(terms.filter(Boolean))].sort((a, z) => z.length - a.length).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!text || !escaped.length) return [{ text, match: false }];
  return text.split(new RegExp(`(${escaped.join("|")})`, "gi")).filter(Boolean).map((part) => ({
    text: part, match: escaped.some((e) => new RegExp(`^${e}$`, "i").test(part)),
  }));
}
