import type { CurriculumModule } from "../types";

export const module10: CurriculumModule = {
  id: "mod-10",
  number: 10,
  title: "Capstone: Testing, QA & Launching Relay",
  shortTitle: "Capstone",
  description:
    "Complete your Relay repository with automated Vitest tests covering search ranking and authorization boundaries, run a final security audit, and explore all 7 features in the Live Relay Sandbox.",
  accent: "emerald",
  icon: "Rocket",
  lessons: [
    {
      id: "l-10-1",
      slug: "testing-launch-checklist",
      moduleId: "mod-10",
      number: "10.1",
      title: "Testing Strategy, Security Audit & Launch Checklist",
      subtitle:
        "Complete Relay with a practical Vitest testing pyramid (unit, SQL integration, and authz checks) and verify every feature before shipping.",
      durationMinutes: 12,
      difficulty: "Intermediate",
      relayFeatures: [
        "accounts",
        "profiles",
        "direct-messages",
        "user-stats",
        "group-chats",
        "media-upload",
        "group-search",
      ],
      stackDimensions: [],
      walkthrough: {
        previousRecap:
          "In Module 9 we wired `backend/src/worker.ts` and configured production deployment for Cloudflare Workers, D1 SQLite, R2, static frontend assets, and optional Prisma 7 Postgres.",
        buildGoal:
          "Create `backend/src/shared/search.test.ts` verifying Relay's search ranking and security invariants, then run our final pre-launch checklist across both `relay/backend/` and `relay/frontend/`.",
        milestoneAfter:
          "Congratulations—your complete Relay fullstack messaging app is built, tested, and ready to ship! Open the Live Relay App tab to test every feature with X-Ray Mode.",
        createdFiles: [
          { path: "backend/src/shared/search.test.ts", note: "Automated Vitest suite verifying search ranking, OCR matching, and core Relay logic." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "testing-pyramid",
          heading: "The Testing Pyramid & How Vitest Works",
          paragraphs: [
            "A practical **testing pyramid** invests most tests at the fast bottom layer (**unit tests** for pure TypeScript logic like BM25 ranking, fuzzy matching, and query parsing), adds focused **integration tests** in the middle (checking SQLite foreign-key cascades, 3+ member group transactions, and `403` IDOR protection on private DMs), and finishes with a handful of end-to-end browser checks.",
            "If you are new to **Vitest**, three tiny functions power 95% of tests: **`describe('group', ...)`** organizes related tests under one heading, **`it('does X', ...)`** defines a single test case, and **`expect(actual).toBe(expected)`** asserts that your code produced the right answer—failing CI immediately if a future refactor introduces a regression.",
            "Look at your completed **Relay Project Tree** on the right: every file from `backend/package.json` and `backend/migrations/` through `backend/src/`, `frontend/src/`, `backend/wrangler.jsonc`, and `backend/src/shared/search.test.ts` now matches the deployment-ready `relay/` directory! Head to the **Live Relay App** tab in the top navigation bar to test all 7 features together with **X-Ray Mode**.",
          ],
        },
        {
          type: "code",
          title: "Step 1: Write Relay's Automated Vitest Suite",
          filename: "backend/src/shared/search.test.ts",
          language: "typescript",
          code: `// Vitest gives Jest-compatible test primitives with native TypeScript & ESM support
import { describe, expect, it } from "vitest";
import { searchMessages } from "./search";

// describe() groups related assertions under a readable report heading
describe("Relay group search", () => {
  // it() defines one isolated test case—runs in milliseconds with no network or DB needed
  it("ranks attachment OCR matches above weak body matches", () => {
    // Arrange: build a minimal in-memory fixture mimicking a real Relay group message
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
            kind: "image" as const, // \`as const\` narrows the literal type to "image" (Lesson 1.2)
            filename: "pkce-flow.png",
            caption: "OAuth 2.0 PKCE handshake",
            ocrText: "code_verifier SHA-256 code_challenge",
          },
        ],
      },
    ];

    // Act: run Relay's real multi-field BM25 + fuzzy search engine
    const results = searchMessages(sample, "pkce challenge");

    // Assert: verify the message matched specifically via its image OCR/caption field
    expect(results).toHaveLength(1);
    expect(results[0].matchedFields).toContain("image");
  });
});`,
        },
        {
          type: "steps",
          title: "Pre-Launch Security & Quality Checklist",
          items: [
            {
              title: "Strict TypeScript & Automated Tests",
              detail: "Verify zero type errors and a green Vitest suite in CI before deploying.",
              command: "npm run typecheck && npm test",
            },
            {
              title: "Auth & Session Hardening",
              detail: "Confirm `HttpOnly`, `Secure`, `SameSite=Lax` cookies, SHA-256 token hashing, PKCE `state` verification, and passkey `sign_counter` updates.",
            },
            {
              title: "Authorization Audit (IDOR Prevention)",
              detail: "Verify every DM, group, attachment, and search route checks `conversation_members` membership before reading or writing.",
            },
            {
              title: "Media Upload Guards",
              detail: "Enforce byte size limits, magic-byte MIME verification, `path.basename` sanitization (if local), and HTTP `206 Range` streaming for audio scrubbing.",
            },
            {
              title: "Accessibility & Reduced Motion",
              detail: "Check keyboard navigation, focus rings, dark/light contrast, ARIA labels on charts, and `prefers-reduced-motion` fallbacks.",
            },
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
