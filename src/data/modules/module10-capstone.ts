import type { CurriculumModule } from "../types";
import searchTestRaw from "../../../relay/backend/src/shared/search.test.ts?raw";
import { codeBlock, file, prose, quiz, steps } from "./dsl";

export const module10: CurriculumModule = {
  id: "mod-10", number: 10, title: "Capstone: Testing, QA & Launching Relay", shortTitle: "Capstone",
  description: "Complete your Relay repository with automated Vitest tests covering search ranking and authorization boundaries, run a final security audit, and explore all 7 features in the Live Relay Sandbox.",
  accent: "emerald", icon: "Rocket",
  lessons: [
    {
      id: "l-10-1", slug: "testing-launch-checklist", moduleId: "mod-10", number: "10.1",
      title: "Testing Strategy, Security Audit & Launch Checklist",
      subtitle: "Complete Relay with a practical Vitest testing pyramid (unit, SQL integration, and authz checks) and verify every feature before shipping.",
      durationMinutes: 12, difficulty: "Intermediate",
      relayFeatures: ["accounts", "profiles", "direct-messages", "user-stats", "group-chats", "media-upload", "group-search"], stackDimensions: [],
      walkthrough: {
        previousRecap: "In Module 9 we wired `backend/src/worker.ts` and configured edge deployment for Relay.",
        buildGoal: "Create `backend/src/shared/search.test.ts` verifying search ranking and security invariants, then run our final launch audit.",
        milestoneAfter: "Congratulations—your complete Relay fullstack messaging app is built, tested, and ready to ship! Open the Live Relay App tab to test every feature with X-Ray Mode.",
        createdFiles: [file("backend/src/shared/search.test.ts", "Automated Vitest suite verifying search ranking, OCR matching, and core Relay logic.")],
      },
      sections: [
        prose("testing-pyramid", "The Testing Pyramid, Vitest & Continuous Integration", [
          "A balanced test suite follows the **testing pyramid**—many fast tests at the base, fewer slower tests at the top:",
        ], [
          "**Unit tests** — verify one isolated function (BM25 ranking, fuzzy matching, Zod validators) in milliseconds.",
          "**Integration tests** — verify multiple layers working together (database cascades, 3+ group transactions, `403` IDOR guards).",
          "**End-to-End (E2E) tests** — drive the running app like a real user (our `curl` smoke scripts and browser QA).",
          "**Vitest & CI (Continuous Integration)** — in Vitest, `describe()` groups related cases, `it()` defines one test, and `expect(actual).toBe(expected)` asserts outcomes automatically in **CI** on every push. Your finalized **Relay Project Tree** now matches the deployment-ready `relay/` directory 1-to-1—head to **Live Relay App** to test all 7 features with **X-Ray Mode**.",
        ]),
        codeBlock("Step 1: Write Relay's Automated Vitest Suite", "backend/src/shared/search.test.ts", "typescript", searchTestRaw.trim()),
        steps("Pre-Launch Security & Quality Checklist", [
          { title: "Strict TypeScript & Automated Tests", detail: "Verify zero type errors and a green Vitest suite before deploying.", command: "npm run typecheck && npm test" },
          { title: "Auth & Session Hardening", detail: "Confirm `HttpOnly`, `Secure`, `SameSite=Lax` cookies, SHA-256 token hashing, PKCE `state`, and passkey `sign_counter` updates." },
          { title: "Authorization Audit (IDOR Prevention)", detail: "Verify every DM, group, media, and search route checks `conversation_members` membership." },
          { title: "Media Upload Guards", detail: "Enforce byte caps, magic-byte MIME checks, `path.basename` (if local), and HTTP `206 Range` audio streaming." },
          { title: "Accessibility & Reduced Motion", detail: "Check keyboard nav, focus rings, contrast, ARIA chart labels, and `prefers-reduced-motion` fallbacks." },
        ], { shell: ["bash"] }),
        steps("Pre-Launch Security & Quality Checklist (PowerShell)", [
          { title: "Strict TypeScript & Automated Tests", detail: "Verify zero type errors and a green Vitest suite before deploying.", command: "npm run typecheck; if ($LASTEXITCODE -eq 0) { npm test }" },
          { title: "Auth & Session Hardening", detail: "Confirm `HttpOnly`, `Secure`, `SameSite=Lax` cookies, SHA-256 token hashing, PKCE `state`, and passkey `sign_counter` updates." },
          { title: "Authorization Audit (IDOR Prevention)", detail: "Verify every DM, group, media, and search route checks `conversation_members` membership." },
          { title: "Media Upload Guards", detail: "Enforce byte caps, magic-byte MIME checks, `path.basename` (if local), and HTTP `206 Range` audio streaming." },
          { title: "Accessibility & Reduced Motion", detail: "Check keyboard nav, focus rings, contrast, ARIA chart labels, and `prefers-reduced-motion` fallbacks." },
        ], { shell: ["powershell"] }),
      ],
      quiz: [
        quiz("Which automated check gives the highest confidence-to-effort ratio against broken private DM access?", ["Testing CSS border radius", "Integration test asserting that User C receives 403 when reading/posting to a DM between User A and User B", "Checking font smoothing in macOS Safari", "Snapshot testing SVG icons"], 1, "Authorization boundary tests directly prevent data leaks across tenants and conversations."),
        quiz("Why does the **testing pyramid** invest most heavily in unit tests, fewer integration tests, and targeted end-to-end (E2E) checks?", ["Unit tests run in milliseconds to catch logic regressions immediately, while focused integration and E2E tests verify real database, auth, and UI wiring without making CI slow and brittle", "Because Vitest cannot run integration tests", "E2E tests cannot test HTTP status codes", "Unit tests replace TypeScript typechecking"], 0, "Balancing fast unit tests with focused integration and E2E checks maximizes feedback speed and confidence."),
        quiz("Why run strict `typecheck` and automated Vitest suites inside **CI (Continuous Integration)** on every push before deploying?", ["To catch type mismatches, broken search ranking, or auth regressions automatically before broken code reaches production users", "Because GitHub Actions requires deleting `dist/` manually", "To bypass `.gitignore` rules", "Because browsers compile TypeScript at runtime"], 0, "Automated CI gates ensure every production release starts from a verified, type-safe, test-passing commit."),
      ],
    },
  ],
};
