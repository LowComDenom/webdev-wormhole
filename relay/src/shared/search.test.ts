import { describe, expect, it } from "vitest";
import { parseSearchQuery, rankConversationMessages } from "./search";
import type { MessageDTO } from "./types";

const SAMPLE: MessageDTO[] = [
  {
    id: "m1",
    conversationId: "g1",
    senderId: "u1",
    senderHandle: "omar",
    senderName: "Omar",
    accentColor: "#f59e0b",
    body: "Uploaded the auth review diagram.",
    createdAt: Math.floor(Date.now() / 1000) - 600,
    attachments: [
      {
        id: "a1",
        kind: "image",
        filename: "oauth-pkce-diagram.png",
        mimeType: "image/png",
        byteSize: 12000,
        storageKey: "u1/pkce.png",
        caption: "OAuth 2.0 PKCE S256 flow",
        ocrText: "code_verifier SHA-256 code_challenge",
      },
    ],
  },
];

describe("relay search", () => {
  it("matches attachment OCR text and rescues typos", () => {
    const exact = rankConversationMessages(SAMPLE, "pkce challenge");
    expect(exact).toHaveLength(1);
    expect(exact[0]?.matchedFields).toContain("image");

    const fuzzy = rankConversationMessages(SAMPLE, "chalenge");
    expect(fuzzy).toHaveLength(1);
    expect(fuzzy[0]?.matchedFields).toContain("fuzzy");
  });

  it("parses search operators cleanly", () => {
    expect(parseSearchQuery("has:image from:@omar pkce")).toEqual({
      text: "pkce",
      filterKind: "image",
      fromHandle: "omar",
    });
  });
});
