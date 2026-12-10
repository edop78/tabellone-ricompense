-- Schema iniziale Tabellone Ricompense per Cloudflare D1

CREATE TABLE IF NOT EXISTS family_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  family_name TEXT NOT NULL DEFAULT 'La Nostra Famiglia',
  public_token TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS parents (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  parent_id TEXT NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_sessions_parent ON sessions(parent_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS children (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  avatar TEXT NOT NULL DEFAULT '🐼',
  color_key TEXT NOT NULL DEFAULT 'amber',
  weekly_goal_stars INTEGER NOT NULL DEFAULT 25,
  weekly_reward_text TEXT NOT NULL DEFAULT 'Sorpresa della settimana',
  sort_order INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS activities (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'star',
  is_default INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_activities_category ON activities(category, sort_order);

CREATE TABLE IF NOT EXISTS board_tasks (
  id TEXT PRIMARY KEY,
  child_id TEXT NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  week_start TEXT NOT NULL,
  activity_id TEXT REFERENCES activities(id) ON DELETE SET NULL,
  title_snapshot TEXT NOT NULL,
  category TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'star',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_board_tasks_child_week ON board_tasks(child_id, week_start, sort_order);

CREATE TABLE IF NOT EXISTS star_entries (
  id TEXT PRIMARY KEY,
  board_task_id TEXT NOT NULL REFERENCES board_tasks(id) ON DELETE CASCADE,
  child_id TEXT NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  week_start TEXT NOT NULL,
  day_index INTEGER NOT NULL CHECK (day_index >= 0 AND day_index <= 6),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (board_task_id, day_index)
);

CREATE INDEX IF NOT EXISTS idx_star_entries_child_week ON star_entries(child_id, week_start);

CREATE TABLE IF NOT EXISTS bonus_stars (
  id TEXT PRIMARY KEY,
  child_id TEXT NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  week_start TEXT NOT NULL,
  stars INTEGER NOT NULL DEFAULT 1 CHECK (stars > 0),
  reason TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_bonus_stars_child_week ON bonus_stars(child_id, week_start);

CREATE TABLE IF NOT EXISTS weekly_goal_claims (
  id TEXT PRIMARY KEY,
  child_id TEXT NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  week_start TEXT NOT NULL,
  goal_stars INTEGER NOT NULL,
  reward_text TEXT NOT NULL,
  claimed_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (child_id, week_start)
);

CREATE TABLE IF NOT EXISTS rewards (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  cost_stars INTEGER NOT NULL CHECK (cost_stars > 0),
  icon TEXT NOT NULL DEFAULT 'gift',
  active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS reward_redemptions (
  id TEXT PRIMARY KEY,
  child_id TEXT NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  reward_id TEXT REFERENCES rewards(id) ON DELETE SET NULL,
  reward_title TEXT NOT NULL,
  stars_spent INTEGER NOT NULL CHECK (stars_spent > 0),
  note TEXT NOT NULL DEFAULT '',
  redeemed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_redemptions_child ON reward_redemptions(child_id, redeemed_at);
