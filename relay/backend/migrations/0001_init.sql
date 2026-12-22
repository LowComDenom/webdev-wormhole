-- Relay Core Relational Schema (Cloudflare D1 / SQLite)
-- Note: Cloudflare D1 enforces foreign keys globally by default.
-- On local SQLite CLI / node:sqlite, run `PRAGMA foreign_keys = ON;` per connection.

-- 1) Core user accounts: enforces unique email/handle and valid role values at the DB layer
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  handle TEXT NOT NULL UNIQUE CHECK (length(handle) >= 2), -- Prevent 1-character handles
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 2) 1-to-1 user profiles: ON DELETE CASCADE deletes a user's profile automatically if the user is removed
CREATE TABLE IF NOT EXISTS profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  bio TEXT NOT NULL DEFAULT '',
  status_text TEXT NOT NULL DEFAULT 'Online',
  accent_color TEXT NOT NULL DEFAULT '#6366f1',
  avatar_url TEXT, -- Nullable R2 media path (/api/media/avatars/...) or https:// URL; NULL renders initials fallback
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 3) External OAuth identities (GitHub/Google): UNIQUE prevents linking the same provider account twice
CREATE TABLE IF NOT EXISTS oauth_accounts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('github', 'google')),
  provider_account_id TEXT NOT NULL,
  UNIQUE(provider, provider_account_id)
);

-- 4) WebAuthn passkeys: stores ONLY the public key + monotonic sign_counter (never private keys)
CREATE TABLE IF NOT EXISTS passkeys (
  credential_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_label TEXT NOT NULL,
  public_key_cose TEXT NOT NULL,
  sign_counter INTEGER NOT NULL DEFAULT 0, -- Increments on each sign-in to flag cloned keys
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 5) Opaque sessions: stores strictly the SHA-256 hash of the session cookie token
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE, -- Indexed for O(log N) lookup on every authenticated request
  expires_at TEXT NOT NULL
);

-- 6) Unified conversations table: models both 1-on-1 DMs and 3+ person groups identically
CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('dm', 'group')),
  title TEXT, -- NULL for 1-on-1 DMs; required display title for 3+ person groups
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 7) Many-to-many junction table: composite PRIMARY KEY blocks duplicate membership in a room
CREATE TABLE IF NOT EXISTS conversation_members (
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  member_role TEXT NOT NULL DEFAULT 'member' CHECK (member_role IN ('owner', 'admin', 'member')),
  joined_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (conversation_id, user_id)
);

-- 8) Chat messages: INTEGER Unix timestamp supports fast keyset pagination (created_at < cursor)
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES users(id),
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

-- 9) Image & audio attachment metadata (raw binary blobs live in Cloudflare R2)
CREATE TABLE IF NOT EXISTS attachments (
  id TEXT PRIMARY KEY,
  message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('image', 'audio')),
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  byte_size INTEGER NOT NULL CHECK (byte_size > 0), -- Reject empty 0-byte uploads
  duration_sec REAL,   -- Audio-only clip duration in seconds
  peaks_json TEXT,     -- Precomputed 48 normalized waveform amplitudes for instant rendering
  caption TEXT,        -- User-provided image alt caption (indexed for search)
  ocr_text TEXT,       -- Extracted screenshot/diagram text (indexed for search)
  transcript TEXT,     -- Speech-to-text voice note transcript (indexed for search)
  storage_key TEXT NOT NULL
);

-- Composite B-Tree index powering O(log N) keyset pagination scoped to one conversation
CREATE INDEX IF NOT EXISTS idx_messages_conv_time ON messages(conversation_id, created_at DESC);
-- Secondary indexes accelerating attachment joins, sidebar conversation lists, and session cookie auth
CREATE INDEX IF NOT EXISTS idx_attachments_msg ON attachments(message_id);
CREATE INDEX IF NOT EXISTS idx_members_user ON conversation_members(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_hash ON sessions(token_hash);
