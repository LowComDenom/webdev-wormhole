import initSqlJs, { type Database, type SqlJsStatic } from "sql.js";
import bundledWasmUrl from "sql.js/dist/sql-wasm.wasm?url";
import relaySchemaSql from "../../relay/backend/migrations/0001_init.sql?raw";

let sqlJsPromise: Promise<SqlJsStatic> | null = null;

const isWasm = (buf: ArrayBuffer) => {
  if (buf.byteLength < 8) return false;
  const h = new Uint8Array(buf, 0, 4);
  return h[0] === 0x00 && h[1] === 0x61 && h[2] === 0x73 && h[3] === 0x6d;
};

async function fetchWasmBinary(): Promise<ArrayBuffer> {
  const base = (import.meta.env.BASE_URL || "./").replace(/\/?$/, "/");
  const urls = [...new Set([bundledWasmUrl, `${base}sql-wasm.wasm`, "./sql-wasm.wasm", "/sql-wasm.wasm"])];
  const errors: string[] = [];
  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (!res.ok) { errors.push(`${url} -> HTTP ${res.status}`); continue; }
      const buf = await res.arrayBuffer();
      if (isWasm(buf)) return buf;
      errors.push(`${url} -> invalid WASM (${buf.byteLength}B)`);
    } catch (err) {
      errors.push(`${url} -> ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  throw new Error(`Unable to fetch sql-wasm.wasm (${errors.join("; ")})`);
}

export async function loadSqlJs(): Promise<SqlJsStatic> {
  if (!sqlJsPromise) {
    sqlJsPromise = (async () => {
      const wasmBinary = await fetchWasmBinary();
      const initFn = typeof initSqlJs === "function" ? initSqlJs : (initSqlJs as unknown as { default: typeof initSqlJs }).default;
      return initFn({ wasmBinary: new Uint8Array(wasmBinary) });
    })().catch((err) => { sqlJsPromise = null; throw err; });
  }
  return sqlJsPromise;
}

export const RELAY_SCHEMA_SQL = relaySchemaSql;

export const RELAY_SEED_SQL = `
INSERT INTO users (id, email, handle, role, created_at) VALUES
  ('u_maya','maya@relay.dev','maya','admin','2026-11-01 09:00:00'),('u_noah','noah@relay.dev','noah','member','2026-11-02 10:15:00'),
  ('u_lin','lin@relay.dev','lin','member','2026-11-03 14:30:00'),('u_omar','omar@relay.dev','omar','member','2026-11-04 08:45:00'),
  ('u_sofia','sofia@relay.dev','sofia','member','2026-11-05 16:20:00'),('u_kai','kai@relay.dev','kai','member','2026-11-06 11:05:00');
INSERT INTO profiles (user_id, display_name, bio, status_text, accent_color, avatar_url) VALUES
  ('u_maya','Maya Chen','Staff fullstack engineer building edge-native messaging.','Shipping v2.4','#6366f1','/api/media/avatars/u_maya/orbit.png'),
  ('u_noah','Noah Patel','Database internals & SQLite performance nerd.','Tuning indexes','#06b6d4','/api/media/avatars/u_noah/prism.png'),
  ('u_lin','Lin Park','Design engineer crafting motion systems in Tailwind.','In Figma','#10b981','/api/media/avatars/u_lin/comet.png'),
  ('u_omar','Omar Haddad','Security & WebAuthn passkeys specialist.','Reviewing auth','#f59e0b',NULL),
  ('u_sofia','Sofia Rossi','Audio DSP & browser media pipelines.','Testing WebAudio','#ec4899','/api/media/avatars/u_sofia/pulsar.png'),
  ('u_kai','Kai Sato','Cloudflare Workers & distributed consensus.','Edge deploying','#8b5cf6',NULL);
INSERT INTO oauth_accounts (id, user_id, provider, provider_account_id) VALUES
  ('oa_1','u_maya','github','gh_448210'),('oa_2','u_noah','github','gh_772931'),('oa_3','u_lin','google','gg_109382');
INSERT INTO passkeys (credential_id, user_id, device_label, public_key_cose, sign_counter) VALUES
  ('pk_mac_maya','u_maya','MacBook Touch ID','p256:9f3a...88c2',14),('pk_yubi_omar','u_omar','YubiKey 5C NFC','p256:41bc...0a7d',29);
INSERT INTO conversations (id, kind, title, created_by) VALUES
  ('c_edge','group','Edge Launch Crew','u_maya'),('c_design','group','Design & Motion Lab','u_lin'),
  ('c_dm_noah','dm',NULL,'u_maya'),('c_dm_sofia','dm',NULL,'u_sofia');
INSERT INTO conversation_members (conversation_id, user_id, member_role) VALUES
  ('c_edge','u_maya','owner'),('c_edge','u_noah','admin'),('c_edge','u_omar','member'),('c_edge','u_kai','member'),
  ('c_design','u_lin','owner'),('c_design','u_maya','member'),('c_design','u_sofia','member'),
  ('c_dm_noah','u_maya','owner'),('c_dm_noah','u_noah','member'),('c_dm_sofia','u_sofia','owner'),('c_dm_sofia','u_maya','member');
INSERT INTO messages (id, conversation_id, sender_id, body, created_at) VALUES
  ('m_01','c_edge','u_maya','Kickoff! Moving Relay storage to Cloudflare D1 SQLite before Friday.',1765800000),
  ('m_02','c_edge','u_noah','Added the composite index on (conversation_id, created_at DESC). Latency dropped from 18ms to 1.4ms.',1765800420),
  ('m_03','c_edge','u_omar','Here is the OAuth PKCE sequence diagram we walked through during security review.',1765801200),
  ('m_04','c_edge','u_kai','Uploaded a quick voice note on Durable Objects WebSocket hibernation limits.',1765802500),
  ('m_05','c_edge','u_noah','Should we keep Prisma Postgres documented as an optional enterprise deployment path?',1765804200),
  ('m_06','c_edge','u_maya','Yes! Having both D1 SQLite and Prisma Postgres makes migration trade-offs crystal clear.',1765804600),
  ('m_07','c_edge','u_omar','Remember to verify passkey sign_counter on every assertion to flag cloned authenticators.',1765808900),
  ('m_08','c_edge','u_kai','Staged wrangler.jsonc with R2 media bucket bindings and observability enabled.',1765812000),
  ('m_09','c_design','u_lin','Drafted spring cubic-bezier(0.34, 1.56, 0.64, 1) for incoming message bubbles.',1765820000),
  ('m_10','c_design','u_sofia','Recorded a sample waveform memo so we can test scrubbing across 1x, 1.5x, and 2x speeds.',1765821400),
  ('m_11','c_design','u_maya','Love the @property rotating border! Make sure prefers-reduced-motion freezes it.',1765823000),
  ('m_12','c_dm_noah','u_noah','Benchmarked FTS5 vs BM25 ranker in TS for 5,000 messages—both are sub-6ms.',1765830000),
  ('m_13','c_dm_noah','u_maya','Awesome. Weighted attachment OCR text and audio transcripts made search feel magical.',1765830300),
  ('m_14','c_dm_sofia','u_sofia','HTTP 206 Range requests are working cleanly for audio seeking in Safari and Chrome.',1765835000);
INSERT INTO attachments (id, message_id, kind, filename, mime_type, byte_size, duration_sec, caption, ocr_text, transcript, storage_key) VALUES
  ('a_01','m_02','image','d1-query-plan.png','image/png',184220,NULL,'EXPLAIN QUERY PLAN showing covering index scan','SEARCH messages USING INDEX idx_messages_conv_time (conversation_id=?)',NULL,'r2://relay/d1-query-plan.png'),
  ('a_02','m_03','image','oauth-pkce-diagram.png','image/png',241800,NULL,'OAuth 2.0 Authorization Code flow with S256 PKCE','code_verifier -> SHA-256 -> code_challenge -> token exchange',NULL,'r2://relay/oauth-pkce-diagram.png'),
  ('a_03','m_04','audio','hibernation-notes.wav','audio/wav',134444,4.2,NULL,NULL,'Durable Objects keep WebSocket connections alive at the edge while hibernating isolate memory between frames.','r2://relay/hibernation-notes.wav'),
  ('a_04','m_09','image','motion-bezier-sheet.png','image/png',162400,NULL,'Message bubble spring curve tokens','spring-pop cubic-bezier(0.34, 1.56, 0.64, 1) duration 360ms',NULL,'r2://relay/motion-bezier-sheet.png'),
  ('a_05','m_10','audio','waveform-scrub-test.wav','audio/wav',153644,4.8,NULL,NULL,'Testing scrub bar precision at one point five X speed with forty eight normalized waveform peaks.','r2://relay/waveform-scrub-test.wav');
`;

export async function createRelayDatabase(): Promise<Database> {
  const SQL = await loadSqlJs();
  const db = new SQL.Database();
  db.run(RELAY_SCHEMA_SQL);
  db.run(RELAY_SEED_SQL);
  return db;
}

export interface SqlExecutionResult { columns: string[]; rows: Array<Array<string | number | Uint8Array | null>>; elapsedMs: number; statementCount: number; error?: string }

export function executeSql(db: Database, sql: string): SqlExecutionResult {
  const trimmed = sql.trim();
  if (!trimmed) return { columns: [], rows: [], elapsedMs: 0, statementCount: 0, error: "Enter a SQL statement to run." };
  const start = performance.now();
  try {
    const results = db.exec(trimmed);
    const elapsedMs = Number((performance.now() - start).toFixed(2));
    if (!results.length) return { columns: ["status"], rows: [["Statement executed successfully (0 rows returned)"]], elapsedMs, statementCount: 1 };
    const last = results[results.length - 1];
    return { columns: last.columns, rows: last.values, elapsedMs, statementCount: results.length };
  } catch (err) {
    return { columns: [], rows: [], elapsedMs: Number((performance.now() - start).toFixed(2)), statementCount: 0, error: err instanceof Error ? err.message : String(err) };
  }
}

export interface TableSchemaInfo { name: string; columns: Array<{ name: string; type: string; pk: boolean; notnull: boolean }>; rowCount: number }

export function getSchemaMetadata(db: Database): TableSchemaInfo[] {
  const res = db.exec("SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name;");
  if (!res.length) return [];
  return res[0].values.map((row) => {
    const name = String(row[0]);
    const info = db.exec(`PRAGMA table_info(${name});`);
    const cnt = db.exec(`SELECT COUNT(*) FROM ${name};`);
    return {
      name,
      columns: info.length ? info[0].values.map((c) => ({ name: String(c[1]), type: String(c[2] || "ANY"), notnull: Number(c[3]) === 1, pk: Number(c[5]) >= 1 })) : [],
      rowCount: cnt.length ? Number(cnt[0].values[0][0]) : 0,
    };
  });
}
