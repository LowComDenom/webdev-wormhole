export type SearchAlgorithm = "substring" | "tfidf" | "bm25" | "hybrid";

export interface SearchableAttachment {
  id: string;
  kind: "image" | "audio";
  filename: string;
  caption?: string;
  ocrText?: string;
  transcript?: string;
}

export interface SearchableMessage {
  id: string;
  conversationId: string;
  senderHandle: string;
  senderName: string;
  body: string;
  createdAt: number;
  attachments: SearchableAttachment[];
}

export interface SearchWeights {
  body: number;
  filename: number;
  imageContent: number;
  audioTranscript: number;
  fuzzy: number;
  recencyDecay: number;
}

export interface SearchOptions {
  algorithm?: SearchAlgorithm;
  k1?: number;
  b?: number;
  maxEditDistance?: number;
  filterKind?: "all" | "image" | "audio";
  fromHandle?: string;
  weights?: Partial<SearchWeights>;
  nowMs?: number;
}

export interface ScoreBreakdown {
  bodyScore: number;
  filenameScore: number;
  imageScore: number;
  audioScore: number;
  fuzzyScore: number;
  recencyBonus: number;
  totalScore: number;
}

export type MatchedField = "body" | "filename" | "image" | "audio" | "fuzzy";

export interface SearchResult {
  message: SearchableMessage;
  score: number;
  breakdown: ScoreBreakdown;
  matchedFields: MatchedField[];
  matchedTerms: string[];
  primarySnippet: string;
  primaryField: MatchedField;
}

export const DEFAULT_WEIGHTS: SearchWeights = {
  body: 1.0,
  filename: 1.35,
  imageContent: 1.5,
  audioTranscript: 1.45,
  fuzzy: 0.65,
  recencyDecay: 0.15,
};

const STOP_WORDS = new Set([
  "a", "an", "the", "and", "or", "of", "to", "in", "on", "for", "with", "at",
  "by", "is", "are", "was", "were", "be", "been", "this", "that", "it", "as",
]);

export function tokenize(input: string, dropStopWords = true): string[] {
  const cleaned = input
    .toLowerCase()
    .replace(/[_./\\:-]+/g, " ")
    .replace(/[^a-z0-9@\s]+/g, " ");
  const raw = cleaned.split(/\s+/).filter(Boolean);
  const filtered = dropStopWords ? raw.filter((t) => t.length > 1 && !STOP_WORDS.has(t)) : raw;
  return filtered.length > 0 ? filtered : raw;
}

export function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[m][n];
}

interface ExtractedFields {
  body: string;
  filename: string;
  imageContent: string;
  audioTranscript: string;
}

function extractFields(msg: SearchableMessage): ExtractedFields {
  const filenames: string[] = [];
  const images: string[] = [];
  const audio: string[] = [];

  for (const att of msg.attachments) {
    filenames.push(att.filename);
    if (att.kind === "image") {
      if (att.caption) images.push(att.caption);
      if (att.ocrText) images.push(att.ocrText);
    } else if (att.kind === "audio") {
      if (att.transcript) audio.push(att.transcript);
    }
  }

  return {
    body: msg.body,
    filename: filenames.join(" "),
    imageContent: images.join(" "),
    audioTranscript: audio.join(" "),
  };
}

function bm25TermScore(
  tf: number,
  docLen: number,
  avgLen: number,
  df: number,
  totalDocs: number,
  k1: number,
  b: number
): number {
  if (tf <= 0) return 0;
  const idf = Math.log(1 + (totalDocs - df + 0.5) / (df + 0.5));
  const denom = tf + k1 * (1 - b + b * (docLen / Math.max(avgLen, 1)));
  return idf * ((tf * (k1 + 1)) / denom);
}

function tfidfTermScore(tf: number, docLen: number, df: number, totalDocs: number): number {
  if (tf <= 0 || docLen <= 0) return 0;
  const normalizedTf = tf / docLen;
  const idf = Math.log((totalDocs + 1) / (df + 1)) + 1;
  return normalizedTf * idf * 4;
}

function extractSnippet(text: string, terms: string[], maxLen = 130): string {
  if (!text) return "";
  const lower = text.toLowerCase();
  let matchIdx = -1;
  for (const term of terms) {
    const idx = lower.indexOf(term);
    if (idx !== -1 && (matchIdx === -1 || idx < matchIdx)) {
      matchIdx = idx;
    }
  }
  if (matchIdx === -1) {
    return text.length > maxLen ? `${text.slice(0, maxLen).trim()}...` : text;
  }
  const start = Math.max(0, matchIdx - 38);
  const end = Math.min(text.length, matchIdx + maxLen - 38);
  const prefix = start > 0 ? "..." : "";
  const suffix = end < text.length ? "..." : "";
  return `${prefix}${text.slice(start, end).trim()}${suffix}`;
}

export function parseSearchQuery(rawQuery: string): {
  text: string;
  filterKind?: "image" | "audio";
  fromHandle?: string;
} {
  let text = rawQuery;
  let filterKind: "image" | "audio" | undefined;
  let fromHandle: string | undefined;

  text = text.replace(/\bhas:(image|img|audio|voice)\b/gi, (_, val: string) => {
    filterKind = val.toLowerCase().startsWith("im") ? "image" : "audio";
    return "";
  });

  text = text.replace(/\bfrom:@?([a-z0-9_.-]+)\b/gi, (_, handle: string) => {
    fromHandle = handle.toLowerCase();
    return "";
  });

  return { text: text.replace(/\s+/g, " ").trim(), filterKind, fromHandle };
}

export function searchMessages(
  messages: SearchableMessage[],
  rawQuery: string,
  options: SearchOptions = {}
): SearchResult[] {
  const parsed = parseSearchQuery(rawQuery);
  const algorithm = options.algorithm ?? "hybrid";
  const k1 = options.k1 ?? 1.2;
  const b = options.b ?? 0.75;
  const maxEditDistance = options.maxEditDistance ?? 2;
  const weights: SearchWeights = { ...DEFAULT_WEIGHTS, ...options.weights };
  const nowMs = options.nowMs ?? Date.now();

  const filterKind =
    options.filterKind && options.filterKind !== "all"
      ? options.filterKind
      : parsed.filterKind;
  const fromHandle = (options.fromHandle || parsed.fromHandle)?.replace(/^@/, "").toLowerCase();

  const candidates = messages.filter((msg) => {
    if (filterKind === "image" && !msg.attachments.some((a) => a.kind === "image")) {
      return false;
    }
    if (filterKind === "audio" && !msg.attachments.some((a) => a.kind === "audio")) {
      return false;
    }
    if (fromHandle && msg.senderHandle.toLowerCase() !== fromHandle) {
      return false;
    }
    return true;
  });

  const queryTerms = tokenize(parsed.text);
  if (queryTerms.length === 0) {
    if (!filterKind && !fromHandle) return [];
    return candidates
      .sort((a, bMsg) => bMsg.createdAt - a.createdAt)
      .map((message) => ({
        message,
        score: 1,
        breakdown: {
          bodyScore: 0,
          filenameScore: 0,
          imageScore: 0,
          audioScore: 0,
          fuzzyScore: 0,
          recencyBonus: 1,
          totalScore: 1,
        },
        matchedFields: [],
        matchedTerms: [],
        primarySnippet: message.body || message.attachments.map((a) => a.filename).join(", "),
        primaryField: "body",
      }));
  }

  const docs = candidates.map((message) => {
    const raw = extractFields(message);
    return {
      message,
      raw,
      tokens: {
        body: tokenize(raw.body),
        filename: tokenize(raw.filename, false),
        imageContent: tokenize(raw.imageContent),
        audioTranscript: tokenize(raw.audioTranscript),
      },
    };
  });

  const totalDocs = docs.length;
  const fieldKeys: Array<keyof ExtractedFields> = [
    "body",
    "filename",
    "imageContent",
    "audioTranscript",
  ];

  const avgLens: Record<keyof ExtractedFields, number> = {
    body: 1,
    filename: 1,
    imageContent: 1,
    audioTranscript: 1,
  };

  for (const field of fieldKeys) {
    const nonEmpty = docs.filter((d) => d.tokens[field].length > 0);
    if (nonEmpty.length > 0) {
      avgLens[field] =
        nonEmpty.reduce((acc, d) => acc + d.tokens[field].length, 0) / nonEmpty.length;
    }
  }

  const dfMaps: Record<keyof ExtractedFields, Map<string, number>> = {
    body: new Map(),
    filename: new Map(),
    imageContent: new Map(),
    audioTranscript: new Map(),
  };

  for (const term of queryTerms) {
    for (const field of fieldKeys) {
      let count = 0;
      for (const doc of docs) {
        if (doc.tokens[field].some((tok) => tok === term || tok.startsWith(term))) {
          count += 1;
        }
      }
      dfMaps[field].set(term, count);
    }
  }

  const results: SearchResult[] = [];
  const lowerQuery = parsed.text.toLowerCase();

  for (const doc of docs) {
    let bodyScore = 0;
    let filenameScore = 0;
    let imageScore = 0;
    let audioScore = 0;
    let fuzzyScore = 0;
    const matchedFields = new Set<MatchedField>();
    const matchedTerms = new Set<string>();

    const allUniqueTokens = new Set<string>([
      ...doc.tokens.body,
      ...doc.tokens.filename,
      ...doc.tokens.imageContent,
      ...doc.tokens.audioTranscript,
    ]);

    if (algorithm === "substring") {
      if (doc.raw.body.toLowerCase().includes(lowerQuery)) {
        bodyScore = 1 * weights.body;
        matchedFields.add("body");
      }
      if (doc.raw.filename.toLowerCase().includes(lowerQuery)) {
        filenameScore = 1 * weights.filename;
        matchedFields.add("filename");
      }
      if (doc.raw.imageContent.toLowerCase().includes(lowerQuery)) {
        imageScore = 1 * weights.imageContent;
        matchedFields.add("image");
      }
      if (doc.raw.audioTranscript.toLowerCase().includes(lowerQuery)) {
        audioScore = 1 * weights.audioTranscript;
        matchedFields.add("audio");
      }
      if (matchedFields.size > 0) {
        queryTerms.forEach((t) => matchedTerms.add(t));
      }
    } else {
      const scoreField = (
        field: keyof ExtractedFields,
        weight: number,
        label: MatchedField
      ): number => {
        const toks = doc.tokens[field];
        if (toks.length === 0) return 0;
        let fieldTotal = 0;
        for (const term of queryTerms) {
          let tf = 0;
          for (const tok of toks) {
            if (tok === term) tf += 1;
            else if (term.length >= 3 && tok.startsWith(term)) tf += 0.7;
          }
          if (tf > 0) {
            matchedFields.add(label);
            matchedTerms.add(term);
            const df = dfMaps[field].get(term) ?? 1;
            if (algorithm === "tfidf") {
              fieldTotal += tfidfTermScore(tf, toks.length, df, totalDocs);
            } else {
              fieldTotal += bm25TermScore(tf, toks.length, avgLens[field], df, totalDocs, k1, b);
            }
          }
        }
        return fieldTotal * weight;
      };

      bodyScore = scoreField("body", weights.body, "body");
      filenameScore = scoreField("filename", weights.filename, "filename");
      imageScore = scoreField("imageContent", weights.imageContent, "image");
      audioScore = scoreField("audioTranscript", weights.audioTranscript, "audio");

      if (algorithm === "hybrid") {
        for (const term of queryTerms) {
          if (matchedTerms.has(term) || term.length < 4) continue;
          let bestDist = maxEditDistance + 1;
          let bestTok = "";
          for (const candidateTok of allUniqueTokens) {
            if (Math.abs(candidateTok.length - term.length) > maxEditDistance) continue;
            const d = damerauLevenshtein(term, candidateTok);
            if (d > 0 && d <= maxEditDistance && d < bestDist) {
              bestDist = d;
              bestTok = candidateTok;
            }
          }
          if (bestTok) {
            const similarity = 1 - bestDist / Math.max(term.length, bestTok.length);
            fuzzyScore += similarity * 1.15 * weights.fuzzy;
            matchedFields.add("fuzzy");
            matchedTerms.add(bestTok);
          }
        }
      }
    }

    const baseTotal = bodyScore + filenameScore + imageScore + audioScore + fuzzyScore;
    if (baseTotal <= 0) continue;

    const ageDays = Math.max(0, (nowMs - doc.message.createdAt) / (1000 * 60 * 60 * 24));
    const recencyBonus =
      algorithm === "hybrid" ? Math.exp(-ageDays / 14) * weights.recencyDecay : 0;
    const totalScore = baseTotal + recencyBonus;

    const fieldScores: Array<{ field: MatchedField; score: number; text: string }> = [
      { field: "body", score: bodyScore, text: doc.raw.body },
      { field: "filename", score: filenameScore, text: doc.raw.filename },
      { field: "image", score: imageScore, text: doc.raw.imageContent },
      { field: "audio", score: audioScore, text: doc.raw.audioTranscript },
    ];
    fieldScores.sort((a, bField) => bField.score - a.score);
    const best = fieldScores[0].score > 0 ? fieldScores[0] : { field: "body" as MatchedField, score: 0, text: doc.raw.body };

    const termsForSnippet = matchedTerms.size > 0 ? Array.from(matchedTerms) : queryTerms;
    results.push({
      message: doc.message,
      score: totalScore,
      breakdown: {
        bodyScore: Number(bodyScore.toFixed(3)),
        filenameScore: Number(filenameScore.toFixed(3)),
        imageScore: Number(imageScore.toFixed(3)),
        audioScore: Number(audioScore.toFixed(3)),
        fuzzyScore: Number(fuzzyScore.toFixed(3)),
        recencyBonus: Number(recencyBonus.toFixed(3)),
        totalScore: Number(totalScore.toFixed(3)),
      },
      matchedFields: Array.from(matchedFields),
      matchedTerms: Array.from(matchedTerms),
      primaryField: best.field,
      primarySnippet: extractSnippet(best.text || doc.raw.body, termsForSnippet),
    });
  }

  return results.sort((a, bRes) => {
    if (bRes.score !== a.score) return bRes.score - a.score;
    return bRes.message.createdAt - a.message.createdAt;
  });
}

export function highlightSegments(text: string, terms: string[]): Array<{ text: string; match: boolean }> {
  if (!text || terms.length === 0) return [{ text, match: false }];
  const escaped = Array.from(new Set(terms.filter(Boolean)))
    .sort((a, b) => b.length - a.length)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (escaped.length === 0) return [{ text, match: false }];
  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = text.split(regex);
  return parts
    .filter((p) => p.length > 0)
    .map((part) => ({
      text: part,
      match: escaped.some((e) => new RegExp(`^${e}$`, "i").test(part)),
    }));
}
