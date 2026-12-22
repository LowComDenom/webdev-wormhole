// Automated Vitest suite verifying Relay's multi-field BM25 + fuzzy search and operator parser
import { describe, expect, it } from "vitest";
import { parseSearchQuery, rankConversationMessages } from "./search";
import type { MessageDTO } from "./types";

// Fixture: one chat message carrying an image attachment whose OCR text contains "code_challenge"
const SAMPLE: MessageDTO[] = [{
  id: "m1", conversationId: "g1", senderId: "u1", senderHandle: "omar", senderName: "Omar", accentColor: "#f59e0b",
  body: "Uploaded the auth review diagram.", createdAt: Math.floor(Date.now() / 1000) - 600,
  attachments: [{
    id: "a1", kind: "image", filename: "oauth-pkce-diagram.png", mimeType: "image/png", byteSize: 12000,
    storageKey: "u1/pkce.png", caption: "OAuth 2.0 PKCE S256 flow", ocrText: "code_verifier SHA-256 code_challenge",
  }],
}];

describe("relay search", () => {
  it("matches attachment OCR text and rescues typos", () => {
    // 1) Exact match should hit the image OCR/caption field even though "pkce" is not in msg.body
    const exact = rankConversationMessages(SAMPLE, "pkce challenge");
    expect(exact).toHaveLength(1);
    expect(exact[0]?.matchedFields).toContain("image");

    // 2) Typo ("chalenge" missing an 'l') should still match via Damerau-Levenshtein distance <= 2
    const fuzzy = rankConversationMessages(SAMPLE, "chalenge");
    expect(fuzzy).toHaveLength(1);
    expect(fuzzy[0]?.matchedFields).toContain("fuzzy");
  });

  it("parses search operators cleanly", () => {
    // Verify inline `has:image` and `from:@omar` operators are stripped into structured filter fields
    expect(parseSearchQuery("has:image from:@omar pkce")).toEqual({
      text: "pkce",
      filterKind: "image",
      fromHandle: "omar",
    });
  });
});
