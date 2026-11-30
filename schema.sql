-- D1 database "eurth-heartbeat" (a90cf09a-67c4-44ef-9904-1f21f311efc8). Already applied; kept for reference.
CREATE TABLE IF NOT EXISTS snapshots (day TEXT NOT NULL, metric TEXT NOT NULL, value REAL, method TEXT NOT NULL, source TEXT NOT NULL, checked_at TEXT NOT NULL, note TEXT, PRIMARY KEY (day, metric));
CREATE INDEX IF NOT EXISTS snapshots_metric_day ON snapshots (metric, day);
CREATE TABLE IF NOT EXISTS runs (id INTEGER PRIMARY KEY AUTOINCREMENT, started_at TEXT NOT NULL, trigger TEXT NOT NULL, saved INTEGER NOT NULL, errors TEXT);
CREATE TABLE IF NOT EXISTS metrics (metric TEXT PRIMARY KEY, label TEXT NOT NULL, platform TEXT NOT NULL, unit TEXT NOT NULL, kind TEXT NOT NULL, method TEXT NOT NULL, url TEXT);
CREATE TABLE IF NOT EXISTS referrals (day TEXT NOT NULL, referrer TEXT NOT NULL, route TEXT NOT NULL, visits INTEGER NOT NULL, source TEXT NOT NULL, PRIMARY KEY (day, referrer));
