-- Cloudflare D1 (SQLite) schema for Italian Brainrot Secret Santa

CREATE TABLE IF NOT EXISTS rooms (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  budget TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open', -- 'open' | 'drawn'
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  drawn_at TEXT
);

CREATE TABLE IF NOT EXISTS participants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_code TEXT NOT NULL,
  name TEXT NOT NULL,
  pin_hash TEXT NOT NULL,
  character_id TEXT NOT NULL,
  wishlist TEXT NOT NULL DEFAULT '',
  partner_id INTEGER,
  solo_confirmed INTEGER NOT NULL DEFAULT 0,
  assigned_to_id INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (room_code) REFERENCES rooms(code) ON DELETE CASCADE,
  UNIQUE (room_code, name)
);

CREATE INDEX IF NOT EXISTS idx_participants_room ON participants(room_code);
