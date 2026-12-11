-- Watch alerts' D1 database (docs/alerts.md). Apply with:
--   npx wrangler@4.86.0 d1 execute kinepedia-alerts --local  --file worker/schema.sql -c wrangler.watch.jsonc
--   npx wrangler@4.86.0 d1 execute kinepedia-alerts --remote --file worker/schema.sql -c wrangler.watch.jsonc   (cam's go only)

-- one row per address. confirmed_at is set by the first watch it confirms; until then only
-- confirm emails go to it, and the cron deletes it after 7 days.
CREATE TABLE IF NOT EXISTS subscribers (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  token TEXT NOT NULL UNIQUE,          -- s_…: "stop every watch" and the List-Unsubscribe link
  frequency TEXT NOT NULL DEFAULT 'daily' CHECK (frequency IN ('daily', 'weekly')),
  created_at TEXT NOT NULL,
  confirmed_at TEXT,
  last_sent_at TEXT,
  confirm_day TEXT,                    -- the UTC day confirm_count counts: at most 3 confirm emails a day, whoever asks
  confirm_count INTEGER NOT NULL DEFAULT 0
);

-- one row per thing an address watches. Also the demand data: what people want to hear about.
CREATE TABLE IF NOT EXISTS watches (
  id INTEGER PRIMARY KEY,
  subscriber_id INTEGER NOT NULL REFERENCES subscribers(id) ON DELETE CASCADE,
  target TEXT NOT NULL,                -- robot:unitree-g1, part:chips/jetson-orin-nx, filter:robots?type=humanoid&price_max=50000, all, cat:new-robots,prices
  label TEXT NOT NULL,
  href TEXT NOT NULL,
  frequency TEXT NOT NULL DEFAULT 'daily' CHECK (frequency IN ('daily', 'weekly')),  -- asked for at signup; becomes the address's on confirm
  token TEXT NOT NULL UNIQUE,          -- w_…: confirm, and "stop watching this"
  matched TEXT,                        -- a filter watch: JSON list of row ids it matched last run
  created_at TEXT NOT NULL,
  confirmed_at TEXT,
  removed_at TEXT,
  source TEXT,                         -- where it was signed up: page, table, hero, about (worker/migrations/0001_watch_source.sql adds it to an older database)
  UNIQUE (subscriber_id, target)
);
CREATE INDEX IF NOT EXISTS watches_target ON watches(target);

-- small bits of the cron's own state. "seen": a JSON list of the feed keys already handled, so no
-- event is sent twice (one row, one read and one write a run). No row yet means the first run,
-- which only records what is already logged and sends nothing.
CREATE TABLE IF NOT EXISTS state (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- lines waiting for an address's next digest (weekly ones wait up to a week): one row per watch
-- per run that had news, filed in the same transaction that marks the events seen
CREATE TABLE IF NOT EXISTS outbox (
  id INTEGER PRIMARY KEY,
  subscriber_id INTEGER NOT NULL REFERENCES subscribers(id) ON DELETE CASCADE,
  watch_id INTEGER NOT NULL REFERENCES watches(id) ON DELETE CASCADE,
  items TEXT NOT NULL,                 -- JSON AlertItem[]
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS outbox_subscriber ON outbox(subscriber_id);

-- signups per network per hour, for the rate limit. ip is a salted hash, kept a day.
CREATE TABLE IF NOT EXISTS signups (
  ip TEXT NOT NULL,
  at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS signups_ip ON signups(ip, at);
