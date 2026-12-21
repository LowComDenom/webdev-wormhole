import initSqlJs, { type Database, type SqlJsStatic } from "sql.js";
// Let Vite bundle & fingerprint sql-wasm.wasm so the URL resolves cleanly on dev, preview, and GitHub Pages
import bundledWasmUrl from "sql.js/dist/sql-wasm.wasm?url";

let sqlJsPromise: Promise<SqlJsStatic> | null = null;

function isValidWasmBinary(buf: ArrayBuffer): boolean {
  if (buf.byteLength < 8) return false;
  const head = new Uint8Array(buf, 0, 4);
  // Every WebAssembly binary starts with magic bytes: \0asm (00 61 73 6D)
  return head[0] === 0x00 && head[1] === 0x61 && head[2] === 0x73 && head[3] === 0x6d;
}

async function fetchWasmBinary(): Promise<ArrayBuffer> {
  const base = import.meta.env.BASE_URL || "./";
  const normalizedBase = base.endsWith("/") ? base : `${base}/`;
  const candidates = Array.from(
    new Set([
      bundledWasmUrl,
      `${normalizedBase}sql-wasm.wasm`,
      "./sql-wasm.wasm",
      "/sql-wasm.wasm",
    ])
  );

  const errors: string[] = [];
  for (const url of candidates) {
    try {
      const res = await fetch(url);
      if (!res.ok) {
        errors.push(`${url} -> HTTP ${res.status}`);
        continue;
      }
      const buf = await res.arrayBuffer();
      if (isValidWasmBinary(buf)) {
        return buf;
      }
      errors.push(`${url} -> not a valid WASM binary (${buf.byteLength} bytes)`);
    } catch (err) {
      errors.push(`${url} -> ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  throw new Error(`Unable to fetch sql-wasm.wasm (${errors.join("; ")})`);
}

export async function loadSqlJs(): Promise<SqlJsStatic> {
  if (!sqlJsPromise) {
    sqlJsPromise = (async () => {
      // Passing wasmBinary directly avoids WebAssembly.instantiateStreaming MIME-type rejections in webviews
      const wasmBinary = await fetchWasmBinary();
      // Handle both ESM default export and CJS interop shapes cleanly
      const initFn =
        typeof initSqlJs === "function"
          ? initSqlJs
          : (initSqlJs as unknown as { default: typeof initSqlJs }).default;
      return initFn({ wasmBinary: new Uint8Array(wasmBinary) });
    })().catch((err) => {
      // Never cache a rejected promise so Retry / Reset DB can recover cleanly
      sqlJsPromise = null;
      throw err;
    });
  }
  return sqlJsPromise;
}

export const RELAY_SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  handle TEXT NOT NULL UNIQUE CHECK (length(handle) >= 2),
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  bio TEXT NOT NULL DEFAULT '',
  status_text TEXT NOT NULL DEFAULT 'Online',
  accent_color TEXT NOT NULL DEFAULT '#6366f1',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE oauth_accounts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('github', 'google')),
  provider_account_id TEXT NOT NULL,
  UNIQUE(provider, provider_account_id)
);

CREATE TABLE passkeys (
  credential_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_label TEXT NOT NULL,
  public_key_cose TEXT NOT NULL,
  sign_counter INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL
);

CREATE TABLE conversations (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('dm', 'group')),
  title TEXT,
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE conversation_members (
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  member_role TEXT NOT NULL DEFAULT 'member' CHECK (member_role IN ('owner', 'admin', 'member')),
  joined_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (conversation_id, user_id)
);

CREATE TABLE messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES users(id),
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  edited_at INTEGER
);

CREATE TABLE attachments (
  id TEXT PRIMARY KEY,
  message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('image', 'audio')),
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  byte_size INTEGER NOT NULL CHECK (byte_size > 0),
  duration_sec REAL,
  caption TEXT,
  ocr_text TEXT,
  transcript TEXT,
  storage_key TEXT NOT NULL
);

CREATE INDEX idx_messages_conv_time ON messages(conversation_id, created_at DESC);
CREATE INDEX idx_attachments_msg ON attachments(message_id);
CREATE INDEX idx_members_user ON conversation_members(user_id);
`;

export const RELAY_SEED_SQL = `
INSERT INTO users (id, email, handle, role, created_at) VALUES
  ('u_maya', 'maya@relay.dev', 'maya', 'admin', '2026-11-01 09:00:00'),
  ('u_noah', 'noah@relay.dev', 'noah', 'member', '2026-11-02 10:15:00'),
  ('u_lin', 'lin@relay.dev', 'lin', 'member', '2026-11-03 14:30:00'),
  ('u_omar', 'omar@relay.dev', 'omar', 'member', '2026-11-04 08:45:00'),
  ('u_sofia', 'sofia@relay.dev', 'sofia', 'member', '2026-11-05 16:20:00'),
  ('u_kai', 'kai@relay.dev', 'kai', 'member', '2026-11-06 11:05:00');

INSERT INTO profiles (user_id, display_name, bio, status_text, accent_color) VALUES
  ('u_maya', 'Maya Chen', 'Staff fullstack engineer building edge-native messaging.', 'Shipping v2.4', '#6366f1'),
  ('u_noah', 'Noah Patel', 'Database internals & SQLite performance nerd.', 'Tuning indexes', '#06b6d4'),
  ('u_lin', 'Lin Park', 'Design engineer crafting motion systems in Tailwind.', 'In Figma', '#10b981'),
  ('u_omar', 'Omar Haddad', 'Security & WebAuthn passkeys specialist.', 'Reviewing auth', '#f59e0b'),
  ('u_sofia', 'Sofia Rossi', 'Audio DSP & browser media pipelines.', 'Testing WebAudio', '#ec4899'),
  ('u_kai', 'Kai Sato', 'Cloudflare Workers & distributed consensus.', 'Edge deploying', '#8b5cf6');

INSERT INTO oauth_accounts (id, user_id, provider, provider_account_id) VALUES
  ('oa_1', 'u_maya', 'github', 'gh_448210'),
  ('oa_2', 'u_noah', 'github', 'gh_772931'),
  ('oa_3', 'u_lin', 'google', 'gg_109382');

INSERT INTO passkeys (credential_id, user_id, device_label, public_key_cose, sign_counter) VALUES
  ('pk_mac_maya', 'u_maya', 'MacBook Touch ID', 'p256:9f3a...88c2', 14),
  ('pk_yubi_omar', 'u_omar', 'YubiKey 5C NFC', 'p256:41bc...0a7d', 29);

INSERT INTO conversations (id, kind, title, created_by) VALUES
  ('c_edge', 'group', 'Edge Launch Crew', 'u_maya'),
  ('c_design', 'group', 'Design & Motion Lab', 'u_lin'),
  ('c_dm_noah', 'dm', NULL, 'u_maya'),
  ('c_dm_sofia', 'dm', NULL, 'u_sofia');

INSERT INTO conversation_members (conversation_id, user_id, member_role) VALUES
  ('c_edge', 'u_maya', 'owner'),
  ('c_edge', 'u_noah', 'admin'),
  ('c_edge', 'u_omar', 'member'),
  ('c_edge', 'u_kai', 'member'),
  ('c_design', 'u_lin', 'owner'),
  ('c_design', 'u_maya', 'member'),
  ('c_design', 'u_sofia', 'member'),
  ('c_dm_noah', 'u_maya', 'owner'),
  ('c_dm_noah', 'u_noah', 'member'),
  ('c_dm_sofia', 'u_sofia', 'owner'),
  ('c_dm_sofia', 'u_maya', 'member');

INSERT INTO messages (id, conversation_id, sender_id, body, created_at) VALUES
  ('m_01', 'c_edge', 'u_maya', 'Kickoff! Moving Relay storage to Cloudflare D1 SQLite before Friday.', 1765800000),
  ('m_02', 'c_edge', 'u_noah', 'Added the composite index on (conversation_id, created_at DESC). Latency dropped from 18ms to 1.4ms.', 1765800420),
  ('m_03', 'c_edge', 'u_omar', 'Here is the OAuth PKCE sequence diagram we walked through during security review.', 1765801200),
  ('m_04', 'c_edge', 'u_kai', 'Uploaded a quick voice note on Durable Objects WebSocket hibernation limits.', 1765802500),
  ('m_05', 'c_edge', 'u_noah', 'Should we keep Prisma Postgres documented as an optional enterprise deployment path?', 1765804200),
  ('m_06', 'c_edge', 'u_maya', 'Yes! Having both D1 SQLite and Prisma Postgres makes migration trade-offs crystal clear.', 1765804600),
  ('m_07', 'c_edge', 'u_omar', 'Remember to verify passkey sign_counter on every assertion to flag cloned authenticators.', 1765808900),
  ('m_08', 'c_edge', 'u_kai', 'Staged wrangler.jsonc with R2 media bucket bindings and observability enabled.', 1765812000),
  ('m_09', 'c_design', 'u_lin', 'Drafted spring cubic-bezier(0.34, 1.56, 0.64, 1) for incoming message bubbles.', 1765820000),
  ('m_10', 'c_design', 'u_sofia', 'Recorded a sample waveform memo so we can test scrubbing across 1x, 1.5x, and 2x speeds.', 1765821400),
  ('m_11', 'c_design', 'u_maya', 'Love the @property rotating border! Make sure prefers-reduced-motion freezes it.', 1765823000),
  ('m_12', 'c_dm_noah', 'u_noah', 'Benchmarked FTS5 vs BM25 ranker in TS for 5,000 messages—both are sub-6ms.', 1765830000),
  ('m_13', 'c_dm_noah', 'u_maya', 'Awesome. Weighted attachment OCR text and audio transcripts made search feel magical.', 1765830300),
  ('m_14', 'c_dm_sofia', 'u_sofia', 'HTTP 206 Range requests are working cleanly for audio seeking in Safari and Chrome.', 1765835000);

INSERT INTO attachments (id, message_id, kind, filename, mime_type, byte_size, duration_sec, caption, ocr_text, transcript, storage_key) VALUES
  ('a_01', 'm_02', 'image', 'd1-query-plan.png', 'image/png', 184220, NULL, 'EXPLAIN QUERY PLAN showing covering index scan', 'SEARCH messages USING INDEX idx_messages_conv_time (conversation_id=?)', NULL, 'r2://relay/d1-query-plan.png'),
  ('a_02', 'm_03', 'image', 'oauth-pkce-diagram.png', 'image/png', 241800, NULL, 'OAuth 2.0 Authorization Code flow with S256 PKCE', 'code_verifier -> SHA-256 -> code_challenge -> token exchange', NULL, 'r2://relay/oauth-pkce-diagram.png'),
  ('a_03', 'm_04', 'audio', 'hibernation-notes.wav', 'audio/wav', 134444, 4.2, NULL, NULL, 'Durable Objects keep WebSocket connections alive at the edge while hibernating isolate memory between frames.', 'r2://relay/hibernation-notes.wav'),
  ('a_04', 'm_09', 'image', 'motion-bezier-sheet.png', 'image/png', 162400, NULL, 'Message bubble spring curve tokens', 'spring-pop cubic-bezier(0.34, 1.56, 0.64, 1) duration 360ms', NULL, 'r2://relay/motion-bezier-sheet.png'),
  ('a_05', 'm_10', 'audio', 'waveform-scrub-test.wav', 'audio/wav', 153644, 4.8, NULL, NULL, 'Testing scrub bar precision at one point five X speed with forty eight normalized waveform peaks.', 'r2://relay/waveform-scrub-test.wav');
`;

export async function createRelayDatabase(): Promise<Database> {
  const SQL = await loadSqlJs();
  const db = new SQL.Database();
  db.run(RELAY_SCHEMA_SQL);
  db.run(RELAY_SEED_SQL);
  return db;
}

export interface SqlExecutionResult {
  columns: string[];
  rows: Array<Array<string | number | Uint8Array | null>>;
  elapsedMs: number;
  statementCount: number;
  error?: string;
}

export function executeSql(db: Database, sql: string): SqlExecutionResult {
  const trimmed = sql.trim();
  if (!trimmed) {
    return { columns: [], rows: [], elapsedMs: 0, statementCount: 0, error: "Enter a SQL statement to run." };
  }
  const start = performance.now();
  try {
    const results = db.exec(trimmed);
    const elapsedMs = Number((performance.now() - start).toFixed(2));
    if (results.length === 0) {
      return { columns: ["status"], rows: [["Statement executed successfully (0 rows returned)"]], elapsedMs, statementCount: 1 };
    }
    const last = results[results.length - 1];
    return {
      columns: last.columns,
      rows: last.values,
      elapsedMs,
      statementCount: results.length,
    };
  } catch (err) {
    const elapsedMs = Number((performance.now() - start).toFixed(2));
    return {
      columns: [],
      rows: [],
      elapsedMs,
      statementCount: 0,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export interface TableSchemaInfo {
  name: string;
  columns: Array<{ name: string; type: string; pk: boolean; notnull: boolean }>;
  rowCount: number;
}

export function getSchemaMetadata(db: Database): TableSchemaInfo[] {
  const tablesRes = db.exec(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name;"
  );
  if (tablesRes.length === 0) return [];
  return tablesRes[0].values.map((row) => {
    const name = String(row[0]);
    const infoRes = db.exec(`PRAGMA table_info(${name});`);
    const columns =
      infoRes.length > 0
        ? infoRes[0].values.map((col) => ({
            name: String(col[1]),
            type: String(col[2] || "ANY"),
            notnull: Number(col[3]) === 1,
            pk: Number(col[5]) >= 1,
          }))
        : [];
    const countRes = db.exec(`SELECT COUNT(*) FROM ${name};`);
    const rowCount = countRes.length > 0 ? Number(countRes[0].values[0][0]) : 0;
    return { name, columns, rowCount };
  });
}
