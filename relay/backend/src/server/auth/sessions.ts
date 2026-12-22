// Opaque 256-bit session tokens stored strictly as SHA-256 hashes in D1 SQLite
import { parseCookie, randomToken, sha256Hex } from "../runtime";

const SESSION_COOKIE = "relay_session";
const SESSION_TTL_SEC = 60 * 60 * 24 * 14; // 14-day session lifetime in seconds

// Mint a fresh session row and return a hardened Set-Cookie header value
export async function createSessionCookie(db: D1Database, userId: string, secure = true): Promise<string> {
  // 1) Generate 32 cryptographically random bytes (256 bits of entropy) for the browser cookie
  const rawToken = randomToken(32);
  const expiresAt = new Date(Date.now() + SESSION_TTL_SEC * 1000).toISOString();

  // 2) Store ONLY the SHA-256 hash in SQLite so a read-only DB leak cannot hijack active sessions
  await db.prepare("INSERT INTO sessions (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)")
    .bind(crypto.randomUUID(), userId, await sha256Hex(rawToken), expiresAt).run();

  // 3) HttpOnly blocks JS theft (XSS), Secure enforces HTTPS, SameSite=Lax blocks cross-site POSTs (CSRF)
  return `${SESSION_COOKIE}=${rawToken}; HttpOnly${secure ? "; Secure" : ""}; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL_SEC}`;
}

// Resolve the authenticated userId from an incoming Request's Cookie header (returns null if invalid/expired)
export async function resolveSessionUser(db: D1Database, request: Request): Promise<string | null> {
  const rawToken = parseCookie(request.headers.get("Cookie"), SESSION_COOKIE);
  if (!rawToken) return null;

  // Hash the incoming cookie token and look up its indexed `token_hash` row in SQLite
  const row = await db.prepare("SELECT user_id, expires_at FROM sessions WHERE token_hash = ?")
    .bind(await sha256Hex(rawToken)).first<{ user_id: string; expires_at: string }>();

  // Reject expired sessions even before a background cleanup job deletes the row
  return row && new Date(row.expires_at).getTime() > Date.now() ? row.user_id : null;
}

// Revoke the active session immediately in SQLite and instruct the browser to expire the cookie
export async function clearSession(db: D1Database, request: Request): Promise<string> {
  const rawToken = parseCookie(request.headers.get("Cookie"), SESSION_COOKIE);
  if (rawToken) {
    await db.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256Hex(rawToken)).run();
  }
  // Max-Age=0 deletes the cookie immediately from the browser's cookie store
  return `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`;
}
