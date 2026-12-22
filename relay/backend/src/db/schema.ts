// Drizzle ORM SQLite schema mirroring migrations/0001_init.sql with end-to-end TypeScript inference
import { sqliteTable, text, integer, real, primaryKey, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

// 1) Core user accounts table: `enum` narrows inferred TS union types to "admin" | "member"
export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  handle: text("handle").notNull().unique(),
  role: text("role", { enum: ["admin", "member"] }).notNull().default("member"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

// 2) 1-to-1 profiles table referencing users.id with automatic cascade deletion
export const profiles = sqliteTable("profiles", {
  userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  displayName: text("display_name").notNull(),
  bio: text("bio").notNull().default(""),
  statusText: text("status_text").notNull().default("Online"),
  accentColor: text("accent_color").notNull().default("#6366f1"),
  avatarUrl: text("avatar_url"), // Nullable R2 path (/api/media/avatars/...) or https:// URL; null shows initials
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
});

// 3) Unified conversations table storing both 1-on-1 DMs and 3+ person groups
export const conversations = sqliteTable("conversations", {
  id: text("id").primaryKey(),
  kind: text("kind", { enum: ["dm", "group"] }).notNull(),
  title: text("title"), // Nullable because 1-on-1 DMs derive their title from the peer's profile
  createdBy: text("created_by").notNull().references(() => users.id),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
});

// 4) Many-to-many junction table using Drizzle's modern array-syntax 3rd argument for composite primary keys
export const conversationMembers = sqliteTable(
  "conversation_members",
  {
    conversationId: text("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    memberRole: text("member_role", { enum: ["owner", "admin", "member"] }).notNull().default("member"),
  },
  (table) => [primaryKey({ columns: [table.conversationId, table.userId] })]
);

// 5) Chat messages table paired with a composite B-Tree index for O(log N) keyset pagination
export const messages = sqliteTable(
  "messages",
  {
    id: text("id").primaryKey(),
    conversationId: text("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
    senderId: text("sender_id").notNull().references(() => users.id),
    body: text("body").notNull(),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [index("idx_messages_conv_time").on(table.conversationId, table.createdAt)]
);

// 6) Image & audio attachment metadata (binary objects live in R2; OCR/transcripts feed group search)
export const attachments = sqliteTable("attachments", {
  id: text("id").primaryKey(),
  messageId: text("message_id").notNull().references(() => messages.id, { onDelete: "cascade" }),
  kind: text("kind", { enum: ["image", "audio"] }).notNull(),
  filename: text("filename").notNull(),
  mimeType: text("mime_type").notNull(),
  byteSize: integer("byte_size").notNull(),
  durationSec: real("duration_sec"),
  peaksJson: text("peaks_json"),
  caption: text("caption"),
  ocrText: text("ocr_text"),
  transcript: text("transcript"),
  storageKey: text("storage_key").notNull(),
});
