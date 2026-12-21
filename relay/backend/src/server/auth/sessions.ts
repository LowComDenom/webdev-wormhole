import { parseCookie, randomToken, sha256Hex } from "../runtime";

const SESSION_COOKIE = "relay_session";
const SESSION_TTL_SEC = 60 * 60 * 24 * 14; // 14 days

export async function createSessionCookie(
  db: D1Database,
  userId: string,
  secure = true
): Promise<string> {
  const rawToken = randomToken(32);
  const tokenHash = await sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_SEC * 1000).toISOString();

  await db
    .prepare("INSERT INTO sessions (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)")
    .bind(crypto.randomUUID(), userId, tokenHash, expiresAt)
    .run();

  const secureFlag = secure ? "; Secure" : "";
  return `${SESSION_COOKIE}=${rawToken}; HttpOnly${secureFlag}; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL_SEC}`;
}

export async function resolveSessionUser(db: D1Database, request: Request): Promise<string | null> {
  const rawToken = parseCookie(request.headers.get("Cookie"), SESSION_COOKIE);
  if (!rawToken) return null;

  const tokenHash = await sha256Hex(rawToken);
  const row = await db
    .prepare("SELECT user_id, expires_at FROM sessions WHERE token_hash = ?")
    .bind(tokenHash)
    .first<{ user_id: string; expires_at: string }>();

  if (!row || new Date(row.expires_at).getTime() <= Date.now()) return null;
  return row.user_id;
}

export async function clearSession(db: D1Database, request: Request): Promise<string> {
  const rawToken = parseCookie(request.headers.get("Cookie"), SESSION_COOKIE);
  if (rawToken) {
    const tokenHash = await sha256Hex(rawToken);
    await db.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(tokenHash).run();
  }
  return `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`;
}
