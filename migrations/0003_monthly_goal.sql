-- Aggiunta supporto Premio Mensile per ogni bambino

ALTER TABLE children ADD COLUMN monthly_goal_stars INTEGER NOT NULL DEFAULT 100;
ALTER TABLE children ADD COLUMN monthly_reward_text TEXT NOT NULL DEFAULT 'Grande premio del mese';

CREATE TABLE IF NOT EXISTS monthly_goal_claims (
  id TEXT PRIMARY KEY,
  child_id TEXT NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  month_key TEXT NOT NULL,
  goal_stars INTEGER NOT NULL,
  reward_text TEXT NOT NULL,
  claimed_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (child_id, month_key)
);

CREATE INDEX IF NOT EXISTS idx_monthly_claims_child_month ON monthly_goal_claims(child_id, month_key);
