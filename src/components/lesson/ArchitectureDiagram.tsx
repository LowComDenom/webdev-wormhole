import { useState } from "react";
import type { DiagramId } from "@/data/types";

interface NodeSpec {
  id: string;
  label: string;
  sub: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  detail: string;
}

interface EdgeSpec {
  from: [number, number];
  to: [number, number];
  label?: string;
}

const DIAGRAMS: Record<DiagramId, { viewBox: string; nodes: NodeSpec[]; edges: EdgeSpec[] }> = {
  "fullstack-overview": {
    viewBox: "0 0 820 220",
    nodes: [
      { id: "ui", label: "Frontend UI", sub: "5 Frameworks · Vite", x: 14, y: 65, w: 164, h: 78, color: "#6366f1", detail: "Renders accounts, profiles, 1-on-1 DMs, 3+ groups, audio waveforms, stats charts, and group search across React, Svelte, Solid, Vue, or Angular." },
      { id: "worker", label: "Cloudflare Worker", sub: "Web Std / Express", x: 224, y: 65, w: 164, h: 78, color: "#06b6d4", detail: "Enforces session cookies, PKCE/Passkeys, membership checks, Zod validation, and HTTP 206 media streaming." },
      { id: "db", label: "D1 SQLite / Postgres", sub: "SQL · Drizzle · Prisma", x: 440, y: 18, w: 184, h: 62, color: "#10b981", detail: "Normalized schema for users, profiles, passkeys, conversations, messages, attachments, and FTS5/tsvector search." },
      { id: "r2", label: "R2 Media Bucket", sub: "Images & Voice Notes", x: 440, y: 92, w: 184, h: 52, color: "#f59e0b", detail: "Stores validated binary image and audio blobs with ETag caching and Range byte slicing." },
      { id: "do", label: "Durable Object", sub: "Hibernatable WS", x: 440, y: 156, w: 184, h: 50, color: "#ec4899", detail: "One room per conversation_id fans out live chat frames and typing indicators to every member." },
      { id: "search", label: "Search Ranker", sub: "BM25 + Fuzzy", x: 660, y: 65, w: 146, h: 78, color: "#8b5cf6", detail: "Ranks text, filenames, image OCR/captions, and audio transcripts inside any group." },
    ],
    edges: [
      { from: [178, 104], to: [224, 104], label: "HTTPS / WS" },
      { from: [388, 90], to: [440, 49] },
      { from: [388, 104], to: [440, 118] },
      { from: [388, 118], to: [440, 181] },
      { from: [624, 49], to: [660, 92] },
    ],
  },
  "er-schema": {
    viewBox: "0 0 820 220",
    nodes: [
      { id: "users", label: "users", sub: "PK id · handle", x: 14, y: 20, w: 156, h: 58, color: "#6366f1", detail: "Core identity row. Referenced by profiles, sessions, passkeys, oauth_accounts, memberships, and messages." },
      { id: "profiles", label: "profiles", sub: "FK user_id · bio", x: 14, y: 120, w: 156, h: 58, color: "#06b6d4", detail: "1-to-1 mutable profile metadata (display_name, bio, accent_color) with ON DELETE CASCADE." },
      { id: "conv", label: "conversations", sub: "PK id · dm | group", x: 214, y: 20, w: 172, h: 58, color: "#10b981", detail: "Unifies 1-on-1 DMs and 3+ person groups under one clean identifier." },
      { id: "members", label: "conversation_members", sub: "PK (conv, user)", x: 214, y: 120, w: 172, h: 58, color: "#f59e0b", detail: "Many-to-many junction table storing member_role (owner, admin, member) for authorization checks." },
      { id: "msgs", label: "messages", sub: "conv_id · created_at", x: 430, y: 20, w: 184, h: 58, color: "#8b5cf6", detail: "Indexed on (conversation_id, created_at DESC) for constant-time keyset pagination." },
      { id: "att", label: "attachments", sub: "OCR · transcript", x: 430, y: 120, w: 184, h: 58, color: "#ec4899", detail: "Image/audio metadata including byte_size, caption, ocr_text, transcript, and storage_key." },
      { id: "auth", label: "passkeys / oauth", sub: "pub_key · counter", x: 646, y: 70, w: 160, h: 64, color: "#f97316", detail: "Multiple sign-in methods linked cleanly to a single Relay user account." },
    ],
    edges: [
      { from: [92, 78], to: [92, 120], label: "1:1" },
      { from: [170, 50], to: [214, 149] },
      { from: [300, 78], to: [300, 120], label: "1:N" },
      { from: [386, 49], to: [430, 49], label: "1:N" },
      { from: [522, 78], to: [522, 120], label: "1:N" },
      { from: [614, 50], to: [646, 95] },
    ],
  },
  "oauth-pkce": {
    viewBox: "0 0 820 180",
    nodes: [
      { id: "step1", label: "1. Generate PKCE", sub: "verifier + S256 hash", x: 14, y: 50, w: 176, h: 74, color: "#6366f1", detail: "Worker creates random state and code_verifier (stored in HttpOnly cookie) and sends S256 code_challenge." },
      { id: "step2", label: "2. Provider Consent", sub: "GitHub / Google", x: 222, y: 50, w: 168, h: 74, color: "#06b6d4", detail: "User authenticates on GitHub/Google and approves Relay scopes." },
      { id: "step3", label: "3. Callback + Verify", sub: "state + code swap", x: 422, y: 50, w: 176, h: 74, color: "#f59e0b", detail: "Server checks state === cookie, then POSTs code + original code_verifier to exchange for access_token." },
      { id: "step4", label: "4. Session Cookie", sub: "SHA-256 in D1 DB", x: 630, y: 50, w: 176, h: 74, color: "#10b981", detail: "Upserts oauth_accounts row and sets HttpOnly; Secure; SameSite=Lax session cookie." },
    ],
    edges: [
      { from: [190, 87], to: [222, 87], label: "302" },
      { from: [390, 87], to: [422, 87], label: "code" },
      { from: [598, 87], to: [630, 87], label: "token" },
    ],
  },
  "passkey-flow": {
    viewBox: "0 0 820 180",
    nodes: [
      { id: "p1", label: "1. Challenge", sub: "32 random bytes", x: 14, y: 50, w: 172, h: 74, color: "#6366f1", detail: "Server generates a one-time random challenge bound to the session and expected rpId." },
      { id: "p2", label: "2. Device Enclave", sub: "Touch ID / YubiKey", x: 220, y: 50, w: 176, h: 74, color: "#06b6d4", detail: "ECDSA P-256 private key signs (origin + rpIdHash + challenge) inside hardware—never leaving the device." },
      { id: "p3", label: "3. Verify Signature", sub: "Public Key + rpId", x: 430, y: 50, w: 176, h: 74, color: "#10b981", detail: "Server verifies the assertion signature using the stored public key and checks origin matches exactly." },
      { id: "p4", label: "4. Counter Guard", sub: "sign_counter++", x: 640, y: 50, w: 166, h: 74, color: "#f59e0b", detail: "Monotonic sign_counter update flags potential cloned authenticators immediately." },
    ],
    edges: [
      { from: [186, 87], to: [220, 87] },
      { from: [396, 87], to: [430, 87] },
      { from: [606, 87], to: [640, 87] },
    ],
  },
  "search-pipeline": {
    viewBox: "0 0 820 180",
    nodes: [
      { id: "s1", label: "1. Extract Fields", sub: "Body · OCR · Audio", x: 14, y: 50, w: 176, h: 74, color: "#6366f1", detail: "Splits punctuation, strips stop words, and keeps each attachment field separately weighted." },
      { id: "s2", label: "2. Parse Operators", sub: "has:img · from:@u", x: 222, y: 50, w: 172, h: 74, color: "#06b6d4", detail: "Filters candidate group messages cleanly before term scoring runs." },
      { id: "s3", label: "3. Score & Fuzzy", sub: "BM25 + Edit Dist", x: 426, y: 50, w: 176, h: 74, color: "#10b981", detail: "Combines weighted Okapi BM25 scores, Damerau-Levenshtein typo recovery, and exponential recency decay." },
      { id: "s4", label: "4. Snippet & Jump", sub: "Badge + highlight", x: 634, y: 50, w: 172, h: 74, color: "#f59e0b", detail: "Returns ranked list with exact score breakdown and highlights the matched field inside the chat thread." },
    ],
    edges: [
      { from: [190, 87], to: [222, 87] },
      { from: [394, 87], to: [426, 87] },
      { from: [602, 87], to: [634, 87] },
    ],
  },
  "edge-topology": {
    viewBox: "0 0 820 200",
    nodes: [
      { id: "e1", label: "Global Users", sub: "HTTPS + WSS", x: 14, y: 65, w: 132, h: 68, color: "#6366f1", detail: "Requests hit the nearest Cloudflare PoP out of 300+ edge cities." },
      { id: "e2", label: "Relay Worker", sub: "V8 Isolate (<5ms)", x: 184, y: 65, w: 164, h: 68, color: "#06b6d4", detail: "Stateless TypeScript worker routing API, auth, static frontend assets, media Range streams, and WebSocket upgrades." },
      { id: "e3", label: "D1 SQLite", sub: "Edge DB + FTS5", x: 396, y: 16, w: 178, h: 52, color: "#10b981", detail: "Primary SQLite database with automated wrangler migrations and zero TCP overhead." },
      { id: "e4", label: "Prisma Postgres", sub: "Optional Pooled", x: 622, y: 16, w: 184, h: 52, color: "#8b5cf6", detail: "Optional managed Postgres via Accelerate/Hyperdrive for JSONB, pgvector, or enterprise workloads." },
      { id: "e5", label: "R2 Storage", sub: "Zero Egress Media", x: 396, y: 80, w: 178, h: 52, color: "#f59e0b", detail: "Stores user avatars, uploaded images, and voice memos with zero egress bandwidth fees." },
      { id: "e6", label: "Durable Objects", sub: "ChatRoom Sync", x: 396, y: 142, w: 178, h: 48, color: "#ec4899", detail: "Coordinates active WebSocket connections for each DM and group chat globally." },
    ],
    edges: [
      { from: [146, 99], to: [184, 99] },
      { from: [348, 85], to: [396, 42] },
      { from: [348, 99], to: [396, 106] },
      { from: [348, 114], to: [396, 166] },
      { from: [574, 42], to: [622, 42], label: "alt" },
    ],
  },
};

export function ArchitectureDiagram({
  diagramId,
  title,
  caption,
}: {
  diagramId: DiagramId;
  title: string;
  caption: string;
}) {
  const spec = DIAGRAMS[diagramId];
  const [selectedId, setSelectedId] = useState<string>(spec.nodes[0].id);
  const selected = spec.nodes.find((n) => n.id === selectedId) ?? spec.nodes[0];

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="border-b border-border bg-muted/50 px-4 py-2.5">
        <h4 className="text-sm font-semibold">{title}</h4>
        <p className="text-xs text-muted-foreground">{caption}</p>
      </div>
      <div className="p-4 overflow-x-auto">
        <svg viewBox={spec.viewBox} className="w-full min-w-[580px] h-auto" role="img" aria-label={title}>
          <defs>
            <marker id="wh-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor" className="text-muted-foreground" />
            </marker>
          </defs>

          {spec.edges.map((edge, idx) => (
            <g key={idx}>
              <line
                x1={edge.from[0]}
                y1={edge.from[1]}
                x2={edge.to[0]}
                y2={edge.to[1]}
                stroke="currentColor"
                strokeWidth="1.6"
                strokeDasharray="4 3"
                className="text-muted-foreground/60"
                markerEnd="url(#wh-arrow)"
              />
              {edge.label && (
                <text
                  x={(edge.from[0] + edge.to[0]) / 2}
                  y={(edge.from[1] + edge.to[1]) / 2 - 5}
                  textAnchor="middle"
                  className="fill-muted-foreground text-[9px] font-mono"
                >
                  {edge.label}
                </text>
              )}
            </g>
          ))}

          {spec.nodes.map((node) => {
            const active = node.id === selected.id;
            return (
              <g
                key={node.id}
                onClick={() => setSelectedId(node.id)}
                className="cursor-pointer transition-opacity"
              >
                <rect
                  x={node.x}
                  y={node.y}
                  width={node.w}
                  height={node.h}
                  rx="10"
                  fill={node.color}
                  fillOpacity={active ? 0.22 : 0.1}
                  stroke={node.color}
                  strokeWidth={active ? 2.4 : 1.3}
                />
                <text
                  x={node.x + node.w / 2}
                  y={node.y + node.h / 2 - 4}
                  textAnchor="middle"
                  className="fill-foreground text-[11.5px] font-semibold"
                >
                  {node.label}
                </text>
                <text
                  x={node.x + node.w / 2}
                  y={node.y + node.h / 2 + 12}
                  textAnchor="middle"
                  className="fill-muted-foreground text-[9.5px] font-mono"
                >
                  {node.sub}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="border-t border-border bg-muted/35 px-4 py-2.5 text-xs flex items-start gap-2">
        <span
          className="mt-1 inline-block h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: selected.color }}
        />
        <div>
          <span className="font-semibold text-foreground">{selected.label}: </span>
          <span className="text-muted-foreground">{selected.detail}</span>
        </div>
      </div>
    </div>
  );
}
