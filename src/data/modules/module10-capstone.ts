import type { CurriculumModule } from "../types";

export const module10: CurriculumModule = {
  id: "mod-10",
  number: 10,
  title: "Capstone: Testing, QA & Launching Relay",
  shortTitle: "Capstone",
  description:
    "Tie every layer together with a practical Vitest testing pyramid, security review, and hands-on launch checklist inside the live Relay Sandbox.",
  accent: "emerald",
  icon: "Rocket",
  lessons: [
    {
      id: "l-10-1",
      slug: "testing-launch-checklist",
      moduleId: "mod-10",
      number: "10.1",
      title: "Testing Strategy, Security Audit & Launch Checklist",
      subtitle: "Ship Relay with confidence using automated Vitest unit tests, SQL integration tests, and production hardening.",
      durationMinutes: 10,
      difficulty: "Intermediate",
      relayFeatures: ["accounts", "profiles", "direct-messages", "user-stats", "group-chats", "media-upload", "group-search"],
      stackDimensions: [],
      sections: [
        {
          type: "prose",
          id: "testing-pyramid",
          heading: "What to Test First in a Fullstack Messaging App",
          paragraphs: [
            "Focus your automated tests where regressions hurt most: (1) pure algorithmic units like BM25 ranking, fuzzy matching, and query operator parsing; (2) authorization boundaries ensuring non-members receive `403` on private DMs/groups; (3) atomic database constraints (`PRAGMA foreign_keys = ON`, 3+ member groups, upserts); and (4) upload magic-byte rejection for spoofed files.",
            "Head over to the Live Relay App tab in the top navigation bar to interact with all 7 features together—and toggle X-Ray Mode to inspect the SQL, API endpoint, and framework code behind every UI component!",
          ],
        },
        {
          type: "code",
          title: "Example Vitest Suite for Relay Core Logic",
          filename: "src/lib/relay.test.ts",
          language: "typescript",
          code: `import { describe, expect, it } from "vitest";
import { searchMessages } from "./searchEngine";

describe("Relay group search", () => {
  it("ranks attachment OCR matches above weak body matches", () => {
    const sample = [
      {
        id: "1",
        conversationId: "g1",
        senderHandle: "omar",
        senderName: "Omar",
        body: "See attached diagram.",
        createdAt: Date.now(),
        attachments: [
          {
            id: "a1",
            kind: "image" as const,
            filename: "pkce-flow.png",
            caption: "OAuth 2.0 PKCE handshake",
            ocrText: "code_verifier SHA-256 code_challenge",
          },
        ],
      },
    ];
    const results = searchMessages(sample, "pkce challenge");
    expect(results).toHaveLength(1);
    expect(results[0].matchedFields).toContain("image");
  });
});`,
        },
        {
          type: "steps",
          title: "Pre-Launch Security & Quality Checklist",
          items: [
            { title: "Strict TypeScript & Automated Tests", detail: "Verify zero type errors and green Vitest suite in CI.", command: "npm run typecheck && npm test" },
            { title: "Auth & Session Hardening", detail: "Confirm HttpOnly, Secure, SameSite=Lax cookies, SHA-256 token hashing, PKCE state verification, and passkey sign_counter updates." },
            { title: "Authorization Audit", detail: "Verify every DM, group, attachment, and search route checks `conversation_members` membership." },
            { title: "Media Upload Guards", detail: "Enforce byte size limits, magic-byte MIME verification, and HTTP 206 Range streaming for audio scrubbing." },
            { title: "Accessibility & Reduced Motion", detail: "Check keyboard navigation, focus rings, contrast in dark/light modes, and `prefers-reduced-motion` fallbacks." },
          ],
        },
      ],
      quiz: [
        {
          question: "Which automated check gives the highest confidence-to-effort ratio against broken private DM access?",
          options: [
            "Testing CSS border radius",
            "Integration test asserting that User C receives 403 when reading/posting to a DM between User A and User B",
            "Checking font smoothing in macOS Safari",
            "Snapshot testing SVG icons",
          ],
          correctIndex: 1,
          explanation:
            "Authorization boundary tests directly prevent data leaks across tenants and conversations.",
        },
      ],
    },
  ],
};
