import { createAudioBlobUrl } from "@/lib/audioSynth";

export interface RelayUser {
  id: string;
  handle: string;
  displayName: string;
  bio: string;
  statusText: string;
  accentColor: string;
  online: boolean;
  authBadge: string;
  avatarUrl?: string;
}

export interface RelayAttachment {
  id: string;
  kind: "image" | "audio";
  filename: string;
  url: string;
  byteSize: number;
  caption?: string;
  ocrText?: string;
  durationSec?: number;
  peaks?: number[];
  transcript?: string;
}

export interface RelayMessage {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: number;
  attachments: RelayAttachment[];
}

export interface RelayConversation {
  id: string;
  kind: "dm" | "group";
  title?: string;
  description?: string;
  memberIds: string[];
  unreadCount: number;
}

function makeDiagramDataUrl(title: string, lines: string[], accent: string): string {
  const safeLines = lines
    .map(
      (line, i) =>
        `<text x="36" y="${96 + i * 28}" fill="#e2e8f0" font-family="monospace" font-size="14">${line}</text>`
    )
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="240" viewBox="0 0 640 240">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0f172a"/>
        <stop offset="100%" stop-color="#1e293b"/>
      </linearGradient>
    </defs>
    <rect width="640" height="240" rx="14" fill="url(#bg)"/>
    <rect x="16" y="16" width="608" height="208" rx="10" fill="none" stroke="${accent}" stroke-width="2" stroke-opacity="0.65"/>
    <text x="36" y="54" fill="${accent}" font-family="sans-serif" font-size="18" font-weight="700">${title}</text>
    ${safeLines}
    <text x="36" y="204" fill="#64748b" font-family="monospace" font-size="11">Relay Attachment Preview · Searchable OCR Enabled</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const INITIAL_USERS: RelayUser[] = [
  {
    id: "u_maya",
    handle: "maya",
    displayName: "Maya Chen",
    bio: "Staff fullstack engineer building edge-native messaging on Cloudflare Workers.",
    statusText: "Shipping v2.4",
    accentColor: "#6366f1",
    online: true,
    authBadge: "Passkey + GitHub OAuth",
  },
  {
    id: "u_noah",
    handle: "noah",
    displayName: "Noah Patel",
    bio: "Database internals, SQLite FTS5 & Postgres query plans.",
    statusText: "Tuning indexes",
    accentColor: "#06b6d4",
    online: true,
    authBadge: "GitHub OAuth",
  },
  {
    id: "u_lin",
    handle: "lin",
    displayName: "Lin Park",
    bio: "Design engineer crafting motion systems in Tailwind CSS.",
    statusText: "In Motion Lab",
    accentColor: "#10b981",
    online: true,
    authBadge: "Google OAuth",
  },
  {
    id: "u_omar",
    handle: "omar",
    displayName: "Omar Haddad",
    bio: "Security & WebAuthn passkeys specialist.",
    statusText: "Reviewing PKCE",
    accentColor: "#f59e0b",
    online: false,
    authBadge: "YubiKey Passkey",
  },
  {
    id: "u_sofia",
    handle: "sofia",
    displayName: "Sofia Rossi",
    bio: "Audio DSP & Web Audio API waveform pipelines.",
    statusText: "Testing Range 206",
    accentColor: "#ec4899",
    online: true,
    authBadge: "Passkey",
  },
];

export const INITIAL_CONVERSATIONS: RelayConversation[] = [
  {
    id: "c_edge",
    kind: "group",
    title: "Edge Launch Crew",
    description: "Cloudflare Workers, D1 SQLite, OAuth PKCE & Passkey launch coordination.",
    memberIds: ["u_maya", "u_noah", "u_omar", "u_sofia"],
    unreadCount: 2,
  },
  {
    id: "c_design",
    kind: "group",
    title: "Design & Motion Lab",
    description: "Tailwind CSS v4 tokens, Houdini @property borders, and voice waveforms.",
    memberIds: ["u_maya", "u_lin", "u_sofia"],
    unreadCount: 0,
  },
  {
    id: "c_dm_noah",
    kind: "dm",
    memberIds: ["u_maya", "u_noah"],
    unreadCount: 0,
  },
  {
    id: "c_dm_sofia",
    kind: "dm",
    memberIds: ["u_maya", "u_sofia"],
    unreadCount: 1,
  },
];

export function createSeedMessages(): RelayMessage[] {
  const now = Date.now();
  const min = 60 * 1000;
  const audio1 = createAudioBlobUrl(2, 4.2);
  const audio2 = createAudioBlobUrl(5, 3.8);

  return [
    {
      id: "rm_1",
      conversationId: "c_edge",
      senderId: "u_maya",
      body: "Welcome to Edge Launch Crew! Let's finalize D1 SQLite migrations, OAuth PKCE, and audio streaming before ship.",
      createdAt: now - 180 * min,
      attachments: [],
    },
    {
      id: "rm_2",
      conversationId: "c_edge",
      senderId: "u_noah",
      body: "Composite index is live. Look at the EXPLAIN QUERY PLAN scan—latency dropped from 18ms to 1.4ms.",
      createdAt: now - 125 * min,
      attachments: [
        {
          id: "att_1",
          kind: "image",
          filename: "d1-query-plan.svg",
          url: makeDiagramDataUrl(
            "EXPLAIN QUERY PLAN — Composite Index",
            [
              "SELECT id, body FROM messages",
              "WHERE conversation_id = 'c_edge' ORDER BY created_at DESC",
              "-> SEARCH messages USING INDEX idx_messages_conv_time",
            ],
            "#06b6d4"
          ),
          byteSize: 184220,
          caption: "Covering B-Tree index scan in D1 SQLite",
          ocrText: "SEARCH messages USING INDEX idx_messages_conv_time conversation_id created_at",
        },
      ],
    },
    {
      id: "rm_3",
      conversationId: "c_edge",
      senderId: "u_omar",
      body: "Sharing the security review snapshot for OAuth 2.0 PKCE + Passkey sign_counter checks.",
      createdAt: now - 74 * min,
      attachments: [
        {
          id: "att_2",
          kind: "image",
          filename: "oauth-pkce-diagram.svg",
          url: makeDiagramDataUrl(
            "OAuth 2.0 Authorization Code + PKCE",
            [
              "1. code_verifier = random(32 bytes)",
              "2. code_challenge = BASE64URL(SHA-256(code_verifier))",
              "3. Callback checks state === cookie -> token exchange",
            ],
            "#f59e0b"
          ),
          byteSize: 241800,
          caption: "OAuth PKCE S256 challenge handshake",
          ocrText: "code_verifier SHA-256 code_challenge state token exchange passkey sign_counter",
        },
      ],
    },
    {
      id: "rm_4",
      conversationId: "c_edge",
      senderId: "u_sofia",
      body: "Left a quick voice note summarizing Durable Object WebSocket hibernation and Range 206 audio seeking.",
      createdAt: now - 22 * min,
      attachments: [
        {
          id: "att_3",
          kind: "audio",
          filename: "hibernation-notes.wav",
          url: audio1.url,
          byteSize: audio1.byteSize,
          durationSec: audio1.durationSec,
          peaks: audio1.peaks,
          transcript:
            "Durable Objects keep WebSockets alive at the edge while hibernating isolate memory between frames. Safari HTTP 206 Range seeking passed QA.",
        },
      ],
    },
    {
      id: "rm_5",
      conversationId: "c_design",
      senderId: "u_lin",
      body: "Tuned the message bubble pop-in spring to cubic-bezier(0.34, 1.56, 0.64, 1) and added @property conic borders!",
      createdAt: now - 95 * min,
      attachments: [],
    },
    {
      id: "rm_6",
      conversationId: "c_design",
      senderId: "u_sofia",
      body: "Here is a synthesized test waveform memo to verify 1x, 1.5x, and 2x scrub playback.",
      createdAt: now - 40 * min,
      attachments: [
        {
          id: "att_4",
          kind: "audio",
          filename: "waveform-scrub-test.wav",
          url: audio2.url,
          byteSize: audio2.byteSize,
          durationSec: audio2.durationSec,
          peaks: audio2.peaks,
          transcript:
            "Testing forty eight normalized waveform amplitude bars with instant timeline scrubbing.",
        },
      ],
    },
    {
      id: "rm_7",
      conversationId: "c_dm_noah",
      senderId: "u_noah",
      body: "Hey Maya—benchmarked our TS BM25 ranker vs SQLite FTS5. Weighted OCR + transcripts feel awesome.",
      createdAt: now - 55 * min,
      attachments: [],
    },
    {
      id: "rm_8",
      conversationId: "c_dm_sofia",
      senderId: "u_sofia",
      body: "HTTP 206 Partial Content headers are live for R2 voice notes. Want me to record another demo?",
      createdAt: now - 12 * min,
      attachments: [],
    },
  ];
}
