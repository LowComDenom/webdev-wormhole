import type { CurriculumModule } from "../types";

export const module02: CurriculumModule = {
  id: "mod-02",
  number: 2,
  title: "SQLite, Drizzle & PostgreSQL Deep Dive",
  shortTitle: "Database",
  description:
    "Master fundamental database operations—DDL, constraints, CRUD, upserts, transactions, joins, keyset pagination, indexes, CTEs, window functions, and full-text search.",
  accent: "cyan",
  icon: "Database",
  lessons: [
    {
      id: "l-2-1",
      slug: "relational-modeling-ddl",
      moduleId: "mod-02",
      number: "2.1",
      title: "Relational Modeling, DDL & Constraints",
      subtitle: "Design Relay's normalized schema with primary/foreign keys, CHECK constraints, cascades, and WAL mode.",
      durationMinutes: 16,
      difficulty: "Beginner",
      relayFeatures: ["accounts", "profiles", "direct-messages", "group-chats", "media-upload"],
      stackDimensions: ["database"],
      embeddedLab: "sql-workbench",
      sections: [
        {
          type: "prose",
          id: "schema-design",
          heading: "Why Normalize a Messaging Schema?",
          paragraphs: [
            "Relay models both 1-on-1 direct messages and 3+ person group chats using the exact same `conversations` + `conversation_members` junction table. That single design decision eliminates duplicated messaging logic: pagination, search, read receipts, and attachment queries work identically regardless of whether a thread has 2 participants or 200.",
            "In SQLite, foreign key enforcement is OFF by default for historical compatibility—always run `PRAGMA foreign_keys = ON;` on every connection so `ON DELETE CASCADE` actually cleans up profiles, memberships, and attachments when a user or conversation is deleted. For modern strict typing, you can also append `STRICT` to table definitions—and on **Node.js 24/26**, you can run SQLite locally with zero native packages using the built-in `node:sqlite` (`DatabaseSync`) module before deploying to Cloudflare D1.",
          ],
        },
        {
          type: "diagram",
          diagramId: "er-schema",
          title: "Relay Entity-Relationship Schema",
          caption: "Click any table to review its primary keys, foreign keys, and role in the messaging app.",
        },
        {
          type: "adaptiveCode",
          title: "Creating Relay's Core Tables",
          description: "Switch between Raw SQLite DDL, Drizzle ORM schema definitions, and PostgreSQL.",
          dimension: "database",
          variants: {
            sqlite: {
              label: "Raw SQLite",
              language: "sql",
              filename: "migrations/0001_init.sql",
              code: `PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL; -- allows concurrent readers + 1 writer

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
  PRIMARY KEY (conversation_id, user_id)
);

CREATE TABLE messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES users(id),
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE attachments (
  id TEXT PRIMARY KEY,
  message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('image', 'audio')),
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  byte_size INTEGER NOT NULL CHECK (byte_size > 0),
  caption TEXT,
  ocr_text TEXT,
  transcript TEXT,
  storage_key TEXT NOT NULL
);`,
            },
            drizzle: {
              label: "Drizzle ORM",
              language: "typescript",
              filename: "src/db/schema.ts",
              code: `import { sqliteTable, text, integer, primaryKey, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  handle: text("handle").notNull().unique(),
  role: text("role", { enum: ["admin", "member"] }).notNull().default("member"),
  createdAt: text("created_at").notNull().default(sql\`(datetime('now'))\`),
});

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

export const conversations = sqliteTable("conversations", {
  id: text("id").primaryKey(),
  kind: text("kind", { enum: ["dm", "group"] }).notNull(),
  title: text("title"),
  createdBy: text("created_by").notNull().references(() => users.id),
  createdAt: text("created_at").notNull().default(sql\`(datetime('now'))\`),
});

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
              filename: "migrations/0001_init_pg.sql",
              code: `CREATE TYPE user_role AS ENUM ('admin', 'member');
CREATE TYPE conversation_kind AS ENUM ('dm', 'group');
CREATE TYPE member_role AS ENUM ('owner', 'admin', 'member');
CREATE TYPE attachment_kind AS ENUM ('image', 'audio');

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  handle TEXT NOT NULL UNIQUE CHECK (char_length(handle) >= 2),
  role user_role NOT NULL DEFAULT 'member',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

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

CREATE TABLE conversation_members (
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role member_role NOT NULL DEFAULT 'member',
  PRIMARY KEY (conversation_id, user_id)
);

CREATE TABLE messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES users(id),
  body TEXT NOT NULL,
  created_at BIGINT NOT NULL
);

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
      subtitle: "Write injection-proof parameterized queries and atomic multi-table operations.",
      durationMinutes: 14,
      difficulty: "Beginner",
      relayFeatures: ["accounts", "profiles", "group-chats"],
      stackDimensions: ["database"],
      sections: [
        {
          type: "prose",
          id: "transactions",
          heading: "Why Creating a Group Chat Needs a Transaction",
          paragraphs: [
            "Creating a group conversation touches two tables: inserting the row in `conversations` and inserting 3+ rows in `conversation_members`. Without a transaction, a crash or constraint error halfway through would leave an orphaned empty group with zero members.",
            "Wrapping both writes in an ACID transaction (`BEGIN ... COMMIT`, with `ROLLBACK` on error) guarantees all-or-nothing durability. On Cloudflare D1, `db.batch([...])` executes statements inside a single implicit atomic transaction!",
          ],
        },
        {
          type: "adaptiveCode",
          title: "Atomic Group Creation + Profile Upsert",
          dimension: "database",
          variants: {
            sqlite: {
              label: "Raw SQLite",
              language: "typescript",
              filename: "src/db/queries.ts",
              code: `// 1) Profile UPSERT using ON CONFLICT + RETURNING
export async function upsertProfile(db: D1Database, input: {
  userId: string; displayName: string; bio: string; statusText: string;
}) {
  return db
    .prepare(\`
      INSERT INTO profiles (user_id, display_name, bio, status_text, updated_at)
      VALUES (?, ?, ?, ?, datetime('now'))
      ON CONFLICT(user_id) DO UPDATE SET
        display_name = excluded.display_name,
        bio = excluded.bio,
        status_text = excluded.status_text,
        updated_at = datetime('now')
      RETURNING *;
    \`)
    .bind(input.userId, input.displayName, input.bio, input.statusText)
    .first();
}

// 2) Atomic 3+ person group creation using D1 batch (implicit transaction)
export async function createGroup(db: D1Database, title: string, ownerId: string, otherIds: string[]) {
  const uniqueMembers = Array.from(new Set([ownerId, ...otherIds]));
  if (uniqueMembers.length < 3) {
    throw new Error("Groups require at least 3 distinct members.");
  }
  const convId = crypto.randomUUID();
  const stmts = [
    db.prepare(\`INSERT INTO conversations (id, kind, title, created_by) VALUES (?, 'group', ?, ?)\`)
      .bind(convId, title, ownerId),
    ...uniqueMembers.map((uid) =>
      db.prepare(\`INSERT INTO conversation_members (conversation_id, user_id, member_role) VALUES (?, ?, ?)\`)
        .bind(convId, uid, uid === ownerId ? "owner" : "member")
    ),
  ];
  await db.batch(stmts);
  return { id: convId, memberCount: uniqueMembers.length };
}`,
            },
            drizzle: {
              label: "Drizzle ORM",
              language: "typescript",
              filename: "src/db/queries.drizzle.ts",
              code: `import { sql } from "drizzle-orm";
import { conversations, conversationMembers, profiles } from "./schema";

export async function upsertProfile(db: DrizzleD1, input: {
  userId: string; displayName: string; bio: string; statusText: string;
}) {
  const [row] = await db
    .insert(profiles)
    .values({ ...input })
    .onConflictDoUpdate({
      target: profiles.userId,
      set: {
        displayName: input.displayName,
        bio: input.bio,
        statusText: input.statusText,
        updatedAt: sql\`datetime('now')\`,
      },
    })
    .returning();
  return row;
}

export async function createGroup(db: DrizzleD1, title: string, ownerId: string, otherIds: string[]) {
  const uniqueMembers = Array.from(new Set([ownerId, ...otherIds]));
  if (uniqueMembers.length < 3) throw new Error("Groups require at least 3 members.");
  const convId = crypto.randomUUID();

  await db.transaction(async (tx) => {
    await tx.insert(conversations).values({ id: convId, kind: "group", title, createdBy: ownerId });
    await tx.insert(conversationMembers).values(
      uniqueMembers.map((userId) => ({
        conversationId: convId,
        userId,
        memberRole: userId === ownerId ? "owner" : "member",
      }))
    );
  });
  return { id: convId, memberCount: uniqueMembers.length };
}`,
            },
            postgres: {
              label: "PostgreSQL",
              language: "sql",
              filename: "src/db/queries.pg.sql",
              code: `-- 1) Safe parameterized upsert returning the updated profile
INSERT INTO profiles (user_id, display_name, bio, status_text, updated_at)
VALUES ($1, $2, $3, $4, now())
ON CONFLICT (user_id) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  bio = EXCLUDED.bio,
  status_text = EXCLUDED.status_text,
  updated_at = now()
RETURNING user_id, display_name, bio, status_text, updated_at;

-- 2) Atomic transaction creating a 3+ member group
BEGIN;
INSERT INTO conversations (id, kind, title, created_by)
VALUES ($1, 'group', $2, $3);

INSERT INTO conversation_members (conversation_id, user_id, role)
SELECT $1, member_id, CASE WHEN member_id = $3 THEN 'owner'::member_role ELSE 'member'::member_role END
FROM unnest($4::text[]) AS member_id;
COMMIT;`,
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
      subtitle: "Fetch chat history in constant time and inspect query plans with EXPLAIN QUERY PLAN.",
      durationMinutes: 15,
      difficulty: "Intermediate",
      relayFeatures: ["direct-messages", "group-chats"],
      stackDimensions: ["database"],
      sections: [
        {
          type: "prose",
          id: "keyset-vs-offset",
          heading: "Why Keyset (Cursor) Pagination Beats OFFSET",
          paragraphs: [
            "`LIMIT 30 OFFSET 9000` forces the database to scan and discard 9,000 rows on every page scroll—and shifts messages awkwardly whenever a new message arrives. Keyset pagination uses the last seen timestamp (and tie-breaking `id`) as a cursor: `WHERE conversation_id = ? AND created_at < ? ORDER BY created_at DESC LIMIT 30`.",
            "Paired with a composite index on `(conversation_id, created_at DESC)`, SQLite jumps directly to the cursor inside the B-Tree and reads only the 30 rows it needs.",
          ],
        },
        {
          type: "adaptiveCode",
          title: "Paginated Group Thread with Sender Profile & Attachment Joins",
          dimension: "database",
          variants: {
            sqlite: {
              label: "Raw SQLite",
              language: "sql",
              filename: "queries/thread-page.sql",
              code: `-- Verify index usage with: EXPLAIN QUERY PLAN <query>
SELECT
  m.id,
  m.body,
  m.created_at,
  u.handle AS sender_handle,
  p.display_name AS sender_name,
  p.accent_color,
  a.id AS attachment_id,
  a.kind AS attachment_kind,
  a.filename
FROM messages m
INNER JOIN users u ON u.id = m.sender_id
INNER JOIN profiles p ON p.user_id = u.id
LEFT JOIN attachments a ON a.message_id = m.id
WHERE m.conversation_id = ?
  AND (? IS NULL OR m.created_at < ?)
ORDER BY m.created_at DESC
LIMIT 30;`,
            },
            drizzle: {
              label: "Drizzle ORM",
              language: "typescript",
              filename: "src/db/messages.ts",
              code: `import { and, desc, eq, lt } from "drizzle-orm";
import { messages, users, profiles } from "./schema";

export async function getMessagePage(
  db: DrizzleD1,
  conversationId: string,
  beforeTimestamp?: number,
  limit = 30
) {
  const conditions = [eq(messages.conversationId, conversationId)];
  if (beforeTimestamp !== undefined) {
    conditions.push(lt(messages.createdAt, beforeTimestamp));
  }

  return db
    .select({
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
    .orderBy(desc(messages.createdAt))
    .limit(limit);
}`,
            },
            postgres: {
              label: "PostgreSQL",
              language: "sql",
              filename: "queries/thread-page.pg.sql",
              code: `SELECT
  m.id,
  m.body,
  m.created_at,
  u.handle AS sender_handle,
  p.display_name AS sender_name,
  COALESCE(
    json_agg(
      json_build_object('id', a.id, 'kind', a.kind, 'filename', a.filename)
    ) FILTER (WHERE a.id IS NOT NULL),
    '[]'::json
  ) AS attachments
FROM messages m
JOIN users u ON u.id = m.sender_id
JOIN profiles p ON p.user_id = u.id
LEFT JOIN attachments a ON a.message_id = m.id
WHERE m.conversation_id = $1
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
      subtitle: "Compute leaderboards, response times, and media totals inside the database.",
      durationMinutes: 15,
      difficulty: "Intermediate",
      relayFeatures: ["user-stats"],
      stackDimensions: ["database"],
      sections: [
        {
          type: "prose",
          id: "sql-analytics",
          heading: "Push Aggregations to SQL, Not JavaScript Loops",
          paragraphs: [
            "Downloading 50,000 messages into a Cloudflare Worker just to count how many each user sent wastes memory, CPU budget, and egress latency. SQL Common Table Expressions (`WITH`) and window functions (`LAG`, `RANK`, `ROW_NUMBER`) let SQLite or PostgreSQL compute Relay's entire statistics dashboard in a single round-trip.",
          ],
        },
        {
          type: "adaptiveCode",
          title: "User Leaderboard & Average Reply Time Query",
          dimension: "database",
          variants: {
            sqlite: {
              label: "Raw SQLite",
              language: "sql",
              filename: "queries/user-stats.sql",
              code: `WITH message_gaps AS (
  SELECT
    conversation_id,
    sender_id,
    created_at,
    LAG(created_at) OVER (PARTITION BY conversation_id ORDER BY created_at) AS prev_ts,
    LAG(sender_id)  OVER (PARTITION BY conversation_id ORDER BY created_at) AS prev_sender
  FROM messages
),
user_totals AS (
  SELECT
    u.id,
    u.handle,
    COUNT(DISTINCT m.id) AS message_count,
    COUNT(DISTINCT a.id) AS attachment_count
  FROM users u
  LEFT JOIN messages m ON m.sender_id = u.id
  LEFT JOIN attachments a ON a.message_id = m.id
  GROUP BY u.id
)
SELECT
  t.handle,
  t.message_count,
  t.attachment_count,
  ROUND(AVG(CASE WHEN g.prev_sender IS NOT NULL AND g.prev_sender != t.id
                 THEN g.created_at - g.prev_ts END), 1) AS avg_reply_sec,
  RANK() OVER (ORDER BY t.message_count DESC) AS activity_rank
FROM user_totals t
LEFT JOIN message_gaps g ON g.sender_id = t.id
GROUP BY t.id
ORDER BY activity_rank ASC;`,
            },
            drizzle: {
              label: "Drizzle ORM",
              language: "typescript",
              filename: "src/db/stats.ts",
              code: `import { sql } from "drizzle-orm";

export interface UserStatRow {
  handle: string;
  messageCount: number;
  attachmentCount: number;
  avgReplySec: number | null;
  activityRank: number;
}

export async function getUserStats(db: DrizzleD1): Promise<UserStatRow[]> {
  const result = await db.all<UserStatRow>(sql\`
    WITH gaps AS (
      SELECT sender_id, created_at,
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
              filename: "queries/user-stats.pg.sql",
              code: `WITH gaps AS (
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
  ROUND(AVG(g.created_at - g.prev_ts) FILTER (WHERE g.prev_sender <> u.id), 1) AS avg_reply_sec,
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
      subtitle: "Keep message bodies and attachment text indexed directly inside SQLite and PostgreSQL.",
      durationMinutes: 14,
      difficulty: "Advanced",
      relayFeatures: ["group-search", "media-upload"],
      stackDimensions: ["database"],
      sections: [
        {
          type: "prose",
          id: "db-fts",
          heading: "Why LIKE '%query%' Breaks at Scale",
          paragraphs: [
            "A wildcard `LIKE '%hibernation%'` query cannot use a normal B-Tree index—it scans every single message row and cannot rank results by relevance or match word stems. SQLite solves this natively with `FTS5` (an inverted index with built-in Okapi BM25 ranking), while PostgreSQL uses `tsvector` + GIN indexes.",
          ],
        },
        {
          type: "adaptiveCode",
          title: "Indexing Message Text + Attachment Metadata",
          dimension: "database",
          variants: {
            sqlite: {
              label: "Raw SQLite (FTS5)",
              language: "sql",
              filename: "migrations/0002_fts5.sql",
              code: `CREATE VIRTUAL TABLE search_index USING fts5(
  message_id UNINDEXED,
  conversation_id UNINDEXED,
  body,
  filename,
  attachment_text,
  tokenize = 'porter unicode61'
);

-- Keep index synced automatically whenever a message is inserted
CREATE TRIGGER trg_messages_fts_ai AFTER INSERT ON messages BEGIN
  INSERT INTO search_index (message_id, conversation_id, body, filename, attachment_text)
  VALUES (new.id, new.conversation_id, new.body, '', '');
END;

-- Weighted BM25 search inside a single group (lower bm25() = better match!)
SELECT
  message_id,
  snippet(search_index, 2, '[', ']', '...', 12) AS body_snippet,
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
              filename: "src/db/search.ts",
              code: `import { sql } from "drizzle-orm";

export async function searchConversationFts(
  db: DrizzleD1,
  conversationId: string,
  userQuery: string
) {
  // Escape FTS5 special operators before passing user input
  const safeQuery = userQuery
    .trim()
    .split(/\\s+/)
    .filter(Boolean)
    .map((term) => \`"\${term.replace(/"/g, '""')}"*\`)
    .join(" ");

  if (!safeQuery) return [];

  return db.all<{ messageId: string; bodySnippet: string; rank: number }>(sql\`
    SELECT
      message_id AS messageId,
      snippet(search_index, 2, '<mark>', '</mark>', '...', 14) AS bodySnippet,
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
              filename: "migrations/0002_fts_pg.sql",
              code: `ALTER TABLE messages ADD COLUMN search_vec tsvector;

CREATE INDEX idx_messages_search_gin ON messages USING GIN (search_vec);

-- Weight attachment OCR/transcripts (A) higher than filename (B) and body (C)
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

SELECT id, ts_rank_cd(search_vec, websearch_to_tsquery('english', $2)) AS rank
FROM messages
WHERE conversation_id = $1
  AND search_vec @@ websearch_to_tsquery('english', $2)
ORDER BY rank DESC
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
