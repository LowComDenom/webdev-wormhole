import type { CurriculumModule } from "../types";

export const module08: CurriculumModule = {
  id: "mod-08",
  number: 8,
  title: "Search Algorithms: Message & Attachment Ranking",
  shortTitle: "Search Engine",
  description:
    "Extract searchable text from image OCR/captions and audio transcripts, then build a multi-field Okapi BM25 + Damerau-Levenshtein fuzzy ranker with recency decay.",
  accent: "cyan",
  icon: "Search",
  lessons: [
    {
      id: "l-8-1",
      slug: "extracting-attachment-content",
      moduleId: "mod-08",
      number: "8.1",
      title: "Extracting & Indexing Attachment Content",
      subtitle: "Turn opaque PNGs and WAV voice memos into first-class searchable fields.",
      durationMinutes: 12,
      difficulty: "Intermediate",
      relayFeatures: ["group-search", "media-upload"],
      stackDimensions: [],
      sections: [
        {
          type: "prose",
          id: "attachment-pipeline",
          heading: "Why Attachments Are Often Invisible to Search",
          paragraphs: [
            "In naive chat apps, searching for `PKCE` or `hibernation` misses the exact architecture diagram screenshot or voice note where the team solved the problem. Relay solves this by normalizing four distinct searchable fields per message: `body`, `filename`, `imageOcrAndCaption`, and `audioTranscript`.",
          ],
        },
        {
          type: "diagram",
          diagramId: "search-pipeline",
          title: "Relay Unified Indexing & Ranking Pipeline",
          caption: "Click any stage to see how text, filenames, OCR strings, and transcripts merge into one ranked result list.",
        },
        {
          type: "comparisonTable",
          title: "Default Multi-Field Relevance Weights",
          headers: ["Field", "Source", "Default Weight", "Rationale"],
          rows: [
            ["Image Caption / OCR", "Alt caption + extracted diagram text", "1.50×", "High-signal curated keywords & screenshot text"],
            ["Audio Transcript", "Speech-to-text memo transcript", "1.45×", "Often holds rich explanations not typed in chat"],
            ["Attachment Filename", "Normalized filename (dashes/dots split)", "1.35×", "Descriptive names like oauth-pkce-diagram.png"],
            ["Message Body", "Chat text with stop words stripped", "1.00×", "Baseline conversational text"],
            ["Fuzzy Match Bonus", "Damerau-Levenshtein distance ≤ 2", "0.65×", "Rescues typos without outranking exact hits"],
          ],
        },
      ],
      quiz: [
        {
          question: "Why normalize filenames like `oauth-pkce-diagram.png` by replacing `-`, `_`, and `.` with spaces during tokenization?",
          options: [
            "So users searching `pkce` or `diagram` match the attachment even without typing hyphens",
            "Because SQLite forbids hyphens in TEXT columns",
            "To reduce image file size on R2",
            "To strip EXIF metadata",
          ],
          correctIndex: 0,
          explanation:
            "Splitting on punctuation breaks compound filenames into searchable word tokens so natural queries hit exact tokens.",
        },
      ],
    },
    {
      id: "l-8-2",
      slug: "bm25-fuzzy-ranking-algorithms",
      moduleId: "mod-08",
      number: "8.2",
      title: "Search Algorithms: Substring, TF-IDF, BM25 & Fuzzy Matching",
      subtitle: "Understand term saturation, document-length normalization, and typo recovery—and tune weights live.",
      durationMinutes: 16,
      difficulty: "Advanced",
      relayFeatures: ["group-search"],
      stackDimensions: [],
      embeddedLab: "search-algorithm",
      sections: [
        {
          type: "prose",
          id: "bm25-math",
          heading: "Why Okapi BM25 Beats Naive TF-IDF & Substring",
          paragraphs: [
            "Substring search returns unranked booleans. TF-IDF rewards rare words, yet a message repeating a word 20 times scores 20× higher. Okapi BM25 fixes both flaws using two tuning knobs: `k1` (controls term-frequency saturation—usually 1.2) and `b` (controls document-length normalization—usually 0.75 so a short punchy message isn't buried under a huge transcript).",
            "Pairing BM25 with Damerau-Levenshtein edit distance rescues single-letter typos and adjacent character transpositions (like `hiebrnation` → `hibernation`), and exponential recency decay gently breaks ties in favor of newer decisions.",
          ],
        },
        {
          type: "code",
          title: "Core Okapi BM25 Scorer (TypeScript)",
          filename: "src/lib/bm25.ts",
          language: "typescript",
          code: `export function bm25TermScore(
  tf: number,       // occurrences of query term in this field
  docLen: number,   // token count in this field
  avgLen: number,   // average token count across all messages in the group
  df: number,       // how many messages contain the term
  totalDocs: number,
  k1 = 1.2,
  b = 0.75
): number {
  if (tf <= 0) return 0;
  const idf = Math.log(1 + (totalDocs - df + 0.5) / (df + 0.5));
  const lengthNorm = 1 - b + b * (docLen / Math.max(avgLen, 1));
  return idf * ((tf * (k1 + 1)) / (tf + k1 * lengthNorm));
}`,
        },
      ],
      quiz: [
        {
          question: "In Okapi BM25, what does increasing `b` toward `1.0` do?",
          options: [
            "Applies stronger length normalization, penalizing very long documents relative to short exact matches",
            "Turns off typo tolerance",
            "Makes all rare words have zero IDF weight",
            "Sorts strictly by timestamp oldest-first",
          ],
          correctIndex: 0,
          explanation:
            "At `b = 0`, document length is ignored. At `b = 0.75–1.0`, longer documents must contain proportionally more term occurrences to outscore concise ones.",
        },
      ],
    },
    {
      id: "l-8-3",
      slug: "group-search-bar-ux",
      moduleId: "mod-08",
      number: "8.3",
      title: "Building the Group-Wide Search Bar UX",
      subtitle: "Combine operator parsing (has:image, has:audio, from:@user), score badges, and jump-to-message highlights.",
      durationMinutes: 12,
      difficulty: "Intermediate",
      relayFeatures: ["group-search", "group-chats"],
      stackDimensions: [],
      sections: [
        {
          type: "prose",
          id: "search-ux",
          heading: "Fast, Scannable Results Users Trust",
          paragraphs: [
            "A great group search bar parses lightweight operators right out of the text box (`has:image`, `has:audio`, `from:@omar`), shows *why* each message matched (`Image OCR`, `Audio Transcript`, `Filename`, or `Fuzzy`), highlights the exact matched tokens in a compact snippet, and scrolls + pulses the original message in context when clicked.",
          ],
        },
        {
          type: "code",
          title: "Lightweight Query Operator Parser",
          filename: "src/client/parseSearch.ts",
          language: "typescript",
          code: `export function parseSearchQuery(rawQuery: string) {
  let filterKind: "image" | "audio" | undefined;
  let fromHandle: string | undefined;

  const text = rawQuery
    .replace(/\\bhas:(image|img|audio|voice)\\b/gi, (_, val: string) => {
      filterKind = val.toLowerCase().startsWith("im") ? "image" : "audio";
      return "";
    })
    .replace(/\\bfrom:@?([a-z0-9_.-]+)\\b/gi, (_, handle: string) => {
      fromHandle = handle.toLowerCase();
      return "";
    })
    .replace(/\\s+/g, " ")
    .trim();

  return { text, filterKind, fromHandle };
}`,
        },
      ],
      quiz: [
        {
          question: "Why show a badge like `Matched: Audio Transcript` on search results?",
          options: [
            "Users understand immediately why a message matched even when the keyword isn't in the visible chat text",
            "Browsers require badges to render `<mark>` tags",
            "It disables fuzzy matching",
            "It speeds up SQLite writes",
          ],
          correctIndex: 0,
          explanation:
            "Search explainability builds trust—especially when matches originate inside hidden attachment metadata, OCR text, or voice-note transcripts.",
        },
      ],
    },
  ],
};
