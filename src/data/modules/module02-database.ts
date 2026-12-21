import type { CurriculumModule } from "../types";

export const module02: CurriculumModule = {
  id: "mod-02",
  number: 2,
  title: "SQLite, Drizzle & PostgreSQL Deep Dive",
  shortTitle: "Database",
  description:
    "Build Relay's complete persistence layer—schema DDL, constraints, CRUD, upserts, atomic transactions, joins, keyset pagination, composite indexes, analytics CTEs/window functions, and full-text search.",
  accent: "cyan",
  icon: "Database",
  lessons: [
    {
      id: "l-2-1",
      slug: "relational-modeling-ddl",
      moduleId: "mod-02",
      number: "2.1",
      title: "Relational Modeling, DDL & Constraints",
      subtitle:
        "Design Relay's normalized schema with primary/foreign keys, ON DELETE CASCADE, CHECK/UNIQUE constraints, STRICT tables, and WAL mode.",
      durationMinutes: 16,
      difficulty: "Beginner",
      relayFeatures: ["accounts", "profiles", "direct-messages", "group-chats", "media-upload"],
      stackDimensions: ["database"],
      embeddedLab: "sql-workbench",
      walkthrough: {
        previousRecap:
          "In Module 1 we scaffolded Relay, defined our shared TypeScript types and Zod 4 validators, and added portable crypto/stream utilities.",
        buildGoal:
          "Create Relay's core database schema (`users`, `profiles`, `conversations`, `conversation_members`, `messages`, `attachments`) using DDL constraints that protect data integrity automatically.",
        milestoneAfter:
          "Relay's database schema is ready to store accounts, profiles, 1-on-1 DMs, 3+ person groups, and media metadata—and you can query it live in the SQLite Workbench below.",
        createdFiles: [
          { path: "backend/{dbInitFile}", note: "Core Relay relational tables, foreign keys, CHECK constraints, and composite message index." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "schema-design",
          heading: "DDL, Normalization & Database Constraints",
          paragraphs: [
            "**DDL (Data Definition Language)** is the subset of SQL (`CREATE TABLE`, `ALTER TABLE`, `CREATE INDEX`) that defines the structure of your database rather than reading or writing rows. Good schema constraints let the database itself reject corrupt data—even if a bug slips past your API.",
            "Relay **normalizes** both 1-on-1 direct messages and 3+ person group chats into the exact same `conversations` table plus a many-to-many **junction table** (`conversation_members`). That single decision eliminates duplicated messaging logic: pagination, search, authorization, and attachment queries work identically whether a thread has 2 people or 200.",
            "In standard local SQLite (`node:sqlite` or the SQLite CLI), foreign key enforcement is OFF by default for historical compatibility—always run `PRAGMA foreign_keys = ON;` on every local connection so `ON DELETE CASCADE` cleans up profiles, memberships, and attachments automatically, and enable **WAL (`Write-Ahead Logging`)** mode (`PRAGMA journal_mode = WAL;`) for concurrent reads. By contrast, **Cloudflare D1 enforces `PRAGMA foreign_keys = ON` globally by default** (and manages journaling automatically); if a D1 migration ever needs to reorder rows, use `PRAGMA defer_foreign_keys = ON;` inside a batch rather than turning foreign keys off.",
          ],
          bullets: [
            "**`PRIMARY KEY`** — uniquely identifies every row (can be a composite key like `(conversation_id, user_id)` so a user cannot join the same group twice).",
            "**`FOREIGN KEY ... REFERENCES ... ON DELETE CASCADE`** — links child rows to a parent row and automatically deletes orphans when the parent disappears.",
            "**`UNIQUE` & `CHECK`** — enforce invariants like unique `@handle` names, non-empty file sizes (`byte_size > 0`), and valid enum values (`kind IN ('dm', 'group')`).",
          ],
        },
        {
          type: "diagram",
          diagramId: "er-schema",
          title: "Relay Entity-Relationship Schema",
          caption:
            "Click any table to review its primary keys, foreign keys, and role in the messaging app.",
        },
        {
          type: "adaptiveCode",
          title: "Step 1: Define Relay's Core Tables",
          description:
            "Switch between Raw SQLite DDL, Drizzle ORM TypeScript schemas, and PostgreSQL DDL.",
          dimension: "database",
          variants: {
            sqlite: {
              label: "Raw SQLite",
              language: "sql",
              filename: "backend/migrations/0001_init.sql",
              code: `-- Enable foreign key enforcement (required per SQLite connection!)
PRAGMA foreign_keys = ON;
-- Write-Ahead Logging lets concurrent reads happen without blocking writes
PRAGMA journal_mode = WAL;

-- Core identity table referenced by sessions, profiles, memberships, and messages
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,                                   -- Prevent duplicate accounts
  handle TEXT NOT NULL UNIQUE CHECK (length(handle) >= 2),      -- Enforce min handle length
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 1-to-1 mutable profile table; deleting a user cascades and deletes their profile
CREATE TABLE profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  bio TEXT NOT NULL DEFAULT '',
  status_text TEXT NOT NULL DEFAULT 'Online',
  accent_color TEXT NOT NULL DEFAULT '#6366f1',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Unifies 1-on-1 DMs (title is NULL) and 3+ person group chats under one ID
CREATE TABLE conversations (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('dm', 'group')),
  title TEXT,
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Many-to-many junction table: composite PRIMARY KEY prevents duplicate membership
CREATE TABLE conversation_members (
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  member_role TEXT NOT NULL DEFAULT 'member' CHECK (member_role IN ('owner', 'admin', 'member')),
  PRIMARY KEY (conversation_id, user_id)
);

-- Chat messages ordered by Unix epoch seconds for fast numeric cursor pagination
CREATE TABLE messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES users(id),
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

-- Media metadata + searchable OCR/transcript text; actual binary lives in R2/disk
CREATE TABLE attachments (
  id TEXT PRIMARY KEY,
  message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('image', 'audio')),
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  byte_size INTEGER NOT NULL CHECK (byte_size > 0), -- Reject empty 0-byte uploads
  caption TEXT,
  ocr_text TEXT,
  transcript TEXT,
  storage_key TEXT NOT NULL
);

-- Composite B-Tree index powering instant keyset pagination (explained in Lesson 2.3)
CREATE INDEX idx_messages_conv_time ON messages(conversation_id, created_at DESC);`,
            },
            drizzle: {
              label: "Drizzle ORM",
              language: "typescript",
              filename: "backend/src/db/schema.ts",
              code: `// Drizzle lets you define SQLite tables in TypeScript so queries are fully type-checked
import { sqliteTable, text, integer, primaryKey, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

// Each sqliteTable("table_name", columns) maps 1-to-1 to a real SQL CREATE TABLE statement
export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  handle: text("handle").notNull().unique(),
  // Restricts the TS type to "admin" | "member" automatically
  role: text("role", { enum: ["admin", "member"] }).notNull().default("member"),
  createdAt: text("created_at").notNull().default(sql\`(datetime('now'))\`),
});

// 1-to-1 profile table referencing users.id with automatic cascade on delete
export const profiles = sqliteTable("profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  displayName: text("display_name").notNull(),
  bio: text("bio").notNull().default(""),
  statusText: text("status_text").notNull().default("Online"),
  accentColor: text("accent_color").notNull().default("#6366f1"),
  updatedAt: text("updated_at").notNull().default(sql\`(datetime('now'))\`),
});

// Conversations cover both DMs and 3+ person groups
export const conversations = sqliteTable("conversations", {
  id: text("id").primaryKey(),
  kind: text("kind", { enum: ["dm", "group"] }).notNull(),
  title: text("title"), // Nullable because 1-on-1 DMs derive their title from the peer
  createdBy: text("created_by").notNull().references(() => users.id),
  createdAt: text("created_at").notNull().default(sql\`(datetime('now'))\`),
});

// Third argument returns an array of table-level constraints (composite PK, indexes)
export const conversationMembers = sqliteTable(
  "conversation_members",
  {
    conversationId: text("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    memberRole: text("member_role", { enum: ["owner", "admin", "member"] })
      .notNull()
      .default("member"),
  },
  (table) => [primaryKey({ columns: [table.conversationId, table.userId] })]
);

// Messages table with a composite index on (conversation_id, created_at)
export const messages = sqliteTable(
  "messages",
  {
    id: text("id").primaryKey(),
    conversationId: text("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    senderId: text("sender_id").notNull().references(() => users.id),
    body: text("body").notNull(),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [index("idx_messages_conv_time").on(table.conversationId, table.createdAt)]
);`,
            },
            postgres: {
              label: "PostgreSQL",
              language: "sql",
              filename: "backend/migrations/0001_init_pg.sql",
              code: `-- PostgreSQL supports first-class named ENUM types and timezone-aware TIMESTAMPTZ
CREATE TYPE user_role AS ENUM ('admin', 'member');
CREATE TYPE conversation_kind AS ENUM ('dm', 'group');
CREATE TYPE member_role AS ENUM ('owner', 'admin', 'member');
CREATE TYPE attachment_kind AS ENUM ('image', 'audio');

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  handle TEXT NOT NULL UNIQUE CHECK (char_length(handle) >= 2), -- char_length counts Unicode chars
  role user_role NOT NULL DEFAULT 'member',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()                  -- Always store UTC timestamps
);

-- 1-to-1 profile row automatically removed if the parent user is deleted
CREATE TABLE profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  bio TEXT NOT NULL DEFAULT '',
  status_text TEXT NOT NULL DEFAULT 'Online',
  accent_color TEXT NOT NULL DEFAULT '#6366f1',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE conversations (
  id TEXT PRIMARY KEY,
  kind conversation_kind NOT NULL,
  title TEXT,
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Composite PRIMARY KEY guarantees one membership row per (conversation, user)
CREATE TABLE conversation_members (
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role member_role NOT NULL DEFAULT 'member',
  PRIMARY KEY (conversation_id, user_id)
);

-- BIGINT holds millisecond or second Unix timestamps safely past year 2038
CREATE TABLE messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES users(id),
  body TEXT NOT NULL,
  created_at BIGINT NOT NULL
);

-- Composite B-Tree index for instant newest-first thread pagination
CREATE INDEX idx_messages_conv_time ON messages(conversation_id, created_at DESC);`,
            },
          },
        },
      ],
      quiz: [
        {
          question: "Which PRAGMA must you enable in SQLite so `ON DELETE CASCADE` is enforced?",
          options: [
            "PRAGMA wal_autocheckpoint = 1;",
            "PRAGMA foreign_keys = ON;",
            "PRAGMA cache_size = 2000;",
            "PRAGMA strict_types = ON;",
          ],
          correctIndex: 1,
          explanation:
            "SQLite defaults `foreign_keys` to OFF per connection for backwards compatibility. Always enable it so relational integrity and cascading deletes execute.",
        },
      ],
    },
    {
      id: "l-2-2",
      slug: "crud-upserts-transactions",
      moduleId: "mod-02",
      number: "2.2",
      title: "CRUD, Upserts, RETURNING & Transactions",
      subtitle:
        "Implement Relay's profile upsert and atomic 3+ person group creation with injection-proof parameterized queries and ACID safety.",
      durationMinutes: 15,
      difficulty: "Beginner",
      relayFeatures: ["accounts", "profiles", "group-chats"],
      stackDimensions: ["database"],
      walkthrough: {
        previousRecap:
          "In Lesson 2.1 we created Relay's core relational tables and constraints.",
        buildGoal:
          "Write our first database write helpers (`upsertProfile` and `createGroup`) using parameterized bindings, `ON CONFLICT DO UPDATE`, `RETURNING`, and multi-table transactions.",
        milestoneAfter:
          "Relay can safely create or update user profiles in one query and create 3+ person groups atomically without leaving orphaned rows.",
        createdFiles: [
          { path: "backend/{dbQueriesFile}", note: "Parameterized profile upsert, atomic group creation, pagination, and stats queries." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "crud-upserts-acid",
          heading: "CRUD, Upserts, Parameterized Queries & ACID Transactions",
          paragraphs: [
            "**CRUD** stands for the four fundamental data operations: **C**reate (`INSERT`), **R**ead (`SELECT`), **U**pdate (`UPDATE`), and **D**elete (`DELETE`). Never interpolate user input directly into SQL strings (`VALUES ('${bio}')`)—an attacker typing `'); DROP TABLE users; --` would execute arbitrary SQL (**SQL injection**). Instead, pass placeholders (`?` in SQLite or `$1` in Postgres) and bind user values separately.",
            "An **Upsert** (*Update or Insert*, written `INSERT ... ON CONFLICT(user_id) DO UPDATE`) atomically creates a row if it does not exist or updates it if it already does—with `excluded.<col>` referring to the incoming values you tried to insert. Appending **`RETURNING *`** hands back the saved row immediately so you avoid a second `SELECT` round-trip.",
            "Creating a 3+ person group touches two tables (`conversations` and `conversation_members`). Wrapping those writes in an **ACID transaction** (**A**tomicity, **C**onsistency, **I**solation, **D**urability) guarantees either *every* statement succeeds or *none* of them take effect. In local SQLite or PostgreSQL you write explicit `BEGIN ... COMMIT` / `ROLLBACK` blocks—however, **Cloudflare D1 rejects interactive `BEGIN` statements** over its serverless RPC boundary and instead provides **`db.batch([...])`**, which runs every queued statement inside a single atomic SQLite transaction (and rolls back the entire batch if any statement fails).",
          ],
        },
        {
          type: "adaptiveCode",
          title: "Step 1: Implement Profile Upsert & Atomic Group Creation",
          dimension: "database",
          variants: {
            sqlite: {
              label: "Raw SQLite",
              language: "typescript",
              filename: "backend/src/db/queries.ts",
              code: `// 1) Profile UPSERT: inserts on first login, updates on subsequent edits—in ONE round-trip
export async function upsertProfile(db: D1Database, input: {
  userId: string; displayName: string; bio: string; statusText: string;
}) {
  return db
    .prepare(\`
      INSERT INTO profiles (user_id, display_name, bio, status_text, updated_at)
      VALUES (?, ?, ?, ?, datetime('now'))
      -- If user_id already exists, overwrite with the incoming ("excluded") values
      ON CONFLICT(user_id) DO UPDATE SET
        display_name = excluded.display_name,
        bio = excluded.bio,
        status_text = excluded.status_text,
        updated_at = datetime('now')
      -- Return the saved row directly so we don't need a second SELECT query
      RETURNING *;
    \`)
    // Positional '?' binding protects against SQL injection
    .bind(input.userId, input.displayName, input.bio, input.statusText)
    .first();
}

// 2) Atomic 3+ person group creation using D1 batch (runs inside an implicit transaction)
export async function createGroup(db: D1Database, title: string, ownerId: string, otherIds: string[]) {
  // Deduplicate member IDs so the creator isn't inserted twice
  const uniqueMembers = Array.from(new Set([ownerId, ...otherIds]));
  if (uniqueMembers.length < 3) {
    throw new Error("Groups require at least 3 distinct members.");
  }

  const convId = crypto.randomUUID(); // Generate a globally unique conversation ID
  const stmts = [
    // Statement 1: create the group conversation row
    db.prepare(\`INSERT INTO conversations (id, kind, title, created_by) VALUES (?, 'group', ?, ?)\`)
      .bind(convId, title, ownerId),
    // Statements 2..N: add every participant to the junction table with their role
    ...uniqueMembers.map((uid) =>
      db.prepare(\`INSERT INTO conversation_members (conversation_id, user_id, member_role) VALUES (?, ?, ?)\`)
        .bind(convId, uid, uid === ownerId ? "owner" : "member")
    ),
  ];

  // If ANY insert fails (e.g., invalid user_id FK), D1 rolls back the entire batch
  await db.batch(stmts);
  return { id: convId, memberCount: uniqueMembers.length };
}`,
            },
            drizzle: {
              label: "Drizzle ORM",
              language: "typescript",
              filename: "backend/src/db/queries.drizzle.ts",
              code: `import { sql } from "drizzle-orm";
import { conversations, conversationMembers, profiles } from "./schema";

// 1) Type-safe Drizzle UPSERT: column names are checked at compile time
export async function upsertProfile(db: DrizzleD1, input: {
  userId: string; displayName: string; bio: string; statusText: string;
}) {
  // Destructure the single returned row from .returning()
  const [row] = await db
    .insert(profiles)
    .values({ ...input })
    .onConflictDoUpdate({
      target: profiles.userId, // Unique/PK column that triggers the update branch
      set: {
        displayName: input.displayName,
        bio: input.bio,
        statusText: input.statusText,
        updatedAt: sql\`datetime('now')\`, // Raw SQL expression for server-side timestamp
      },
    })
    .returning();
  return row;
}

// 2) Atomic multi-table insert on Cloudflare D1 using Drizzle's db.batch()
// Note: D1 rejects manual BEGIN/COMMIT (so Drizzle's db.transaction() throws on D1);
// db.batch([...]) runs every statement inside ONE atomic SQLite transaction automatically!
export async function createGroup(db: DrizzleD1, title: string, ownerId: string, otherIds: string[]) {
  const uniqueMembers = Array.from(new Set([ownerId, ...otherIds]));
  if (uniqueMembers.length < 3) throw new Error("Groups require at least 3 members.");
  // Pre-generate IDs before batching so both inserts reference the exact same convId
  const convId = crypto.randomUUID();

  // If ANY insert in the batch fails (e.g., invalid FK), D1 rolls back the whole batch
  await db.batch([
    db.insert(conversations).values({ id: convId, kind: "group", title, createdBy: ownerId }),
    db.insert(conversationMembers).values(
      uniqueMembers.map((userId) => ({
        conversationId: convId,
        userId,
        memberRole: userId === ownerId ? "owner" : "member",
      }))
    ),
  ]);
  return { id: convId, memberCount: uniqueMembers.length };
}`,
            },
            postgres: {
              label: "PostgreSQL",
              language: "sql",
              filename: "backend/src/db/queries.pg.sql",
              code: `-- 1) Parameterized upsert ($1..$4) returning the updated profile in one round-trip
INSERT INTO profiles (user_id, display_name, bio, status_text, updated_at)
VALUES ($1, $2, $3, $4, now())
-- EXCLUDED holds the proposed row values that conflicted with an existing user_id
ON CONFLICT (user_id) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  bio = EXCLUDED.bio,
  status_text = EXCLUDED.status_text,
  updated_at = now()
RETURNING user_id, display_name, bio, status_text, updated_at;

-- 2) Explicit ACID transaction creating a 3+ member group all-or-nothing
BEGIN;
INSERT INTO conversations (id, kind, title, created_by)
VALUES ($1, 'group', $2, $3);

-- unnest() expands a Postgres text[] array parameter ($4) into rows in a single statement
INSERT INTO conversation_members (conversation_id, user_id, role)
SELECT
  $1,
  member_id,
  CASE WHEN member_id = $3 THEN 'owner'::member_role ELSE 'member'::member_role END
FROM unnest($4::text[]) AS member_id;
COMMIT; -- Persists both inserts atomically; any error aborts the whole block`,
            },
          },
        },
      ],
      quiz: [
        {
          question: "What problem does parameterized binding (`?` or `$1`) prevent?",
          options: [
            "Network timeouts",
            "SQL injection attacks where user input alters query syntax",
            "Missing CSS styles",
            "Duplicate browser tabs",
          ],
          correctIndex: 1,
          explanation:
            "Bound parameters are sent separately from the SQL command text, so quotes or keywords inside a message body can never break out into executable SQL.",
        },
      ],
    },
    {
      id: "l-2-3",
      slug: "joins-pagination-indexes",
      moduleId: "mod-02",
      number: "2.3",
      title: "Joins, Keyset Pagination & Composite Indexes",
      subtitle:
        "Fetch paginated Relay chat history with INNER/LEFT joins, composite B-Tree indexes, and EXPLAIN QUERY PLAN.",
      durationMinutes: 15,
      difficulty: "Intermediate",
      relayFeatures: ["direct-messages", "group-chats"],
      stackDimensions: ["database"],
      walkthrough: {
        previousRecap:
          "In Lesson 2.2 we added profile upserts and atomic group creation writes.",
        buildGoal:
          "Write Relay's chat-history query joining `messages`, `users`, `profiles`, and `attachments` with constant-time keyset pagination.",
        milestoneAfter:
          "Relay can fetch infinite-scroll DM and group chat pages in sub-millisecond time without scanning old history.",
        createdFiles: [],
        modifiedFiles: [
          { path: "backend/{dbQueriesFile}", note: "Adds keyset-paginated chat history query joining sender profiles and optional attachments." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "joins-and-indexes",
          heading: "INNER JOIN vs. LEFT JOIN, Keyset Cursors & Composite Indexes",
          paragraphs: [
            "An **`INNER JOIN`** returns only rows that have a match in *both* tables—perfect for joining `messages` to `users` and `profiles`, because every message always has a sender. A **`LEFT JOIN`** keeps *every* row from the left table (`messages`) even when no matching row exists on the right (`attachments`), filling the attachment columns with `NULL` for text-only messages.",
            "`LIMIT 30 OFFSET 9000` forces the database to scan and discard 9,000 rows on every scroll—and causes duplicate messages whenever a new message arrives. **Keyset (cursor) pagination** instead asks for rows older than the last seen timestamp: `WHERE conversation_id = ? AND created_at < ? ORDER BY created_at DESC LIMIT 30`.",
            "Our **composite B-Tree index** `idx_messages_conv_time(conversation_id, created_at DESC)` sorts rows first by `conversation_id` and within each conversation by newest `created_at`. Because of the **leftmost-prefix rule**, SQLite jumps straight to the exact conversation and timestamp cursor in $O(\\log N)$ time. Running `EXPLAIN QUERY PLAN` verifies you see `SEARCH messages USING INDEX` rather than a slow full-table `SCAN messages`.",
          ],
        },
        {
          type: "adaptiveCode",
          title: "Step 1: Query a Paginated Chat Thread",
          dimension: "database",
          variants: {
            sqlite: {
              label: "Raw SQLite",
              language: "sql",
              filename: "backend/src/db/queries.ts (thread page)",
              code: `-- Prefix with EXPLAIN QUERY PLAN to confirm idx_messages_conv_time is used (no full SCAN)
SELECT
  m.id,
  m.body,
  m.created_at,
  u.handle AS sender_handle,       -- Sender's unique @handle
  p.display_name AS sender_name,   -- Sender's editable display name
  p.accent_color,
  a.id AS attachment_id,           -- NULL for text-only messages thanks to LEFT JOIN
  a.kind AS attachment_kind,
  a.filename
FROM messages m
-- INNER JOIN: every message is guaranteed to have a valid sender and profile
INNER JOIN users u ON u.id = m.sender_id
INNER JOIN profiles p ON p.user_id = u.id
-- LEFT JOIN: keep text-only messages that have 0 attachments
LEFT JOIN attachments a ON a.message_id = m.id
WHERE m.conversation_id = ?
  -- Cursor condition: pass NULL for the newest page, or the oldest seen timestamp for older pages
  AND (? IS NULL OR m.created_at < ?)
ORDER BY m.created_at DESC
LIMIT 30;`,
            },
            drizzle: {
              label: "Drizzle ORM",
              language: "typescript",
              filename: "backend/src/db/queries.drizzle.ts (thread page)",
              code: `// Drizzle query helpers map directly to SQL operators (=, <, AND, DESC)
import { and, desc, eq, lt } from "drizzle-orm";
import { messages, users, profiles } from "./schema";

export async function getMessagePage(
  db: DrizzleD1,
  conversationId: string,
  beforeTimestamp?: number, // Optional keyset cursor (oldest timestamp from previous page)
  limit = 30
) {
  // Build WHERE filters dynamically—always scope to one conversation
  const conditions = [eq(messages.conversationId, conversationId)];
  if (beforeTimestamp !== undefined) {
    // Only fetch messages strictly older than the cursor
    conditions.push(lt(messages.createdAt, beforeTimestamp));
  }

  return db
    .select({
      // Explicit projection returns a tightly typed object (no SELECT * surprises)
      id: messages.id,
      body: messages.body,
      createdAt: messages.createdAt,
      senderHandle: users.handle,
      senderName: profiles.displayName,
      accentColor: profiles.accentColor,
    })
    .from(messages)
    .innerJoin(users, eq(users.id, messages.senderId))
    .innerJoin(profiles, eq(profiles.userId, users.id))
    .where(and(...conditions))
    .orderBy(desc(messages.createdAt)) // Matches idx_messages_conv_time sort order
    .limit(limit);
}`,
            },
            postgres: {
              label: "PostgreSQL",
              language: "sql",
              filename: "backend/src/db/queries.pg.sql (thread page)",
              code: `-- Postgres can aggregate multiple attachments per message into a clean JSON array
SELECT
  m.id,
  m.body,
  m.created_at,
  u.handle AS sender_handle,
  p.display_name AS sender_name,
  -- COALESCE converts NULL (no attachments) into an empty JSON array '[]'
  COALESCE(
    json_agg(
      json_build_object('id', a.id, 'kind', a.kind, 'filename', a.filename)
    ) FILTER (WHERE a.id IS NOT NULL), -- Skip the NULL row produced by LEFT JOIN
    '[]'::json
  ) AS attachments
FROM messages m
JOIN users u ON u.id = m.sender_id
JOIN profiles p ON p.user_id = u.id
LEFT JOIN attachments a ON a.message_id = m.id
WHERE m.conversation_id = $1
  -- Explicit ::bigint cast lets Postgres plan the cursor comparison cleanly
  AND ($2::bigint IS NULL OR m.created_at < $2::bigint)
GROUP BY m.id, u.handle, p.display_name
ORDER BY m.created_at DESC
LIMIT 30;`,
            },
          },
        },
      ],
      quiz: [
        {
          question: "Why use `LEFT JOIN attachments` instead of `INNER JOIN attachments`?",
          options: [
            "LEFT JOIN is always faster",
            "INNER JOIN would drop all text-only messages that have no attachment rows",
            "SQLite does not support INNER JOIN with 3 tables",
            "LEFT JOIN automatically compresses images",
          ],
          correctIndex: 1,
          explanation:
            "A LEFT JOIN preserves every message even when there is no matching row in `attachments`, returning NULL for the attachment columns on text-only messages.",
        },
      ],
    },
    {
      id: "l-2-4",
      slug: "analytics-ctes-window-functions",
      moduleId: "mod-02",
      number: "2.4",
      title: "Analytics for User Statistics: CTEs & Window Functions",
      subtitle:
        "Power Relay's User Statistics dashboard inside SQL using GROUP BY, CTEs (WITH), and Window Functions (LAG & RANK).",
      durationMinutes: 16,
      difficulty: "Intermediate",
      relayFeatures: ["user-stats"],
      stackDimensions: ["database"],
      walkthrough: {
        previousRecap:
          "In Lesson 2.3 we wrote Relay's paginated chat history query using joins and a composite index.",
        buildGoal:
          "Build Relay's single-round-trip analytics query computing messages sent, media uploaded, average reply latency, and team leaderboard rank.",
        milestoneAfter:
          "Relay's User Statistics backend query is complete and ready to feed the frontend dashboard in Module 5.3.",
        createdFiles: [],
        modifiedFiles: [
          { path: "backend/{dbQueriesFile}", note: "Adds CTE + Window Function analytics query powering Relay's User Statistics dashboard." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "sql-analytics",
          heading: "CTEs (`WITH`) & Window Functions (`OVER`, `LAG`, `RANK`)",
          paragraphs: [
            "Downloading 50,000 messages into a Cloudflare Worker just to count how many each user sent wastes memory, CPU time, and egress bandwidth. Pushing analytics directly into SQL computes the entire dashboard in milliseconds.",
            "A **CTE (Common Table Expression)** introduced with `WITH name AS (...)` defines a readable, named temporary result set that lives only for the duration of one query—breaking complex analytics into clean, testable steps.",
            "A **Window Function** (`FUNC() OVER (PARTITION BY ... ORDER BY ...)`) calculates a value across a sliding group of related rows *without collapsing them* the way `GROUP BY` does. In Relay, `LAG(created_at) OVER (PARTITION BY conversation_id ORDER BY created_at)` peeks at the *previous* message's timestamp inside the exact same thread so we can measure real reply latency (`created_at - prev_ts`), and `RANK() OVER (ORDER BY message_count DESC)` assigns leaderboard positions cleanly.",
          ],
        },
        {
          type: "adaptiveCode",
          title: "Step 1: Compute User Leaderboard & Average Reply Time",
          dimension: "database",
          variants: {
            sqlite: {
              label: "Raw SQLite",
              language: "sql",
              filename: "backend/src/db/queries.ts (user stats)",
              code: `-- CTE #1: For each message, peek at the previous message in the SAME conversation
WITH message_gaps AS (
  SELECT
    conversation_id,
    sender_id,
    created_at,
    -- PARTITION BY isolates each chat thread; ORDER BY walks chronologically
    LAG(created_at) OVER (PARTITION BY conversation_id ORDER BY created_at) AS prev_ts,
    LAG(sender_id)  OVER (PARTITION BY conversation_id ORDER BY created_at) AS prev_sender
  FROM messages
),
-- CTE #2: Count total unique messages and attachments per user
user_totals AS (
  SELECT
    u.id,
    u.handle,
    -- DISTINCT prevents attachments from multiplying the message count on LEFT JOIN
    COUNT(DISTINCT m.id) AS message_count,
    COUNT(DISTINCT a.id) AS attachment_count
  FROM users u
  LEFT JOIN messages m ON m.sender_id = u.id
  LEFT JOIN attachments a ON a.message_id = m.id
  GROUP BY u.id
)
-- Final projection combining totals, average reply delay, and leaderboard rank
SELECT
  t.handle,
  t.message_count,
  t.attachment_count,
  -- Only measure reply time when the previous message came from a DIFFERENT user
  ROUND(AVG(CASE WHEN g.prev_sender IS NOT NULL AND g.prev_sender != t.id
                 THEN g.created_at - g.prev_ts END), 1) AS avg_reply_sec,
  -- Assign rank 1 to the most active sender
  RANK() OVER (ORDER BY t.message_count DESC) AS activity_rank
FROM user_totals t
LEFT JOIN message_gaps g ON g.sender_id = t.id
GROUP BY t.id
ORDER BY activity_rank ASC;`,
            },
            drizzle: {
              label: "Drizzle ORM",
              language: "typescript",
              filename: "backend/src/db/queries.drizzle.ts (user stats)",
              code: `import { sql } from "drizzle-orm";

// Explicit TypeScript interface matching the SQL column aliases below
export interface UserStatRow {
  handle: string;
  messageCount: number;
  attachmentCount: number;
  avgReplySec: number | null; // NULL if the user hasn't replied to anyone yet
  activityRank: number;
}

// Drizzle's sql\`\` escape hatch lets you run advanced CTEs & window functions with typed output
export async function getUserStats(db: DrizzleD1): Promise<UserStatRow[]> {
  const result = await db.all<UserStatRow>(sql\`
    WITH gaps AS (
      SELECT sender_id, created_at,
        -- Window functions inspect the previous message inside each conversation
        LAG(created_at) OVER (PARTITION BY conversation_id ORDER BY created_at) AS prev_ts,
        LAG(sender_id)  OVER (PARTITION BY conversation_id ORDER BY created_at) AS prev_sender
      FROM messages
    )
    SELECT
      u.handle AS handle,
      COUNT(DISTINCT m.id) AS messageCount,
      COUNT(DISTINCT a.id) AS attachmentCount,
      ROUND(AVG(CASE WHEN g.prev_sender != u.id THEN g.created_at - g.prev_ts END), 1) AS avgReplySec,
      RANK() OVER (ORDER BY COUNT(DISTINCT m.id) DESC) AS activityRank
    FROM users u
    LEFT JOIN messages m ON m.sender_id = u.id
    LEFT JOIN attachments a ON a.message_id = m.id
    LEFT JOIN gaps g ON g.sender_id = u.id
    GROUP BY u.id
    ORDER BY activityRank ASC
  \`);
  return result;
}`,
            },
            postgres: {
              label: "PostgreSQL",
              language: "sql",
              filename: "backend/src/db/queries.pg.sql (user stats)",
              code: `-- CTE computing inter-message timestamps inside each thread
WITH gaps AS (
  SELECT
    sender_id,
    created_at,
    LAG(created_at) OVER (PARTITION BY conversation_id ORDER BY created_at) AS prev_ts,
    LAG(sender_id)  OVER (PARTITION BY conversation_id ORDER BY created_at) AS prev_sender
  FROM messages
)
SELECT
  u.handle,
  COUNT(DISTINCT m.id) AS message_count,
  COUNT(DISTINCT a.id) AS attachment_count,
  -- Postgres supports clean FILTER (WHERE ...) syntax on aggregates instead of CASE
  ROUND(AVG(g.created_at - g.prev_ts) FILTER (WHERE g.prev_sender <> u.id), 1) AS avg_reply_sec,
  -- DENSE_RANK avoids gaps in rank numbers when two users tie
  DENSE_RANK() OVER (ORDER BY COUNT(DISTINCT m.id) DESC) AS activity_rank
FROM users u
LEFT JOIN messages m ON m.sender_id = u.id
LEFT JOIN attachments a ON a.message_id = m.id
LEFT JOIN gaps g ON g.sender_id = u.id
GROUP BY u.id, u.handle
ORDER BY activity_rank ASC;`,
            },
          },
        },
      ],
      quiz: [
        {
          question: "How does `LAG(created_at) OVER (PARTITION BY conversation_id ORDER BY created_at)` differ from `GROUP BY`?",
          options: [
            "It deletes older rows after reading them",
            "It lets you inspect the previous message's timestamp inside the same thread without collapsing rows",
            "It only works on numeric primary keys",
            "It replaces the need for foreign keys",
          ],
          correctIndex: 1,
          explanation:
            "Window functions compute values across neighboring rows in a partition while keeping every original row intact—ideal for calculating inter-message reply gaps.",
        },
      ],
    },
    {
      id: "l-2-5",
      slug: "database-full-text-search",
      moduleId: "mod-02",
      number: "2.5",
      title: "Database Full-Text Search: FTS5 & tsvector",
      subtitle:
        "Add inverted-index search tables, sync triggers, BM25 ranking, and snippet extraction across message bodies and attachment text.",
      durationMinutes: 15,
      difficulty: "Advanced",
      relayFeatures: ["group-search", "media-upload"],
      stackDimensions: ["database"],
      walkthrough: {
        previousRecap:
          "In Lesson 2.4 we added Relay's SQL analytics query for User Statistics.",
        buildGoal:
          "Create Relay's full-text search index combining message text, attachment filenames, and extracted OCR/transcript text, kept up to date automatically.",
        milestoneAfter:
          "Relay's database layer is 100% complete—ready for Module 3's HTTP API routes to read, write, and search it.",
        createdFiles: [
          { path: "backend/{dbFtsFile}", note: "Full-text search virtual table / tsvector index covering message text and attachment metadata." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "db-fts",
          heading: "Inverted Indexes, Sync Triggers & Weighted Relevance",
          paragraphs: [
            "A wildcard `LIKE '%hibernation%'` query cannot use a normal B-Tree index—it scans every row in the table and cannot rank relevance or match word stems (`hibernating` vs `hibernation`). Full-text search solves this with an **inverted index**: a lookup map from each stemmed word directly to the list of message IDs containing it.",
            "SQLite's built-in **`FTS5`** virtual table builds an inverted index automatically, scores hits with **Okapi BM25**, and extracts highlighted previews with `snippet()`. Adding an `AFTER INSERT` **trigger** keeps the FTS5 table synchronized automatically whenever new messages arrive. In PostgreSQL, **`tsvector`** columns paired with **`setweight(..., 'A'|'B'|'C')`** and a **GIN (Generalized Inverted Index)** deliver the same speed and multi-field weighting.",
          ],
        },
        {
          type: "adaptiveCode",
          title: "Step 1: Index Message Bodies & Attachment Metadata",
          dimension: "database",
          variants: {
            sqlite: {
              label: "Raw SQLite (FTS5)",
              language: "sql",
              filename: "backend/migrations/0002_fts5.sql",
              code: `-- Virtual table storing an inverted index across message text and attachment content
CREATE VIRTUAL TABLE search_index USING fts5(
  message_id UNINDEXED,        -- Stored for joining back to messages, not tokenized
  conversation_id UNINDEXED,   -- Used to scope search to a single group or DM
  body,                        -- Column 2: chat message text
  filename,                    -- Column 3: attachment filename (e.g. oauth-pkce-diagram.png)
  attachment_text,             -- Column 4: combined image OCR, caption, and audio transcript
  tokenize = 'porter unicode61' -- Porter stemmer matches "hibernating" when searching "hibernate"
);

-- Database trigger: whenever a message row is inserted, automatically mirror it into FTS5
CREATE TRIGGER trg_messages_fts_ai AFTER INSERT ON messages BEGIN
  INSERT INTO search_index (message_id, conversation_id, body, filename, attachment_text)
  VALUES (new.id, new.conversation_id, new.body, '', '');
END;

-- Weighted BM25 search scoped to one group (note: in SQLite FTS5, LOWER/more negative bm25() = stronger hit!)
SELECT
  message_id,
  -- Extract a 12-token preview around the hit wrapped in [brackets]
  snippet(search_index, 2, '[', ']', '...', 12) AS body_snippet,
  -- Column weights align with table columns: (msg_id=0, conv_id=0, body=1.0, filename=1.35, attachment=1.5)
  bm25(search_index, 0.0, 0.0, 1.0, 1.35, 1.5) AS rank
FROM search_index
WHERE conversation_id = ?
  AND search_index MATCH ?
ORDER BY rank ASC
LIMIT 25;`,
            },
            drizzle: {
              label: "Drizzle ORM",
              language: "typescript",
              filename: "backend/src/db/search.ts",
              code: `import { sql } from "drizzle-orm";

// Safely wrap user input into FTS5 prefix terms so special characters can't cause syntax errors
export async function searchConversationFts(
  db: DrizzleD1,
  conversationId: string,
  userQuery: string
) {
  // Split into words, escape embedded quotes, and append '*' for prefix matching
  const safeQuery = userQuery
    .trim()
    .split(/\\s+/)
    .filter(Boolean)
    .map((term) => \`"\${term.replace(/"/g, '""')}"*\`)
    .join(" ");

  if (!safeQuery) return [];

  // Drizzle's sql\`\` template binds parameters safely even inside raw FTS5 queries
  return db.all<{ messageId: string; bodySnippet: string; rank: number }>(sql\`
    SELECT
      message_id AS messageId,
      snippet(search_index, 2, '<mark>', '</mark>', '...', 14) AS bodySnippet,
      -- Weight attachment text (1.5) and filenames (1.35) higher than body (1.0)
      bm25(search_index, 0.0, 0.0, 1.0, 1.35, 1.5) AS rank
    FROM search_index
    WHERE conversation_id = \${conversationId}
      AND search_index MATCH \${safeQuery}
    ORDER BY rank ASC
    LIMIT 25
  \`);
}`,
            },
            postgres: {
              label: "PostgreSQL (tsvector)",
              language: "sql",
              filename: "backend/migrations/0002_fts_pg.sql",
              code: `-- Add a pre-tokenized tsvector column and a GIN (Generalized Inverted) index
ALTER TABLE messages ADD COLUMN search_vec tsvector;
CREATE INDEX idx_messages_search_gin ON messages USING GIN (search_vec);

-- Populate weighted vectors: Weight A (highest) = OCR/transcript, B = filename, C = message body
UPDATE messages m
SET search_vec =
  setweight(to_tsvector('english', COALESCE(m.body, '')), 'C') ||
  setweight(to_tsvector('english', COALESCE((
    SELECT string_agg(filename, ' ') FROM attachments WHERE message_id = m.id
  ), '')), 'B') ||
  setweight(to_tsvector('english', COALESCE((
    SELECT string_agg(COALESCE(caption,'') || ' ' || COALESCE(ocr_text,'') || ' ' || COALESCE(transcript,''), ' ')
    FROM attachments WHERE message_id = m.id
  ), '')), 'A');

-- websearch_to_tsquery parses natural Google-like queries safely without throwing syntax errors
SELECT id, ts_rank_cd(search_vec, websearch_to_tsquery('english', $2)) AS rank
FROM messages
WHERE conversation_id = $1
  AND search_vec @@ websearch_to_tsquery('english', $2) -- @@ checks inverted index match
ORDER BY rank DESC -- In Postgres, HIGHER ts_rank_cd() means stronger match
LIMIT 25;`,
            },
          },
        },
      ],
      quiz: [
        {
          question: "In SQLite FTS5, how are `bm25()` scores ordered to show the best match FIRST?",
          options: [
            "ORDER BY bm25() DESC (highest first)",
            "ORDER BY bm25() ASC (more negative scores indicate stronger relevance)",
            "ORDER BY bm25() RANDOM()",
            "FTS5 always returns alphabetical order",
          ],
          correctIndex: 1,
          explanation:
            "SQLite's FTS5 `bm25()` returns negative numbers so that the default ascending sort puts the strongest matches first.",
        },
      ],
    },
  ],
};
