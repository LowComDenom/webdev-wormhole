import type { CurriculumModule } from "../types";
import parseSearchRaw from "../../../relay/frontend/src/lib/parseSearch.ts?raw";
import gpuiSearchRaw from "../../../relay/gpui/src/search.rs?raw";
import { WEB_FRONTENDS, codeBlock, diagram, file, prose, quiz, table } from "./dsl";

export const module08: CurriculumModule = {
  id: "mod-08", number: 8, title: "Search Algorithms: Message & Attachment Ranking", shortTitle: "Search Engine",
  description: "Build Relay's group-wide search engine from scratch: tokenize message bodies and attachment OCR/transcripts, rank hits with TF-IDF, Okapi BM25, and Damerau-Levenshtein fuzzy matching, and parse search operators.",
  accent: "cyan", icon: "Search",
  lessons: [
    {
      id: "l-8-1", slug: "extracting-attachment-content", moduleId: "mod-08", number: "8.1",
      title: "Extracting & Indexing Attachment Content",
      subtitle: "Normalize message bodies, filenames, image captions/OCR, and audio transcripts with tokenization, case-folding, and stop-word filtering.",
      durationMinutes: 12, difficulty: "Intermediate",
      relayFeatures: ["group-search", "media-upload"], stackDimensions: [],
      walkthrough: {
        previousRecap: "In Module 7 we styled Relay with semantic design tokens and visual polish.",
        buildGoal: "Create `backend/src/shared/search.ts` starting with our tokenizer, stop-word filter, and 4-field attachment extractor (`body`, `filename`, `imageContent`, `audioTranscript`).",
        milestoneAfter: "Relay turns PNGs, WAV voice notes, and messages into clean token arrays ready for BM25 ranking in Lesson 8.2.",
        createdFiles: [file("backend/src/shared/search.ts", "Text tokenizer, stop-word filter, 4-field extractor, and BM25/fuzzy search engine.")],
      },
      sections: [
        prose("attachment-pipeline", "Tokenization, OCR, Stop Words & Multi-Field Extraction", [
          "Relay extracts **four searchable fields** per message: `body`, `filename`, `imageContent` (caption + **OCR — Optical Character Recognition**, text extracted from screenshots and diagrams), and `audioTranscript`. Raw text is normalized via **case-folding** (lowercase), **punctuation splitting** (`oauth-pkce-diagram.png` → `['oauth', 'pkce', 'diagram', 'png']`), and stripping **stop words**—ultra-common filler words (`the`, `and`, `is`, `to`) that add noise to rankings.",
        ]),
        codeBlock("Step 1: Build Relay's Tokenizer & Attachment Field Extractor", "backend/src/shared/search.ts", "typescript", `import type { Attachment } from "./types";

// High-frequency filler words stripped so BM25 focuses on meaningful domain terms
const STOP_WORDS = new Set(["a", "an", "the", "and", "or", "of", "to", "in", "on", "for", "is", "are"]);

// 1) Normalize raw text: case-fold, split compound filenames ("oauth-pkce.png"), and drop stop words
export function tokenize(input: string, dropStopWords = true): string[] {
  const raw = input
    .toLowerCase()
    .replace(/[_./\\\\:-]+/g, " ")   // Turn hyphens, underscores, slashes & dots into word boundaries
    .replace(/[^a-z0-9@\\s]+/g, " ") // Strip remaining punctuation while preserving @handles
    .split(/\\s+/)
    .filter(Boolean);
  if (!dropStopWords) return raw;
  const filtered = raw.filter((t) => t.length > 1 && !STOP_WORDS.has(t));
  // Fallback to \`raw\` if a query contained ONLY stop words (e.g. "to be")
  return filtered.length > 0 ? filtered : raw;
}

// 2) Extract 4 independently weighted token arrays using Attachment discriminated-union narrowing
export function extractSearchFields(body: string, attachments: Attachment[]) {
  const filenames: string[] = [], imageText: string[] = [], audioText: string[] = [];
  for (const att of attachments) {
    filenames.push(att.filename);
    // Narrow \`att.kind\` so TypeScript grants safe access to caption/ocrText vs transcript
    if (att.kind === "image") {
      if (att.caption) imageText.push(att.caption);
      if (att.ocrText) imageText.push(att.ocrText);
    } else if (att.transcript) {
      audioText.push(att.transcript);
    }
  }
  return {
    body: tokenize(body),
    filename: tokenize(filenames.join(" "), false), // Keep short tokens (like "v2" or "db") in filenames
    imageContent: tokenize(imageText.join(" ")),
    audioTranscript: tokenize(audioText.join(" ")),
  };
}`),
        diagram("search-pipeline", "Relay Unified Indexing & Ranking Pipeline", "Click any stage to see how text, filenames, OCR strings, and transcripts merge into one ranked result list."),
        table("Default Multi-Field Relevance Weights", ["Field", "Source", "Default Weight", "Rationale"], [
          ["Image Caption / OCR", "Alt caption + extracted diagram text", "1.50×", "High-signal curated keywords & screenshot text"],
          ["Audio Transcript", "Speech-to-text memo transcript", "1.45×", "Often holds rich explanations not typed in chat"],
          ["Attachment Filename", "Normalized filename (dashes/dots split)", "1.35×", "Descriptive names like oauth-pkce-diagram.png"],
          ["Message Body", "Chat text with stop words stripped", "1.00×", "Baseline conversational text"],
          ["Fuzzy Match Bonus", "Damerau-Levenshtein distance ≤ 2", "0.65×", "Rescues typos without outranking exact hits"],
        ]),
      ],
      quiz: [
        quiz("Why normalize filenames like `oauth-pkce-diagram.png` by replacing `-`, `_`, and `.` with spaces during tokenization?", ["So users searching `pkce` or `diagram` match the attachment even without typing hyphens", "Because databases forbid hyphens in TEXT columns", "To reduce image file size on R2", "To strip EXIF metadata"], 0, "Splitting on punctuation breaks compound filenames into searchable word tokens so natural queries hit exact tokens."),
        quiz("Why does `tokenize()` strip **stop words** (`the`, `and`, `is`), yet fall back to `raw` tokens if a query contains ONLY stop words?", ["To eliminate noisy filler words from ranking while ensuring queries like `to be` still return results instead of an empty token array", "Because JavaScript arrays cannot store 2-letter strings", "To disable case-folding on uppercase handles", "To hide image filenames from search"], 0, "Dropping high-frequency filler words sharpens BM25 scoring, and keeping the fallback prevents zero-token queries."),
        quiz("Why does `extractSearchFields()` keep `body`, `filename`, `imageContent` (OCR/caption), and `audioTranscript` in four separate token arrays instead of one concatenated string?", ["Because TypeScript forbids concatenating more than two strings", "Keeping fields separate lets Relay apply higher relevance weights to OCR/transcripts and report exactly which field matched", "Concatenated strings cannot be lowercased", "To prevent audio attachments from being indexed"], 1, "Separate field arrays enable multi-field relevance weights (e.g., `1.50×` OCR vs `1.00×` body) and explainable match badges."),
      ],
    },
    {
      id: "l-8-2", slug: "bm25-fuzzy-ranking-algorithms", moduleId: "mod-08", number: "8.2",
      title: "Search Algorithms: Tokenization, TF-IDF, BM25 & Fuzzy Matching",
      subtitle: "Learn how tokenization prepares raw text for search, then implement Okapi BM25 (`k1`, `b`), Damerau-Levenshtein typo tolerance, and recency decay.",
      durationMinutes: 18, difficulty: "Advanced",
      relayFeatures: ["group-search"], stackDimensions: [], embeddedLab: "search-algorithm",
      walkthrough: {
        previousRecap: "In Lesson 8.1 we started `backend/src/shared/search.ts` with multi-field extraction.",
        buildGoal: "Extend `backend/src/shared/search.ts` with Okapi BM25 relevance scoring and Damerau-Levenshtein edit distance.",
        milestoneAfter: "Relay ranks group search hits accurately across text, images, and audio—even with typos like `hibernaton`.",
        createdFiles: [],
        modifiedFiles: [file("backend/src/shared/search.ts", "Adds Okapi BM25 term scoring and Damerau-Levenshtein fuzzy edit distance.")],
      },
      sections: [
        prose("tokenization-intro", "Before Ranking: A Brief Introduction to Tokenization", [
          "Ranking formulas like TF-IDF and BM25 operate on discrete word units called **tokens**, not raw strings. **Tokenization** slices raw text (`\"Check oauth-pkce-diagram.png!\"`) into normalized tokens (`[\"check\", \"oauth\", \"pkce\", \"diagram\", \"png\"]`) via **case-folding**, **delimiter splitting**, and **stop-word filtering**.",
          "Always apply the **exact same tokenizer** at index time and query time (**query-document symmetry**) so `docLen` and `tf` stay mathematically consistent.",
        ]),
        prose("bm25-math", "Substring vs. TF-IDF vs. Okapi BM25 & Fuzzy Edit Distance", [
          "**Substring search** gives unranked booleans. **TF-IDF** multiplies **Term Frequency (TF)** by **Inverse Document Frequency (IDF)** so rare words (`passkey`) outrank common words (`deploy`), but lets keyword stuffing score linearly higher.",
          "**Okapi BM25** fixes that with **`k1`** (`1.2`, term-frequency saturation) and **`b`** (`0.75`, length normalization so concise answers aren't buried under long transcripts). Pairing BM25 with **edit distance** via **Damerau-Levenshtein** (the minimum insertions, deletions, substitutions, or adjacent swaps needed to turn `pkec` into `pkce`) and exponential **recency decay** (gently favoring newer messages over older ones with equal keyword scores) gives forgiving, accurate chat search.",
        ]),
        codeBlock("Step 1: Implement Okapi BM25 & Damerau-Levenshtein Distance", "backend/src/shared/search.ts", "typescript", `// 1) Okapi BM25 relevance for one query token in one field:
//    tf = term frequency in this doc, df = docs containing term, k1 = saturation, b = length normalization
export function bm25TermScore(tf: number, docLen: number, avgLen: number, df: number, totalDocs: number, k1 = 1.2, b = 0.75): number {
  if (tf <= 0) return 0;
  // Rare terms (low df) earn higher IDF; adding +1 inside log() guarantees non-negative scores
  const idf = Math.log(1 + (totalDocs - df + 0.5) / (df + 0.5));
  // Saturate repeated occurrences (k1) and penalize bloated transcripts relative to avgLen (b)
  const denom = tf + k1 * (1 - b + b * (docLen / Math.max(avgLen, 1)));
  return idf * ((tf * (k1 + 1)) / denom);
}

// 2) Damerau-Levenshtein edit distance: counts insertions, deletions, substitutions, and adjacent swaps
export function damerauLevenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  // Initialize (m+1) x (n+1) DP table with base costs for transforming empty prefixes
  const dp = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1; // 0 if chars match, 1 for substitution
      // Minimum of deletion (dp[i-1][j]+1), insertion (dp[i][j-1]+1), or substitution
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      // Adjacent character transposition (e.g., "pkec" -> "pkce") costs only 1 edit instead of 2
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[m][n];
}`),
      ],
      quiz: [
        quiz("In Okapi BM25, what does increasing `b` toward `1.0` do?", ["Applies stronger length normalization, penalizing very long documents relative to short exact matches", "Turns off typo tolerance", "Makes all rare words have zero IDF weight", "Sorts strictly by timestamp oldest-first"], 0, "At `b = 0`, document length is ignored; at `b = 0.75–1.0`, longer documents need proportionally more occurrences to outscore concise ones."),
        quiz("Why is **query-document symmetry** (running the exact same tokenizer at index time and query time) critical for TF-IDF and BM25?", ["If indexed tokens are lowercased and hyphen-split while the user's query is not, valid queries fail to match stored tokens and term frequencies skew", "It reduces database disk size by 90%", "It allows skipping `k1` saturation", "Because `Math.log` requires identical string lengths"], 0, "Matching the exact same normalization rules at both indexing and query time guarantees consistent token hits and length metrics."),
        quiz("What common typo does **Damerau-Levenshtein** distance score as **1 edit** instead of 2 compared to standard Levenshtein distance?", ["Deleting an entire sentence", "Swapping two adjacent characters (an adjacent transposition like `pkec` → `pkce`)", "Changing uppercase to lowercase", "Adding a file extension"], 1, "Adjacent key transpositions are among the most frequent human typing mistakes, and Damerau-Levenshtein rescues them at cost 1."),
      ],
    },
    {
      id: "l-8-3", slug: "group-search-bar-ux", moduleId: "mod-08", number: "8.3",
      title: "Building the Group-Wide Search Bar UX",
      subtitle: "Add `has:image`/`has:audio`/`from:@user` operator parsing, explainability badges, and jump-to-message highlights.",
      durationMinutes: 11, difficulty: "Intermediate",
      relayFeatures: ["group-search", "group-chats"], stackDimensions: ["frontend"],
      walkthrough: {
        previousRecap: "In Lesson 8.2 we implemented Okapi BM25 and Damerau-Levenshtein scoring in `backend/src/shared/search.ts`.",
        buildGoal: "Create `frontend/src/lib/parseSearch.ts` to extract `has:image`, `has:audio`, and `from:@handle` filters cleanly before querying Relay's search endpoint.",
        milestoneAfter: "All 7 Relay features are complete! Next, Module 9 deploys Relay natively to Cloudflare Workers.",
        createdFiles: [file("frontend/src/lib/parseSearch.ts", "Parses has:image, has:audio, and from:@handle search operators cleanly.")],
      },
      sections: [
        prose("search-ux-web", "Debouncing, Search Operators & Explainability", [
          "**Debouncing** (`~180ms`) waits briefly after the user stops typing so we don't fire a wasted query on every keystroke. **Search operators** are inline filter prefixes (`has:image`, `has:audio`, `from:@omar`) stripped out of the query before BM25 scores the remaining keywords. Always show **match badges** (`Image OCR`, `Audio Transcript`, `Fuzzy`) so users understand *why* each hit ranked.",
        ], undefined, { frontend: WEB_FRONTENDS }),
        prose("search-ux-gpui", "Operator Parsing & Search Explainability in Rust", [
          "`gpui/src/search.rs` mirrors Relay's query syntax using zero-regex `split_whitespace()` and `strip_prefix(...)`, extracting `has:image`, `has:audio`, and `from:@handle` into a typed `ParsedSearchQuery` struct before dispatching `/api/conversations/:id/search` on `cx.background_executor()`. Show **match badges** (`Image OCR`, `Audio Transcript`, `Fuzzy`) on every GPUI result row so hits are immediately explainable.",
        ], undefined, { frontend: ["gpui"] }),
        codeBlock("Step 1: Parse Search Operators & Debounce Queries", "frontend/src/lib/parseSearch.ts", "typescript", parseSearchRaw.trim(), undefined, { frontend: WEB_FRONTENDS }),
        codeBlock("Step 1: Parse Search Operators in Rust", "gpui/src/search.rs", "rust", gpuiSearchRaw.trim(), undefined, { frontend: ["gpui"] }),
      ],
      quiz: [
        quiz("Why show a badge like `Matched: Audio Transcript` on search results?", ["Users understand immediately why a message matched even when the keyword isn't in the visible chat text", "Clients require badges to render search snippets", "It disables fuzzy matching", "It speeds up database writes"], 0, "Search explainability builds trust—especially when hits originate inside attachment OCR text or voice-note transcripts."),
        quiz("Why debounce search input by roughly `180ms` before calling `/api/conversations/:id/search`?", ["To wait briefly after a user pauses typing instead of firing redundant search requests on every individual keystroke", "Because HTTP `GET` requests cannot run faster than once per second", "To disable inline search operators", "So old search responses overwrite newer ones"], 0, "Debouncing cuts unnecessary backend work and keeps the search UI responsive while typing."),
        quiz("Why does `parseSearchQuery()` strip inline operators (`has:image`, `from:@omar`) into structured filter fields before scoring?", ["So BM25 scores only the actual search keywords while the filter fields cleanly narrow candidate messages first", "Because URLs cannot contain colons", "To prevent users from searching by handle", "To convert image attachments into text"], 0, "Separating filter syntax from free-text terms prevents operators like `has:image` from polluting keyword relevance scores."),
      ],
    },
  ],
};
