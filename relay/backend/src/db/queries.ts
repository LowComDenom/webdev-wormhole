import type { Attachment, MessageDTO, Profile } from "../shared/types";

export async function upsertProfile(
  db: D1Database,
  input: { userId: string; displayName: string; bio: string; statusText: string; accentColor: string; avatarUrl?: string | null }
): Promise<Profile | null> {
  // Distinguish "avatarUrl omitted" (keep existing photo) from "avatarUrl: null" (explicitly remove photo)
  const hasAvatarField = input.avatarUrl !== undefined;
  return db.prepare(
    `INSERT INTO profiles (user_id, display_name, bio, status_text, accent_color, avatar_url, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(user_id) DO UPDATE SET
       display_name = excluded.display_name, bio = excluded.bio,
       status_text = excluded.status_text, accent_color = excluded.accent_color,
       avatar_url = CASE WHEN ? = 1 THEN excluded.avatar_url ELSE profiles.avatar_url END,
       updated_at = datetime('now')
     RETURNING user_id AS userId, display_name AS displayName, bio, status_text AS statusText,
       accent_color AS accentColor, avatar_url AS avatarUrl, updated_at AS updatedAt;`
  ).bind(
    input.userId, input.displayName, input.bio, input.statusText, input.accentColor,
    input.avatarUrl ?? null, hasAvatarField ? 1 : 0
  ).first<Profile>();
}

// Atomically updates a user's avatar_url while returning the previous URL so callers can prune stale R2 blobs
export async function setProfileAvatar(
  db: D1Database,
  userId: string,
  avatarUrl: string | null
): Promise<{ previousAvatarUrl: string | null; profile: Profile | null }> {
  const existing = await db.prepare("SELECT avatar_url AS avatarUrl FROM profiles WHERE user_id = ?")
    .bind(userId).first<{ avatarUrl: string | null }>();
  const profile = await db.prepare(
    `UPDATE profiles SET avatar_url = ?, updated_at = datetime('now') WHERE user_id = ?
     RETURNING user_id AS userId, display_name AS displayName, bio, status_text AS statusText,
       accent_color AS accentColor, avatar_url AS avatarUrl, updated_at AS updatedAt;`
  ).bind(avatarUrl, userId).first<Profile>();
  return { previousAvatarUrl: existing?.avatarUrl ?? null, profile };
}

export async function createConversationAtomic(db: D1Database, kind: "dm" | "group", ownerId: string, memberIds: string[], title?: string) {
  const unique = Array.from(new Set([ownerId, ...memberIds]));
  if (kind === "group" && unique.length < 3) throw new Error("Group chats require at least 3 distinct members.");
  const id = crypto.randomUUID();
  await db.batch([
    db.prepare("INSERT INTO conversations (id, kind, title, created_by) VALUES (?, ?, ?, ?)").bind(id, kind, title ?? null, ownerId),
    ...unique.map((uid) =>
      db.prepare("INSERT INTO conversation_members (conversation_id, user_id, member_role) VALUES (?, ?, ?)").bind(id, uid, uid === ownerId ? "owner" : "member")
    ),
  ]);
  return { id, kind, title: title ?? null, memberCount: unique.length };
}

export async function isConversationMember(db: D1Database, conversationId: string, userId: string): Promise<boolean> {
  return Boolean(await db.prepare("SELECT 1 FROM conversation_members WHERE conversation_id = ? AND user_id = ?").bind(conversationId, userId).first());
}

export async function getConversationMessages(db: D1Database, conversationId: string, beforeTimestamp?: number, limit = 40): Promise<MessageDTO[]> {
  const rows = (await db.prepare(
    `SELECT m.id, m.conversation_id AS conversationId, m.sender_id AS senderId,
            u.handle AS senderHandle, p.display_name AS senderName, p.avatar_url AS senderAvatarUrl,
            p.accent_color AS accentColor, m.body, m.created_at AS createdAt
     FROM messages m INNER JOIN users u ON u.id = m.sender_id INNER JOIN profiles p ON p.user_id = u.id
     WHERE m.conversation_id = ? AND (? IS NULL OR m.created_at < ?)
     ORDER BY m.created_at DESC LIMIT ?`
  ).bind(conversationId, beforeTimestamp ?? null, beforeTimestamp ?? null, limit).all<Omit<MessageDTO, "attachments">>()).results ?? [];
  if (!rows.length) return [];

  const attRes = await db.prepare(
    `SELECT id, message_id AS messageId, kind, filename, mime_type AS mimeType, byte_size AS byteSize,
            duration_sec AS durationSec, peaks_json AS peaksJson, caption, ocr_text AS ocrText, transcript, storage_key AS storageKey
     FROM attachments WHERE message_id IN (${rows.map(() => "?").join(", ")})`
  ).bind(...rows.map((r) => r.id)).all<Record<string, unknown>>();

  const attByMsg = new Map<string, Attachment[]>();
  for (const raw of attRes.results ?? []) {
    const msgId = String(raw.messageId);
    const base = { id: String(raw.id), filename: String(raw.filename), mimeType: String(raw.mimeType), byteSize: Number(raw.byteSize), storageKey: String(raw.storageKey) };
    const att: Attachment = raw.kind === "image"
      ? { ...base, kind: "image", caption: raw.caption ? String(raw.caption) : undefined, ocrText: raw.ocrText ? String(raw.ocrText) : undefined }
      : { ...base, kind: "audio", durationSec: raw.durationSec ? Number(raw.durationSec) : undefined, peaks: raw.peaksJson ? (JSON.parse(String(raw.peaksJson)) as number[]) : undefined, transcript: raw.transcript ? String(raw.transcript) : undefined };
    attByMsg.set(msgId, [...(attByMsg.get(msgId) ?? []), att]);
  }
  return rows.map((r) => ({ ...r, attachments: attByMsg.get(r.id) ?? [] })).reverse();
}

export async function getUserStatistics(db: D1Database) {
  const res = await db.prepare(
    `WITH message_gaps AS (
       SELECT sender_id, created_at,
         LAG(created_at) OVER (PARTITION BY conversation_id ORDER BY created_at) AS prev_ts,
         LAG(sender_id)  OVER (PARTITION BY conversation_id ORDER BY created_at) AS prev_sender
       FROM messages
     ),
     user_totals AS (
       SELECT u.id, u.handle, p.display_name, p.accent_color, p.avatar_url,
         COUNT(DISTINCT m.id) AS message_count, COUNT(DISTINCT a.id) AS attachment_count
       FROM users u INNER JOIN profiles p ON p.user_id = u.id
       LEFT JOIN messages m ON m.sender_id = u.id LEFT JOIN attachments a ON a.message_id = m.id
       GROUP BY u.id
     )
     SELECT t.handle, t.display_name AS displayName, t.accent_color AS accentColor, t.avatar_url AS avatarUrl,
       t.message_count AS messageCount, t.attachment_count AS attachmentCount,
       ROUND(AVG(CASE WHEN g.prev_sender IS NOT NULL AND g.prev_sender != t.id THEN g.created_at - g.prev_ts END), 1) AS avgReplySec,
       RANK() OVER (ORDER BY t.message_count DESC) AS activityRank
     FROM user_totals t LEFT JOIN message_gaps g ON g.sender_id = t.id
     GROUP BY t.id ORDER BY activityRank ASC;`
  ).all();
  return res.results ?? [];
}
