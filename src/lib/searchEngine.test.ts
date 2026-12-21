import { describe, expect, it } from "vitest";
import {
  damerauLevenshtein,
  parseSearchQuery,
  searchMessages,
  type SearchableMessage,
} from "./searchEngine";

const CORPUS: SearchableMessage[] = [
  {
    id: "m1",
    conversationId: "g1",
    senderHandle: "maya",
    senderName: "Maya",
    body: "Let's deploy the Cloudflare Worker before Friday.",
    createdAt: Date.now() - 1000 * 60 * 60 * 24,
    attachments: [],
  },
  {
    id: "m2",
    conversationId: "g1",
    senderHandle: "omar",
    senderName: "Omar",
    body: "Uploaded the auth diagram.",
    createdAt: Date.now() - 1000 * 60 * 60 * 2,
    attachments: [
      {
        id: "a1",
        kind: "image",
        filename: "oauth-pkce-diagram.png",
        caption: "OAuth 2.0 PKCE flow",
        ocrText: "code_verifier SHA-256 code_challenge",
      },
    ],
  },
  {
    id: "m3",
    conversationId: "g1",
    senderHandle: "sofia",
    senderName: "Sofia",
    body: "Quick voice memo from standup.",
    createdAt: Date.now() - 1000 * 60 * 15,
    attachments: [
      {
        id: "a2",
        kind: "audio",
        filename: "hibernation-notes.wav",
        transcript: "Durable Objects keep WebSockets alive while hibernating memory.",
      },
    ],
  },
];

describe("searchEngine", () => {
  it("returns empty array for blank query without filters", () => {
    expect(searchMessages(CORPUS, "   ")).toEqual([]);
  });

  it("matches message body text", () => {
    const res = searchMessages(CORPUS, "cloudflare worker");
    expect(res).toHaveLength(1);
    expect(res[0].message.id).toBe("m1");
    expect(res[0].matchedFields).toContain("body");
  });

  it("matches image attachment OCR text and caption", () => {
    const res = searchMessages(CORPUS, "pkce challenge");
    expect(res).toHaveLength(1);
    expect(res[0].message.id).toBe("m2");
    expect(res[0].matchedFields).toContain("image");
  });

  it("matches audio attachment transcripts and filenames", () => {
    const res = searchMessages(CORPUS, "hibernating");
    expect(res).toHaveLength(1);
    expect(res[0].message.id).toBe("m3");
    expect(res[0].matchedFields).toContain("audio");
  });

  it("rescues typos with Damerau-Levenshtein fuzzy matching in hybrid mode", () => {
    expect(damerauLevenshtein("hibernaton", "hibernating")).toBeLessThanOrEqual(2);
    const hybrid = searchMessages(CORPUS, "hibernaton", { algorithm: "hybrid" });
    expect(hybrid.length).toBeGreaterThan(0);
    expect(hybrid[0].message.id).toBe("m3");
    expect(hybrid[0].matchedFields).toContain("fuzzy");

    const bm25Only = searchMessages(CORPUS, "hibernaton", { algorithm: "bm25" });
    expect(bm25Only).toHaveLength(0);
  });

  it("parses has:image, has:audio, and from:@handle operators", () => {
    expect(parseSearchQuery("has:audio from:@sofia notes")).toEqual({
      text: "notes",
      filterKind: "audio",
      fromHandle: "sofia",
    });
    const filtered = searchMessages(CORPUS, "has:image from:@omar");
    expect(filtered).toHaveLength(1);
    expect(filtered[0].message.id).toBe("m2");
  });
});
