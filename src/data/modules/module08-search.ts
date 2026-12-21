import type { CurriculumModule } from "../types";

export const module08: CurriculumModule = {
  id: "mod-08",
  number: 8,
  title: "Search Algorithms: Message & Attachment Ranking",
  shortTitle: "Search Engine",
  description:
    "Build Relay's group-wide search engine from scratch: tokenize message bodies and attachment OCR/transcripts, rank hits with TF-IDF, Okapi BM25, and Damerau-Levenshtein fuzzy matching, and parse search operators.",
  accent: "cyan",
  icon: "Search",
  lessons: [
    {
      id: "l-8-1",
      slug: "extracting-attachment-content",
      moduleId: "mod-08",
      number: "8.1",
      title: "Extracting & Indexing Attachment Content",
      subtitle:
        "Normalize message bodies, filenames, image captions/OCR, and audio transcripts with tokenization, case-folding, and stop-word filtering.",
      durationMinutes: 14,
      difficulty: "Intermediate",
      relayFeatures: ["group-search", "media-upload"],
      stackDimensions: [],
      walkthrough: {
        previousRecap:
          "In Module 7 we styled Relay with Tailwind v4 tokens, container queries, and GPU-accelerated animations.",
        buildGoal:
          "Create `backend/src/shared/search.ts` starting with our text tokenizer, stop-word filter, and 4-field attachment extractor (`body`, `filename`, `imageContent`, `audioTranscript`).",
        milestoneAfter:
          "Relay transforms opaque PNGs, WAV voice notes, and chat messages into clean token arrays ready for BM25 ranking in Lesson 8.2.",
        createdFiles: [
          { path: "backend/src/shared/search.ts", note: "Text tokenizer, stop-word filter, 4-field extractor, and BM25/fuzzy search engine." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "attachment-pipeline",
          heading: "Tokenization, Case-Folding, Stop Words & Multi-Field Extraction",
          paragraphs: [
            "In naive chat apps, searching for `PKCE` or `hibernation` misses the exact architecture diagram screenshot or voice memo where the team solved the problem. Relay fixes this by extracting **four distinct searchable fields** from every message: `body`, `filename`, `imageContent` (caption + OCR text), and `audioTranscript`.",
            "Before any ranking formula can score those fields, raw strings go through **text normalization**: (1) **case-folding** converts everything to lowercase so `PKCE` matches `pkce`; (2) **punctuation splitting** turns `oauth-pkce-diagram.png` into separate tokens `['oauth', 'pkce', 'diagram', 'png']`; and (3) **stop-word filtering** drops ultra-common filler words (`the`, `and`, `is`, `to`) so they do not dilute real keywords.",
          ],
        },
        {
          type: "code",
          title: "Step 1: Build Relay's Tokenizer & Attachment Field Extractor",
          filename: "backend/src/shared/search.ts",
          language: "typescript",
          code: `import type { Attachment } from "./types";

// Common filler words dropped so scoring focuses on meaningful domain keywords
const STOP_WORDS = new Set(["a", "an", "the", "and", "or", "of", "to", "in", "on", "for", "is", "are"]);

// Turn raw prose or a filename like "oauth-pkce-diagram.png" into clean lowercase search tokens
export function tokenize(input: string, dropStopWords = true): string[] {
  const cleaned = input
    .toLowerCase()                      // Case-folding: "PKCE" -> "pkce"
    .replace(/[_./\\\\:-]+/g, " ")      // Split compound filenames & paths into searchable words
    .replace(/[^a-z0-9@\\s]+/g, " ");   // Strip leftover punctuation while keeping @handles

  const raw = cleaned.split(/\\s+/).filter(Boolean);
  if (!dropStopWords) return raw;

  const filtered = raw.filter((tok) => tok.length > 1 && !STOP_WORDS.has(tok));
  // Fall back to raw tokens if a query consists solely of short/stop words
  return filtered.length > 0 ? filtered : raw;
}

// Group a message's text + attachments into 4 independently weighted search fields
export function extractSearchFields(body: string, attachments: Attachment[]) {
  const filenames: string[] = [];
  const imageText: string[] = [];
  const audioText: string[] = [];

  for (const att of attachments) {
    filenames.push(att.filename);
    // Discriminated union narrowing (from Lesson 1.2) keeps field access type-safe
    if (att.kind === "image") {
      if (att.caption) imageText.push(att.caption);
      if (att.ocrText) imageText.push(att.ocrText);
    } else if (att.kind === "audio" && att.transcript) {
      audioText.push(att.transcript);
    }
  }

  return {
    body: tokenize(body),
    filename: tokenize(filenames.join(" "), false), // Keep file extensions like "png" or "wav"
    imageContent: tokenize(imageText.join(" ")),
    audioTranscript: tokenize(audioText.join(" ")),
  };
}`,
        },
        {
          type: "diagram",
          diagramId: "search-pipeline",
          title: "Relay Unified Indexing & Ranking Pipeline",
          caption:
            "Click any stage to see how text, filenames, OCR strings, and transcripts merge into one ranked result list.",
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
      title: "Search Algorithms: Tokenization, TF-IDF, BM25 & Fuzzy Matching",
      subtitle:
        "Learn how tokenization prepares raw text for search, then implement Okapi BM25 (`k1`, `b`), Damerau-Levenshtein typo tolerance, and recency decay.",
      durationMinutes: 19,
      difficulty: "Advanced",
      relayFeatures: ["group-search"],
      stackDimensions: [],
      embeddedLab: "search-algorithm",
      walkthrough: {
        previousRecap:
          "In Lesson 8.1 we started `backend/src/shared/search.ts` with multi-field extraction for message bodies and attachments.",
        buildGoal:
          "Extend `backend/src/shared/search.ts` with Okapi BM25 relevance scoring and Damerau-Levenshtein edit distance so Relay ranks exact token hits highest while still rescuing typos.",
        milestoneAfter:
          "Relay ranks group search results accurately across text, images, and audio—even when users misspell words like `hibernaton`.",
        createdFiles: [],
        modifiedFiles: [
          { path: "backend/src/shared/search.ts", note: "Adds Okapi BM25 term scoring and Damerau-Levenshtein fuzzy edit distance." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "tokenization-intro",
          heading: "Before Ranking: A Brief Introduction to Tokenization",
          paragraphs: [
            "Search algorithms like TF-IDF and BM25 do not compare raw sentences character-by-character—they operate on discrete word units called **tokens**. **Tokenization** is the preprocessing step that slices raw human text (such as `\"Check oauth-pkce-diagram.png!\"`) into a clean, normalized array of comparable tokens (`[\"check\", \"oauth\", \"pkce\", \"diagram\", \"png\"]`).",
            "A good search tokenizer performs three small transformations in order: (1) **case-folding** lowercases all letters so `PKCE` and `pkce` produce the exact same token; (2) **delimiter splitting** breaks on spaces and punctuation (`-`, `_`, `.`, `/`) so compound filenames and identifiers become individually searchable words; and (3) **stop-word filtering** removes ultra-frequent filler words (`the`, `is`, `to`, `and`) so scoring focuses on meaningful terms. Crucially, you must run the **exact same tokenizer** on both stored documents (at index time) and the user's input (at query time)—a rule called **query-document symmetry**—so `docLen` (total tokens in a field) and `tf` (occurrences of a query token) stay mathematically consistent.",
          ],
        },
        {
          type: "prose",
          id: "bm25-math",
          heading: "Substring vs. TF-IDF vs. Okapi BM25 & Fuzzy Edit Distance",
          paragraphs: [
            "**Substring search** (`text.includes(q)`) only returns true/false with zero ranking and fails completely on multi-word queries out of order. **TF-IDF** multiplies **Term Frequency (TF)**—how often a word appears in this message—by **Inverse Document Frequency (IDF)**—how *rare* that word is across the whole group chat (so rare words like `passkey` carry far more weight than common words like `deploy`). However, raw TF-IDF lets a message repeating a word 20 times score 20× higher.",
            "**Okapi BM25** fixes TF-IDF with two intuitive tuning parameters: **`k1`** (typically `1.2`) applies *term-frequency saturation* so mentioning `pkce` a 2nd time helps, while mentioning it 20 times barely adds anything; and **`b`** (typically `0.75`) applies *document-length normalization* so a concise 8-word answer isn't buried beneath a 400-word audio transcript.",
            "For typos, **Damerau-Levenshtein edit distance** counts the minimum single-character edits—*insertions*, *deletions*, *substitutions*, or *adjacent swaps* (like `teh` → `the`, `hiebrnation` → `hibernation`)—needed to turn one word into another. Pairing BM25 + fuzzy fallback + **exponential recency decay** (`Math.exp(-ageDays / 14)`) gives Relay fast, forgiving, human-feeling search.",
          ],
        },
        {
          type: "code",
          title: "Step 1: Implement Okapi BM25 & Damerau-Levenshtein Distance",
          filename: "backend/src/shared/search.ts",
          language: "typescript",
          code: `// Compute the Okapi BM25 relevance score for a single query term inside one field
export function bm25TermScore(
  tf: number,       // How many times the query term appears in this field
  docLen: number,   // Total tokens in this field
  avgLen: number,   // Average token count across all messages in the group
  df: number,       // Document frequency: how many messages contain this term
  totalDocs: number,
  k1 = 1.2,         // Saturation constant: higher = repeat mentions matter more
  b = 0.75          // Length penalty: 0 = ignore doc length, 1 = full length normalization
): number {
  if (tf <= 0) return 0;

  // IDF rewards rare terms across the group and shrinks toward 0 for ubiquitous words
  const idf = Math.log(1 + (totalDocs - df + 0.5) / (df + 0.5));
  // Penalize very long fields relative to the group's average field length
  const lengthNorm = 1 - b + b * (docLen / Math.max(avgLen, 1));
  // Saturating TF curve: approaches (k1 + 1) asymptotically instead of growing linearly forever
  return idf * ((tf * (k1 + 1)) / (tf + k1 * lengthNorm));
}

// Minimum edits (insert, delete, substitute, or adjacent swap) to transform string \`a\` into \`b\`
export function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  // Build an (m+1) × (n+1) dynamic-programming table storing prefix edit distances
  const dp = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i; // Deleting i chars
  for (let j = 0; j <= n; j++) dp[0][j] = j; // Inserting j chars

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,        // Deletion
        dp[i][j - 1] + 1,        // Insertion
        dp[i - 1][j - 1] + cost  // Substitution (or match if cost === 0)
      );
      // Adjacent transposition (e.g., "pkec" -> "pkce" counts as 1 edit instead of 2)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[m][n];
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
      subtitle:
        "Add debounced search, `has:image`/`has:audio`/`from:@user` operator parsing, explainability badges, and jump-to-message highlights.",
      durationMinutes: 12,
      difficulty: "Intermediate",
      relayFeatures: ["group-search", "group-chats"],
      stackDimensions: [],
      walkthrough: {
        previousRecap:
          "In Lesson 8.2 we implemented Okapi BM25 and Damerau-Levenshtein fuzzy scoring in `backend/src/shared/search.ts`.",
        buildGoal:
          "Create `frontend/src/lib/parseSearch.ts` to extract `has:image`, `has:audio`, and `from:@handle` filters from the search box cleanly and debounce keystrokes.",
        milestoneAfter:
          "All 7 Relay application features are now built! Next, Module 9 deploys Relay natively to Cloudflare Workers, D1 SQLite, and optional Prisma Postgres.",
        createdFiles: [
          { path: "frontend/src/lib/parseSearch.ts", note: "Parses has:image, has:audio, and from:@handle search operators plus debounce helper." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "search-ux",
          heading: "Debouncing, Operator Parsing & Search Explainability",
          paragraphs: [
            "Firing an API search request on every single keystroke hammers your database while the user is still mid-word. **Debouncing** waits a brief pause (typically `180ms`) after the last keypress before running the search, keeping typing silky smooth while cutting wasted queries by 80%.",
            "Power users love typing quick inline filters like `has:image from:@omar pkce` straight into one input. Extracting those tokens with regex leaves clean search terms for BM25 while passing structured filters to SQL. In the result list, always display a **match source badge** (`Image OCR`, `Audio Transcript`, `Filename`, or `Fuzzy`) so users immediately trust *why* a message appeared—and smoothly scroll + highlight the target message when clicked.",
          ],
        },
        {
          type: "code",
          title: "Step 1: Parse Search Operators & Debounce Queries",
          filename: "frontend/src/lib/parseSearch.ts",
          language: "typescript",
          code: `// Extracts structured filters (has:image, has:audio, from:@user) and returns clean remaining query text
export function parseSearchQuery(rawQuery: string) {
  let filterKind: "image" | "audio" | undefined;
  let fromHandle: string | undefined;

  const text = rawQuery
    // Match \`has:image\`, \`has:img\`, \`has:audio\`, or \`has:voice\` (case-insensitive) and strip it from text
    .replace(/\\bhas:(image|img|audio|voice)\\b/gi, (_, val: string) => {
      filterKind = val.toLowerCase().startsWith("im") ? "image" : "audio";
      return "";
    })
    // Match \`from:@omar\` or \`from:omar\` and store the normalized lowercase handle
    .replace(/\\bfrom:@?([a-z0-9_.-]+)\\b/gi, (_, handle: string) => {
      fromHandle = handle.toLowerCase();
      return "";
    })
    // Collapse any double spaces left behind after stripping operators
    .replace(/\\s+/g, " ")
    .trim();

  return { text, filterKind, fromHandle };
}

// Generic debounce helper (using Lesson 1.2 generics!): waits \`delayMs\` after the last call before firing
export function debounce<Args extends unknown[]>(
  fn: (...args: Args) => void,
  delayMs = 180
): (...args: Args) => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return (...args: Args) => {
    clearTimeout(timer); // Cancel previous pending invocation
    timer = setTimeout(() => fn(...args), delayMs);
  };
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
