-- Catch Team (ResLife Guest Experience Hub) — D1 schema
CREATE TABLE IF NOT EXISTS members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member',      -- member | captain
  status TEXT NOT NULL DEFAULT 'pending',   -- pending | active | removed
  token TEXT UNIQUE,                        -- device sign-in token (null for captains until they log in)
  login_code TEXT UNIQUE,                   -- captains only: personal 6-digit code
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS subs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL,
  endpoint TEXT NOT NULL UNIQUE,
  last_inbox_id INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS dates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,                       -- YYYY-MM-DD
  times TEXT NOT NULL DEFAULT '9 & 11 AM',
  label TEXT NOT NULL DEFAULT '',
  announced_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS rsvps (
  date_id INTEGER NOT NULL,
  member_id INTEGER NOT NULL,
  answer TEXT NOT NULL,                     -- yes | no
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (date_id, member_id)
);
CREATE TABLE IF NOT EXISTS positions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS assignments (
  date_id INTEGER NOT NULL,
  member_id INTEGER NOT NULL,
  position_id INTEGER NOT NULL,
  sent_at TEXT,                             -- null = changed since last send
  PRIMARY KEY (date_id, member_id)
);
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS inbox (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_inbox_member ON inbox(member_id, id);
CREATE INDEX IF NOT EXISTS idx_subs_member ON subs(member_id);
CREATE TABLE IF NOT EXISTS roster (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT,
  member_id INTEGER
);
