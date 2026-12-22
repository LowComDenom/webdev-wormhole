import type { CurriculumModule } from "../types";
import initSql from "../../../relay/backend/migrations/0001_init.sql?raw";
import ftsSql from "../../../relay/backend/migrations/0002_fts5.sql?raw";
import drizzleSchemaRaw from "../../../relay/backend/src/db/schema.ts?raw";
import { diagram, file, prose, quiz } from "./dsl";

const FTS5_LESSON_SQL = `${ftsSql.trim()}

-- Weighted BM25 search scoped to one group (in FTS5, LOWER/more negative bm25() = stronger hit!)
SELECT message_id, snippet(search_index, 2, '[', ']', '...', 12) AS body_snippet,
       bm25(search_index, 0.0, 0.0, 1.0, 1.35, 1.5) AS rank
FROM search_index WHERE conversation_id = ? AND search_index MATCH ? ORDER BY rank ASC LIMIT 25;`;

export const module02: CurriculumModule = {
  id: "mod-02", number: 2, title: "SQLite, Drizzle & PostgreSQL Deep Dive", shortTitle: "Database",
  description: "Build Relay's complete persistence layer—schema DDL, constraints, CRUD, upserts, atomic transactions, joins, keyset pagination, composite indexes, analytics CTEs/window functions, and full-text search.",
  accent: "cyan", icon: "Database",
  lessons: [
    {
      id: "l-2-1", slug: "relational-modeling-ddl", moduleId: "mod-02", number: "2.1",
      title: "Relational Modeling, DDL & Constraints",
      subtitle: "Design Relay's normalized schema with primary/foreign keys, ON DELETE CASCADE, CHECK/UNIQUE constraints, and WAL mode.",
      durationMinutes: 18, difficulty: "Beginner",
      relayFeatures: ["accounts", "profiles", "direct-messages", "group-chats", "media-upload"], stackDimensions: ["database"], embeddedLab: "sql-workbench",
      walkthrough: {
        previousRecap: "In Module 1 we scaffolded Relay, defined shared TypeScript types and Zod 4 validators, and added portable crypto/stream utilities.",
        buildGoal: "Create Relay's core relational schema (`users`, `profiles`, `conversations`, `conversation_members`, `messages`, `attachments`) with integrity constraints.",
        milestoneAfter: "Relay's database schema is ready for accounts, profiles, DMs, 3+ person groups, and media metadata—query it live in the SQLite Workbench below.",
        createdFiles: [file("backend/{dbInitFile}", "Core Relay relational tables, foreign keys, CHECK constraints, and composite message index.")],
      },
      sections: [
        prose("what-is-sql-sqlite", "What Is SQL & SQLite?", [
          "**SQL (Structured Query Language)** is the standard declarative language for relational databases—you describe *what* tables to create and *what* rows to fetch or update, and the database engine figures out the fastest execution plan.",
          "**SQLite** is the world's most widely deployed SQL database: instead of running a separate database server, it stores your entire database inside a single lightweight file (and powers **Cloudflare D1** at the global edge).",
        ], undefined, { database: ["sqlite"] }),
        prose("what-is-sql-postgres", "What Is SQL & PostgreSQL?", [
          "**SQL (Structured Query Language)** is the standard declarative language for relational databases—you describe *what* tables to create and *what* rows to fetch or update, and the database engine figures out the fastest execution plan.",
          "**PostgreSQL** is a full-featured, open-source client-server relational database prized for strict schema types (like custom `ENUM`s and `TIMESTAMPTZ`), high concurrency, and rich indexing.",
        ], undefined, { database: ["postgres"] }),
        prose("what-is-drizzle", "What Is Drizzle ORM?", [
          "An **ORM (Object-Relational Mapper)** lets you define database tables and run queries in TypeScript instead of writing hand-typed SQL strings—giving you autocomplete and catching misspelled column names at compile time.",
          "**Drizzle ORM** is a lightweight, SQL-first TypeScript ORM: its schema (`sqliteTable(...)`) and query builders (`db.select().from(...)`) mirror SQL almost 1-to-1 with zero heavy runtime engine, making it ideal for **Cloudflare D1 / SQLite**.",
        ], undefined, { database: ["drizzle"] }),
        prose("schema-design", "DDL, Normalization & Database Constraints", [
          "**DDL (Data Definition Language)** (`CREATE TABLE`, `CREATE INDEX`) defines your database structure and enforces invariants even if a bug slips past your API.",
          "**Normalization** means splitting repeated data into linked tables instead of duplicating it—for example, keeping a user's `display_name` in one `profiles` row rather than copying it onto every message. Relay normalizes 1-on-1 DMs and 3+ person groups into one `conversations` table plus a many-to-many **junction table** (`conversation_members`), so pagination, authz, and search work identically for 2 people or 200.",
        ], [
          "**`PRIMARY KEY`** — uniquely identifies every row (composite `(conversation_id, user_id)` prevents duplicate membership).",
          "**`FOREIGN KEY ... ON DELETE CASCADE`** — links child rows to a parent and removes orphans automatically.",
          "**`UNIQUE` & `CHECK`** — enforce unique `@handle`s, `byte_size > 0`, and valid values (`kind IN ('dm', 'group')`).",
        ]),
        prose("sqlite-pragma-wal", "SQLite Foreign Keys, WAL Mode & Cloudflare D1", [
          "In local SQLite (`node:sqlite` or CLI), foreign keys default to OFF per connection—always run `PRAGMA foreign_keys = ON;` and enable **WAL (Write-Ahead Logging)** (`PRAGMA journal_mode = WAL;`), which appends writes to a separate log file so readers never block writers. **Cloudflare D1 enforces foreign keys globally by default** and manages journaling automatically.",
        ], undefined, { database: ["sqlite", "drizzle"] }),
        prose("postgres-enums-types", "PostgreSQL ENUMs, TIMESTAMPTZ & Strict Foreign Keys", [
          "PostgreSQL enforces foreign keys by default and gives you strong schema-level types: named **`CREATE TYPE ... AS ENUM`** locks roles and conversation kinds at the storage layer, while **`TIMESTAMPTZ`** stores timezone-aware UTC timestamps natively.",
        ], undefined, { database: ["postgres"] }),
        diagram("er-schema", "Relay Entity-Relationship Schema", "Click any table to review its primary keys, foreign keys, and role in the messaging app."),
        {
          type: "adaptiveCode", title: "Step 1: Define Relay's Core Tables",
          description: "Relay's core relational tables for your active database track.",
          dimension: "database",
          variants: {
            sqlite: { label: "Raw SQLite", language: "sql", filename: "backend/migrations/0001_init.sql", code: initSql.trim() },
            drizzle: { label: "Drizzle ORM", language: "typescript", filename: "backend/src/db/schema.ts", code: drizzleSchemaRaw.trim() },
            postgres: {
              label: "PostgreSQL", language: "sql", filename: "backend/migrations/0001_init_pg.sql",
              code: `-- 1) Named ENUM types lock valid roles and conversation kinds at the PostgreSQL storage layer
CREATE TYPE user_role AS ENUM ('admin', 'member');
CREATE TYPE conversation_kind AS ENUM ('dm', 'group');
CREATE TYPE member_role AS ENUM ('owner', 'admin', 'member');

-- 2) Core users & 1-to-1 profiles (TIMESTAMPTZ stores timezone-aware UTC; CASCADE removes orphans; nullable avatar_url)
CREATE TABLE users (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, handle TEXT NOT NULL UNIQUE CHECK (char_length(handle) >= 2), role user_role NOT NULL DEFAULT 'member', created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE profiles (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, display_name TEXT NOT NULL, bio TEXT NOT NULL DEFAULT '', status_text TEXT NOT NULL DEFAULT 'Online', accent_color TEXT NOT NULL DEFAULT '#6366f1', avatar_url TEXT, updated_at TIMESTAMPTZ NOT NULL DEFAULT now());

-- 3) Unified conversations + many-to-many junction table (composite PK blocks duplicate membership)
CREATE TABLE conversations (id TEXT PRIMARY KEY, kind conversation_kind NOT NULL, title TEXT, created_by TEXT NOT NULL REFERENCES users(id), created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE conversation_members (conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, role member_role NOT NULL DEFAULT 'member', PRIMARY KEY (conversation_id, user_id));

-- 4) Messages + composite B-Tree index powering O(log N) keyset pagination per conversation
CREATE TABLE messages (id TEXT PRIMARY KEY, conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE, sender_id TEXT NOT NULL REFERENCES users(id), body TEXT NOT NULL, created_at BIGINT NOT NULL);
CREATE INDEX idx_messages_conv_time ON messages(conversation_id, created_at DESC);`,
            },
          },
        },
      ],
      quiz: [
        quiz("Which PRAGMA must you enable in local SQLite so `ON DELETE CASCADE` is enforced?", ["PRAGMA wal_autocheckpoint = 1;", "PRAGMA foreign_keys = ON;", "PRAGMA cache_size = 2000;", "PRAGMA strict_types = ON;"], 1, "Local SQLite defaults `foreign_keys` to OFF per connection for backwards compatibility (Cloudflare D1 enables it by default).", { database: ["sqlite", "drizzle"] }),
        quiz("Why does Relay define `PRIMARY KEY (conversation_id, user_id)` on `conversation_members`?", ["To encrypt message text automatically", "To guarantee a user cannot be inserted into the same conversation twice and index membership lookups", "To disable foreign key checks on PostgreSQL", "To replace `TIMESTAMPTZ` columns"], 1, "A composite primary key enforces uniqueness per `(conversation_id, user_id)` pair at the database level while indexing membership queries.", { database: ["postgres"] }),
        quiz("What key benefit does Drizzle ORM's TypeScript schema (`sqliteTable(...)`) add on top of SQL?", ["It removes the need for a database engine", "It catches misspelled column names and type mismatches at compile time while staying close to standard SQL", "It disables foreign key constraints", "It automatically deploys your frontend to CDN"], 1, "Drizzle infers end-to-end TypeScript types directly from your table definitions with zero heavy runtime engine.", { database: ["drizzle"] }),
        quiz("Why does Relay normalize `profiles` into its own 1-to-1 table with `ON DELETE CASCADE` instead of copying `display_name` and `avatar_url` onto every message row?", ["SQL forbids storing text in `messages`", "Updating a user's display name or profile picture in one row immediately reflects across every message without duplicating data, and deleting a user cleans up their profile automatically", "It makes `SELECT` queries skip joins", "Browsers cannot read columns named `display_name`"], 1, "Normalization eliminates redundant data copies so profile edits stay consistent everywhere and `ON DELETE CASCADE` prevents orphaned rows."),
        quiz("Why is `profiles.avatar_url` nullable (`NULL` allowed) in Relay's schema?", ["Because SQLite cannot index non-null URLs", "So users who have not uploaded a custom profile picture (or who remove theirs) cleanly fall back to colored initials", "To allow arbitrary JavaScript inside the column", "Because foreign keys must always be `NULL`"], 1, "Storing `NULL` represents the absence of a custom photo cleanly without inventing fake placeholder strings."),
      ],
    },
    {
      id: "l-2-2", slug: "crud-upserts-transactions", moduleId: "mod-02", number: "2.2",
      title: "CRUD, Upserts, RETURNING & Transactions",
      subtitle: "Implement Relay's profile upsert and atomic 3+ person group creation with parameterized queries and ACID safety.",
      durationMinutes: 14, difficulty: "Beginner",
      relayFeatures: ["accounts", "profiles", "group-chats"], stackDimensions: ["database"],
      walkthrough: {
        previousRecap: "In Lesson 2.1 we created Relay's core relational tables and constraints.",
        buildGoal: "Write parameterized `upsertProfile` and atomic `createGroup` writes using `ON CONFLICT DO UPDATE`, `RETURNING`, and transactions.",
        milestoneAfter: "Relay can upsert user profiles in one round-trip and create 3+ person groups atomically without orphaned rows.",
        createdFiles: [file("backend/{dbQueriesFile}", "Parameterized profile upsert, atomic group creation, pagination, and stats queries.")],
      },
      sections: [
        prose("crud-upserts-acid", "CRUD, Upserts, Parameterized Queries & ACID Transactions", [
          "**CRUD** covers Create (`INSERT`), Read (`SELECT`), Update (`UPDATE`), and Delete (`DELETE`). Always pass values through bound placeholders (`?` or `$1`)—never string interpolation—to block **SQL injection**.",
          "An **Upsert** (`INSERT ... ON CONFLICT(user_id) DO UPDATE`) creates or updates atomically (`excluded.<col>` references incoming values), and **`RETURNING *`** hands back the saved row in one round-trip.",
          "A **transaction** groups multiple SQL statements into one indivisible unit of work. Relational databases back transactions with **ACID** guarantees:",
        ], [
          "**Atomicity** — all-or-nothing: if inserting the 3rd group member fails, the new `conversations` row rolls back too so no empty room is left behind.",
          "**Consistency** — every constraint (`FOREIGN KEY`, `UNIQUE`, `CHECK`) remains valid before and after the transaction.",
          "**Isolation** — concurrent users cannot observe half-finished writes mid-transaction.",
          "**Durability** — once committed, changes are safely persisted and survive power loss or crashes.",
        ]),
        prose("d1-batch-transactions", "Atomic Group Creation with Cloudflare D1 `db.batch()`", [
          "Creating a 3+ person group writes to two tables (`conversations` + `conversation_members`) inside an **ACID transaction**. Because Cloudflare D1 rejects manual `BEGIN`/`COMMIT` statements over RPC, you pass all statements to **`db.batch([...])`**, which executes them inside one atomic SQLite transaction.",
        ], undefined, { database: ["sqlite", "drizzle"] }),
        prose("pg-acid-transactions", "Atomic Group Creation with `BEGIN ... COMMIT` & `unnest()`", [
          "Creating a 3+ person group writes to two tables (`conversations` + `conversation_members`) inside an explicit **`BEGIN; ... COMMIT;`** ACID transaction. PostgreSQL's `unnest($4::text[])` expands a single parameterized array of member IDs into rows in one `INSERT` without dynamic SQL string building.",
        ], undefined, { database: ["postgres"] }),
        {
          type: "adaptiveCode", title: "Step 1: Implement Profile Upsert & Atomic Group Creation", dimension: "database",
          variants: {
            sqlite: {
              label: "Raw SQLite", language: "typescript", filename: "backend/src/db/queries.ts",
              code: `// 1) Atomic UPSERT: inserts or updates profile text & optional avatar_url in one round-trip
export async function upsertProfile(db: D1Database, i: { userId: string; displayName: string; bio: string; statusText: string; avatarUrl?: string | null }) {
  const hasAvatar = i.avatarUrl !== undefined ? 1 : 0; // Preserve existing avatar_url when omitted
  return db.prepare(\`
    INSERT INTO profiles (user_id, display_name, bio, status_text, avatar_url, updated_at) VALUES (?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(user_id) DO UPDATE SET
      display_name = excluded.display_name, bio = excluded.bio, status_text = excluded.status_text,
      avatar_url = CASE WHEN ? = 1 THEN excluded.avatar_url ELSE profiles.avatar_url END, updated_at = datetime('now')
    RETURNING *; -- Hand back the saved row immediately without a second SELECT
  \`).bind(i.userId, i.displayName, i.bio, i.statusText, i.avatarUrl ?? null, hasAvatar).first(); // Bound '?' parameters block SQL injection
}

// 2) Atomic 3+ person group creation via D1 db.batch() (runs all statements inside one ACID transaction)
export async function createGroup(db: D1Database, title: string, ownerId: string, otherIds: string[]) {
  // Deduplicate IDs with a Set so adding the owner twice cannot bypass the 3-person minimum
  const members = Array.from(new Set([ownerId, ...otherIds]));
  if (members.length < 3) throw new Error("Groups require at least 3 distinct members.");
  const convId = crypto.randomUUID();
  // Either the conversation AND every member row commit together, or the entire batch rolls back
  await db.batch([
    db.prepare("INSERT INTO conversations (id, kind, title, created_by) VALUES (?, 'group', ?, ?)").bind(convId, title, ownerId),
    ...members.map((uid) =>
      db.prepare("INSERT INTO conversation_members (conversation_id, user_id, member_role) VALUES (?, ?, ?)")
        .bind(convId, uid, uid === ownerId ? "owner" : "member")
    ),
  ]);
  return { id: convId, memberCount: members.length };
}`,
            },
            drizzle: {
              label: "Drizzle ORM", language: "typescript", filename: "backend/src/db/queries.drizzle.ts",
              code: `import { sql } from "drizzle-orm";
import { conversations, conversationMembers, profiles } from "./schema";

// 1) Type-safe Drizzle UPSERT: \`onConflictDoUpdate\` compiles to ON CONFLICT(user_id) DO UPDATE
export async function upsertProfile(db: DrizzleD1, i: { userId: string; displayName: string; bio: string; statusText: string; avatarUrl?: string | null }) {
  const [row] = await db.insert(profiles).values(i).onConflictDoUpdate({
    target: profiles.userId,
    set: {
      displayName: i.displayName, bio: i.bio, statusText: i.statusText,
      ...(i.avatarUrl !== undefined ? { avatarUrl: i.avatarUrl } : {}),
      updatedAt: sql\`datetime('now')\`,
    },
  }).returning(); // Returns the saved, strongly typed profile row in one DB call
  return row;
}

// 2) Cloudflare D1 rejects manual BEGIN/COMMIT; Drizzle's db.batch([...]) guarantees ACID atomicity
export async function createGroup(db: DrizzleD1, title: string, ownerId: string, otherIds: string[]) {
  // Deduplicate participant IDs before enforcing the 3+ member business rule
  const members = Array.from(new Set([ownerId, ...otherIds]));
  if (members.length < 3) throw new Error("Groups require at least 3 members.");
  const convId = crypto.randomUUID();
  // Insert parent conversation + all junction rows in a single atomic batch
  await db.batch([
    db.insert(conversations).values({ id: convId, kind: "group", title, createdBy: ownerId }),
    db.insert(conversationMembers).values(
      members.map((userId) => ({ conversationId: convId, userId, memberRole: userId === ownerId ? "owner" : "member" }))
    ),
  ]);
  return { id: convId, memberCount: members.length };
}`,
            },
            postgres: {
              label: "PostgreSQL", language: "sql", filename: "backend/src/db/queries.pg.sql",
              code: `-- 1) Parameterized upsert ($1..$5): EXCLUDED holds incoming values on user_id conflict (including nullable avatar_url)
INSERT INTO profiles (user_id, display_name, bio, status_text, avatar_url, updated_at) VALUES ($1, $2, $3, $4, $5, now())
ON CONFLICT (user_id) DO UPDATE SET
  display_name = EXCLUDED.display_name, bio = EXCLUDED.bio,
  status_text = EXCLUDED.status_text, avatar_url = EXCLUDED.avatar_url, updated_at = now()
RETURNING user_id, display_name, bio, status_text, avatar_url, updated_at;

-- 2) Explicit ACID transaction: rolls back automatically if any INSERT fails
BEGIN;
INSERT INTO conversations (id, kind, title, created_by) VALUES ($1, 'group', $2, $3);
-- unnest($4::text[]) expands a single bound text[] array into rows with zero dynamic SQL
INSERT INTO conversation_members (conversation_id, user_id, role)
SELECT $1, member_id, CASE WHEN member_id = $3 THEN 'owner'::member_role ELSE 'member'::member_role END
FROM unnest($4::text[]) AS member_id;
COMMIT;`,
            },
          },
        },
      ],
      quiz: [
        quiz("What problem does parameterized binding (`?` or `$1`) prevent?", ["Network timeouts", "SQL injection attacks where user input alters query syntax", "Missing CSS styles", "Duplicate browser tabs"], 1, "Bound parameters are sent separately from SQL text, so quotes or keywords inside a message body can never execute as SQL."),
        quiz("In an ACID transaction creating a 3+ person group, what does **Atomicity** guarantee?", ["That group titles are always lowercase", "Either the `conversations` row AND every `conversation_members` row commit together, or the entire operation rolls back with zero orphaned rows", "That the query runs without an index", "That old messages are deleted automatically"], 1, "Atomicity treats multi-table writes as all-or-nothing so partial failures never leave half-created groups behind."),
        quiz("What advantage does `INSERT ... ON CONFLICT(user_id) DO UPDATE ... RETURNING *` give Relay's profile editor?", ["It bypasses `CHECK` constraints", "It creates or updates the profile AND hands back the saved row in a single database round-trip", "It converts SQLite rows into PNG images", "It disables transaction isolation"], 1, "Combining an upsert with `RETURNING` eliminates both a pre-check `SELECT` and a follow-up read query."),
      ],
    },
    {
      id: "l-2-3", slug: "joins-pagination-indexes", moduleId: "mod-02", number: "2.3",
      title: "Joins, Keyset Pagination & Composite Indexes",
      subtitle: "Fetch paginated Relay chat history with INNER/LEFT joins, composite B-Tree indexes, and EXPLAIN QUERY PLAN.",
      durationMinutes: 14, difficulty: "Intermediate",
      relayFeatures: ["direct-messages", "group-chats"], stackDimensions: ["database"],
      walkthrough: {
        previousRecap: "In Lesson 2.2 we added profile upserts and atomic group creation writes.",
        buildGoal: "Write Relay's chat-history query joining `messages`, `users`, `profiles`, and `attachments` with keyset pagination.",
        milestoneAfter: "Relay fetches infinite-scroll DM and group chat pages in sub-millisecond time without scanning old history.",
        createdFiles: [],
        modifiedFiles: [file("backend/{dbQueriesFile}", "Adds keyset-paginated chat history query joining sender profiles and optional attachments.")],
      },
      sections: [
        prose("joins-and-indexes", "SQL Joins, Keyset Pagination & B-Tree Indexes", [
          "A **SQL Join** combines rows from separate tables using a shared key (like `messages.sender_id = users.id`). An **`INNER JOIN`** keeps only rows matching in both tables (ideal for `messages → users → profiles`), whereas **`LEFT JOIN attachments`** keeps text-only messages with `NULL` attachment columns.",
          "`OFFSET 9000` scans and discards 9,000 rows on every scroll and shifts when new messages arrive. **Keyset (cursor) pagination** avoids scanning past pages by filtering strictly on the last seen timestamp: `WHERE conversation_id = ? AND created_at < ? ORDER BY created_at DESC LIMIT 30`.",
          "A **B-Tree index** is a sorted lookup tree maintained by the database—just like a book's index, it lets SQL jump straight to matching rows in $O(\\log N)$ time instead of reading the entire table.",
        ]),
        prose("sqlite-index-plan", "Composite B-Tree Indexes & `EXPLAIN QUERY PLAN`", [
          "Our composite B-Tree index `idx_messages_conv_time(conversation_id, created_at DESC)` follows the **leftmost-prefix rule** so SQLite seeks directly to the cursor in $O(\\log N)$ time—verified by seeing `SEARCH messages USING INDEX` in `EXPLAIN QUERY PLAN`.",
        ], undefined, { database: ["sqlite", "drizzle"] }),
        prose("postgres-index-plan", "Composite B-Tree Indexes, `json_agg()` & `EXPLAIN ANALYZE`", [
          "Our composite B-Tree index `idx_messages_conv_time(conversation_id, created_at DESC)` lets PostgreSQL perform an **Index Scan** directly to the cursor in $O(\\log N)$ time (verified with `EXPLAIN ANALYZE`), while `COALESCE(json_agg(...) FILTER (WHERE a.id IS NOT NULL), '[]'::json)` folds multiple attachments per message into one nested JSON array.",
        ], undefined, { database: ["postgres"] }),
        {
          type: "adaptiveCode", title: "Step 1: Query a Paginated Chat Thread", dimension: "database",
          variants: {
            sqlite: {
              label: "Raw SQLite", language: "sql", filename: "backend/src/db/queries.ts (thread page)",
              code: `-- Prefix with EXPLAIN QUERY PLAN to confirm idx_messages_conv_time is used
SELECT m.id, m.body, m.created_at, u.handle AS sender_handle, p.display_name AS sender_name, p.avatar_url AS sender_avatar_url, p.accent_color,
       a.id AS attachment_id, a.kind AS attachment_kind, a.filename
FROM messages m
INNER JOIN users u ON u.id = m.sender_id          -- Every message has a sender & profile
INNER JOIN profiles p ON p.user_id = u.id
LEFT JOIN attachments a ON a.message_id = m.id    -- Keep text-only messages with 0 attachments
WHERE m.conversation_id = ? AND (? IS NULL OR m.created_at < ?)
ORDER BY m.created_at DESC LIMIT 30;`,
            },
            drizzle: {
              label: "Drizzle ORM", language: "typescript", filename: "backend/src/db/queries.drizzle.ts (thread page)",
              code: `import { and, desc, eq, lt } from "drizzle-orm";
import { messages, users, profiles } from "./schema";

// Constant-time keyset pagination scoped to one conversation (avoids slow OFFSET scans)
export async function getMessagePage(db: DrizzleD1, conversationId: string, beforeTs?: number, limit = 30) {
  // Always filter by conversationId; append \`created_at < beforeTs\` when loading older pages
  const filters = [
    eq(messages.conversationId, conversationId),
    ...(beforeTs !== undefined ? [lt(messages.createdAt, beforeTs)] : []),
  ];
  // INNER JOIN sender identity + profile so each bubble renders handle, name, avatar, and accent color
  return db
    .select({ id: messages.id, body: messages.body, createdAt: messages.createdAt, senderHandle: users.handle, senderName: profiles.displayName, senderAvatarUrl: profiles.avatarUrl, accentColor: profiles.accentColor })
    .from(messages)
    .innerJoin(users, eq(users.id, messages.senderId))
    .innerJoin(profiles, eq(profiles.userId, users.id))
    .where(and(...filters))
    .orderBy(desc(messages.createdAt)) // Uses composite index idx_messages_conv_time
    .limit(limit);
}`,
            },
            postgres: {
              label: "PostgreSQL", language: "sql", filename: "backend/src/db/queries.pg.sql (thread page)",
              code: `-- Prefix with EXPLAIN ANALYZE to confirm an Index Scan on idx_messages_conv_time
SELECT m.id, m.body, m.created_at, u.handle AS sender_handle, p.display_name AS sender_name, p.avatar_url AS sender_avatar_url,
  -- Fold multiple attachments per message into one nested JSON array (empty '[]' for text-only messages)
  COALESCE(json_agg(json_build_object('id', a.id, 'kind', a.kind, 'filename', a.filename)) FILTER (WHERE a.id IS NOT NULL), '[]'::json) AS attachments
FROM messages m
JOIN users u ON u.id = m.sender_id          -- Required sender account
JOIN profiles p ON p.user_id = u.id         -- Required sender display name & nullable avatar_url
LEFT JOIN attachments a ON a.message_id = m.id -- Preserve text-only messages with 0 attachments
WHERE m.conversation_id = $1 AND ($2::bigint IS NULL OR m.created_at < $2::bigint)
GROUP BY m.id, u.handle, p.display_name, p.avatar_url
ORDER BY m.created_at DESC LIMIT 30;`,
            },
          },
        },
      ],
      quiz: [
        quiz("Why use `LEFT JOIN attachments` instead of `INNER JOIN attachments`?", ["LEFT JOIN is always faster", "INNER JOIN would drop all text-only messages that have no attachment rows", "SQLite does not support INNER JOIN with 3 tables", "LEFT JOIN automatically compresses images"], 1, "A LEFT JOIN preserves every message even when no matching row exists in `attachments`, returning NULL for attachment columns on text-only messages."),
        quiz("Why does Relay use keyset pagination (`WHERE conversation_id = ? AND created_at < ?`) instead of `OFFSET 9000`?", ["`OFFSET` is deprecated in SQL", "Keyset pagination jumps straight to the cursor via an index in $O(\\log N)$ time and never skips or duplicates rows when new messages arrive", "`OFFSET` cannot sort descending", "Keyset pagination works without a `WHERE` clause"], 1, "`OFFSET` forces the database to scan and discard thousands of earlier rows on every page and shifts whenever new messages insert at the top."),
        quiz("Why must Relay's composite index put `conversation_id` BEFORE `created_at DESC` (`(conversation_id, created_at DESC)`)?", ["Alphabetical column ordering is required by SQL", "B-Tree indexes follow the leftmost-prefix rule: filtering by `conversation_id = ?` first narrows the tree to one room, then scans timestamps in order", "Because integers cannot be the first column in an index", "To prevent foreign key cascades"], 1, "Placing the equality filter column (`conversation_id`) first lets the B-Tree seek directly to one room's sorted timeline."),
      ],
    },
    {
      id: "l-2-4", slug: "analytics-ctes-window-functions", moduleId: "mod-02", number: "2.4",
      title: "Analytics for User Statistics: CTEs & Window Functions",
      subtitle: "Power Relay's User Statistics dashboard inside SQL using GROUP BY, CTEs (WITH), and Window Functions (LAG & RANK).",
      durationMinutes: 15, difficulty: "Intermediate",
      relayFeatures: ["user-stats"], stackDimensions: ["database"],
      walkthrough: {
        previousRecap: "In Lesson 2.3 we wrote Relay's paginated chat history query using joins and a composite index.",
        buildGoal: "Build Relay's single-round-trip analytics query computing messages sent, media uploaded, average reply latency, and leaderboard rank.",
        milestoneAfter: "Relay's User Statistics backend query is complete and ready for the frontend dashboard in Lesson 5.3.",
        createdFiles: [],
        modifiedFiles: [file("backend/{dbQueriesFile}", "Adds CTE + Window Function analytics query powering Relay's User Statistics dashboard.")],
      },
      sections: [
        prose("sql-analytics", "Common Table Expressions (CTEs) & Window Functions", [
          "Computing analytics inside SQL avoids downloading thousands of rows into a Worker. A **CTE (Common Table Expression)** (`WITH name AS (...)`) defines a temporary, named query block at the top of a `SELECT` statement so multi-step SQL reads top-to-bottom instead of nesting subqueries. Pre-aggregating `user_totals` in a CTE before joining `message_gaps` also prevents a **Cartesian join (fan-out)**—where joining two multi-row tables multiplies rows together and inflates counts.",
          "A **Window Function** (`FUNC() OVER (PARTITION BY ... ORDER BY ...)`) computes values across neighboring rows *without collapsing them* (unlike `GROUP BY`): `LAG(created_at)` peeks at the previous message in the same thread to calculate reply latency, and `RANK()` assigns leaderboard positions.",
        ]),
        {
          type: "adaptiveCode", title: "Step 1: Compute User Leaderboard & Average Reply Time", dimension: "database",
          variants: {
            sqlite: {
              label: "Raw SQLite", language: "sql", filename: "backend/src/db/queries.ts (user stats)",
              code: `-- CTE #1: LAG() peeks at the prior message in the same conversation without collapsing rows
WITH message_gaps AS (
  SELECT sender_id, created_at,
    LAG(created_at) OVER (PARTITION BY conversation_id ORDER BY created_at) AS prev_ts,
    LAG(sender_id)  OVER (PARTITION BY conversation_id ORDER BY created_at) AS prev_sender
  FROM messages
),
-- CTE #2: Pre-aggregate per-user totals first so joining message_gaps never multiplies counts
user_totals AS (
  SELECT u.id, u.handle, COUNT(DISTINCT m.id) AS message_count, COUNT(DISTINCT a.id) AS attachment_count
  FROM users u LEFT JOIN messages m ON m.sender_id = u.id LEFT JOIN attachments a ON a.message_id = m.id
  GROUP BY u.id
)
SELECT t.handle, t.message_count, t.attachment_count,
  -- Only average gaps where the previous message came from a DIFFERENT user (a real reply)
  ROUND(AVG(CASE WHEN g.prev_sender IS NOT NULL AND g.prev_sender != t.id THEN g.created_at - g.prev_ts END), 1) AS avg_reply_sec,
  -- RANK() assigns leaderboard positions across users ordered by total messages sent
  RANK() OVER (ORDER BY t.message_count DESC) AS activity_rank
FROM user_totals t LEFT JOIN message_gaps g ON g.sender_id = t.id
GROUP BY t.id ORDER BY activity_rank ASC;`,
            },
            drizzle: {
              label: "Drizzle ORM", language: "typescript", filename: "backend/src/db/queries.drizzle.ts (user stats)",
              code: `import { sql } from "drizzle-orm";
// Explicit row interface gives full compile-time typing for complex CTE + Window Function output
export interface UserStatRow { handle: string; messageCount: number; attachmentCount: number; avgReplySec: number | null; activityRank: number; }

// Drizzle's sql\`\` template runs advanced analytical SQL in one round-trip on D1
export async function getUserStats(db: DrizzleD1): Promise<UserStatRow[]> {
  return db.all<UserStatRow>(sql\`
    -- 1) Compute prior timestamp & sender per room using LAG() window functions
    WITH gaps AS (
      SELECT sender_id, created_at,
             LAG(created_at) OVER (PARTITION BY conversation_id ORDER BY created_at) AS prev_ts,
             LAG(sender_id)  OVER (PARTITION BY conversation_id ORDER BY created_at) AS prev_sender
      FROM messages
    ),
    -- 2) Pre-aggregate each user's message & media totals to avoid Cartesian join fan-out
    totals AS (
      SELECT u.id, u.handle, COUNT(DISTINCT m.id) AS messageCount, COUNT(DISTINCT a.id) AS attachmentCount
      FROM users u LEFT JOIN messages m ON m.sender_id = u.id LEFT JOIN attachments a ON a.message_id = m.id
      GROUP BY u.id
    )
    -- 3) Combine totals with average cross-user reply latency and RANK() leaderboard position
    SELECT t.handle, t.messageCount, t.attachmentCount,
      ROUND(AVG(CASE WHEN g.prev_sender != t.id THEN g.created_at - g.prev_ts END), 1) AS avgReplySec,
      RANK() OVER (ORDER BY t.messageCount DESC) AS activityRank
    FROM totals t LEFT JOIN gaps g ON g.sender_id = t.id GROUP BY t.id ORDER BY activityRank ASC
  \`);
}`,
            },
            postgres: {
              label: "PostgreSQL", language: "sql", filename: "backend/src/db/queries.pg.sql (user stats)",
              code: `-- CTE #1: LAG() inspects each preceding message within the same conversation partition
WITH gaps AS (
  SELECT sender_id, created_at,
         LAG(created_at) OVER (PARTITION BY conversation_id ORDER BY created_at) AS prev_ts,
         LAG(sender_id)  OVER (PARTITION BY conversation_id ORDER BY created_at) AS prev_sender
  FROM messages
),
-- CTE #2: Pre-aggregate message and attachment totals per user before joining reply gaps
totals AS (
  SELECT u.id, u.handle, COUNT(DISTINCT m.id) AS message_count, COUNT(DISTINCT a.id) AS attachment_count
  FROM users u LEFT JOIN messages m ON m.sender_id = u.id LEFT JOIN attachments a ON a.message_id = m.id
  GROUP BY u.id, u.handle
)
SELECT t.handle, t.message_count, t.attachment_count,
  -- Postgres FILTER (WHERE ...) cleanly excludes self-follow-ups without verbose CASE expressions
  ROUND(AVG(g.created_at - g.prev_ts) FILTER (WHERE g.prev_sender <> t.id), 1) AS avg_reply_sec,
  -- DENSE_RANK() assigns consecutive leaderboard ranks without gaps on ties
  DENSE_RANK() OVER (ORDER BY t.message_count DESC) AS activity_rank
FROM totals t LEFT JOIN gaps g ON g.sender_id = t.id
GROUP BY t.id, t.handle, t.message_count, t.attachment_count ORDER BY activity_rank ASC;`,
            },
          },
        },
      ],
      quiz: [
        quiz("How does `LAG(created_at) OVER (PARTITION BY conversation_id ORDER BY created_at)` differ from `GROUP BY`?", ["It deletes older rows after reading them", "It lets you inspect the previous message's timestamp inside the same thread without collapsing rows", "It only works on numeric primary keys", "It replaces the need for foreign keys"], 1, "Window functions compute values across neighboring rows in a partition while keeping every original row intact—ideal for reply gaps."),
        quiz("What is a **CTE (Common Table Expression)** (`WITH name AS (...)`) and why does Relay pre-aggregate `user_totals` inside one before joining `message_gaps`?", ["A temporary named query block that keeps multi-step SQL readable and prevents a Cartesian join (fan-out) from multiplying message counts", "A client-side React hook for sorting tables", "A special column type for storing JSON arrays", "A command that drops unused indexes"], 0, "Pre-aggregating totals in a CTE keeps the query modular and avoids multiplying rows when joining two multi-row sets."),
        quiz("Why does Relay's average reply-latency calculation check `prev_sender != t.id`?", ["Because SQL cannot subtract timestamps from the same user", "So two back-to-back messages sent by the same person are not mistakenly counted as a reply to someone else", "To ignore messages inside 3+ person groups", "To force `RANK()` to start at zero"], 1, "Filtering out consecutive messages from the same sender ensures `avg_reply_sec` measures real cross-user replies."),
      ],
    },
    {
      id: "l-2-5", slug: "database-full-text-search", moduleId: "mod-02", number: "2.5",
      title: "Database Full-Text Search: FTS5 & tsvector",
      subtitle: "Add inverted-index search tables, sync triggers, BM25 ranking, and snippet extraction across message bodies and attachment text.",
      durationMinutes: 15, difficulty: "Advanced",
      relayFeatures: ["group-search", "media-upload"], stackDimensions: ["database"],
      walkthrough: {
        previousRecap: "In Lesson 2.4 we added Relay's SQL analytics query for User Statistics.",
        buildGoal: "Create Relay's full-text search index combining message text, attachment filenames, and extracted OCR/transcript text.",
        milestoneAfter: "Relay's database layer is 100% complete—ready for Module 3's HTTP API routes.",
        createdFiles: [file("backend/{dbFtsFile}", "Full-text search virtual table / tsvector index covering message text and attachment metadata.")],
      },
      sections: [
        prose("db-fts", "Inverted Indexes, Stemming & Weighted Relevance", [
          "`LIKE '%hibernation%'` scans every row and cannot rank relevance or match word variations. Full-text search uses an **inverted index** (mapping each word straight to matching message IDs) paired with **stemming**—reducing variations like `hibernating` and `hibernated` to a shared root so natural queries still match.",
        ]),
        prose("sqlite-fts5", "SQLite FTS5 Virtual Tables, Sync Triggers & BM25", [
          "SQLite's built-in **`FTS5` (Full-Text Search 5)** engine scores hits with **Okapi BM25** (where more-negative scores mean stronger relevance, so you sort `ORDER BY rank ASC`), extracts highlighted previews with `snippet()`, and stays in sync automatically via **database triggers**—SQL rules that fire automatically after every `INSERT` or `DELETE`.",
        ], undefined, { database: ["sqlite", "drizzle"] }),
        prose("postgres-tsvector", "PostgreSQL `tsvector`, GIN Indexes & `ts_rank_cd()`", [
          "PostgreSQL's **`tsvector`** stores a pre-tokenized, sorted list of searchable words (`lexemes`) per row. Combining `setweight(..., 'A'|'B'|'C')` prioritizes OCR/transcripts (`A`) and filenames (`B`) over message bodies (`C`), a **`GIN` (Generalized Inverted Index)** makes lookups instant, and `ts_rank_cd(...)` ranks strongest hits first (`ORDER BY rank DESC`).",
        ], undefined, { database: ["postgres"] }),
        {
          type: "adaptiveCode", title: "Step 1: Index Message Bodies & Attachment Metadata", dimension: "database",
          variants: {
            sqlite: { label: "Raw SQLite (FTS5)", language: "sql", filename: "backend/migrations/0002_fts5.sql", code: FTS5_LESSON_SQL },
            drizzle: {
              label: "Drizzle ORM", language: "typescript", filename: "backend/src/db/search.ts",
              code: `import { sql } from "drizzle-orm";

// Execute weighted FTS5 full-text search safely scoped to one conversation
export async function searchConversationFts(db: DrizzleD1, conversationId: string, userQuery: string) {
  // 1) Wrap each term in double quotes + '*' prefix so punctuation (like '-') never causes FTS5 syntax errors
  const safeQuery = userQuery
    .trim()
    .split(/\\s+/)
    .filter(Boolean)
    .map((t) => \`"\${t.replace(/"/g, '""')}"*\`)
    .join(" ");
  if (!safeQuery) return [];

  // 2) snippet() highlights matched words; bm25() weights body (1.0), filename (1.35), and attachment_text (1.5)
  return db.all<{ messageId: string; bodySnippet: string; rank: number }>(sql\`
    SELECT message_id AS messageId,
           snippet(search_index, 2, '<mark>', '</mark>', '...', 14) AS bodySnippet,
           bm25(search_index, 0.0, 0.0, 1.0, 1.35, 1.5) AS rank
    FROM search_index
    WHERE conversation_id = \${conversationId} AND search_index MATCH \${safeQuery}
    -- In SQLite FTS5, more-negative bm25() values mean stronger relevance -> sort ASC!
    ORDER BY rank ASC LIMIT 25
  \`);
}`,
            },
            postgres: {
              label: "PostgreSQL (tsvector)", language: "sql", filename: "backend/migrations/0002_fts_pg.sql",
              code: `-- 1) Add a tsvector column and a GIN inverted index so @@ lookups avoid sequential table scans
ALTER TABLE messages ADD COLUMN search_vec tsvector;
CREATE INDEX idx_messages_search_gin ON messages USING GIN (search_vec);

-- 2) Populate weighted lexemes: A = OCR/caption/transcript (highest), B = filename, C = message body
UPDATE messages m SET search_vec =
  setweight(to_tsvector('english', COALESCE(m.body, '')), 'C') ||
  setweight(to_tsvector('english', COALESCE((SELECT string_agg(filename, ' ') FROM attachments WHERE message_id = m.id), '')), 'B') ||
  setweight(to_tsvector('english', COALESCE((SELECT string_agg(COALESCE(caption,'') || ' ' || COALESCE(ocr_text,'') || ' ' || COALESCE(transcript,''), ' ') FROM attachments WHERE message_id = m.id), '')), 'A');

-- 3) Query safely with websearch_to_tsquery() and rank strongest matches FIRST (ORDER BY rank DESC)
SELECT id, ts_rank_cd(search_vec, websearch_to_tsquery('english', $2)) AS rank
FROM messages
WHERE conversation_id = $1 AND search_vec @@ websearch_to_tsquery('english', $2)
ORDER BY rank DESC LIMIT 25;`,
            },
          },
        },
      ],
      quiz: [
        quiz("In SQLite FTS5, how are `bm25()` scores ordered to show the best match FIRST?", ["ORDER BY bm25() DESC (highest first)", "ORDER BY bm25() ASC (more negative scores indicate stronger relevance)", "ORDER BY bm25() RANDOM()", "FTS5 always returns alphabetical order"], 1, "SQLite's FTS5 `bm25()` returns negative numbers so default ascending sort puts the strongest matches first.", { database: ["sqlite", "drizzle"] }),
        quiz("Which PostgreSQL index type accelerates `search_vec @@ websearch_to_tsquery(...)` lookups on a `tsvector` column?", ["HASH index", "GIN (Generalized Inverted Index)", "BRIN index", "Unique partial index"], 1, "A GIN index maps every lexeme inside a `tsvector` directly to matching message rows, avoiding sequential table scans.", { database: ["postgres"] }),
        quiz("Why does Relay use an inverted full-text index with stemming instead of `WHERE body LIKE '%hibernation%'`?", ["`LIKE` cannot search lowercase letters", "Leading-wildcard `LIKE` scans every row without ranking relevance or matching word stems like `hibernating`", "Inverted indexes compress images inside R2", "`LIKE` only works on numeric IDs"], 1, "An inverted index jumps straight to matching message IDs, handles word variations via stemming, and scores relevance."),
        quiz("Why does Relay weight attachment OCR text and voice-note transcripts higher than raw message bodies in full-text search?", ["Because chat bodies are never indexed", "Attachment captions, diagram OCR, and transcripts often hold dense high-signal keywords that users remember when searching a group", "Databases force the last column to have weight 1.5", "To hide text-only messages from search"], 1, "Boosting curated attachment text ensures a diagram or voice memo about PKCE surfaces right at the top of group search results."),
      ],
    },
  ],
};
