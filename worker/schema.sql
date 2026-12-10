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
  last_sent_at TEXT
);

-- one row per thing an address watches. Also the demand data: what people want to hear about.
CREATE TABLE IF NOT EXISTS watches (
  id INTEGER PRIMARY KEY,
  subscriber_id INTEGER NOT NULL REFERENCES subscribers(id) ON DELETE CASCADE,
  target TEXT NOT NULL,                -- robot:unitree-g1, part:chips/jetson-orin-nx, filter:robots?type=humanoid&price_max=50000
  label TEXT NOT NULL,
  href TEXT NOT NULL,
  frequency TEXT NOT NULL DEFAULT 'daily' CHECK (frequency IN ('daily', 'weekly')),  -- asked for at signup; becomes the address's on confirm
  token TEXT NOT NULL UNIQUE,          -- w_…: confirm, and "stop watching this"
  matched TEXT,                        -- a filter watch: JSON list of row ids it matched last run
  created_at TEXT NOT NULL,
  confirm_sent_at TEXT,
  confirmed_at TEXT,
  removed_at TEXT,
  UNIQUE (subscriber_id, target)
);
CREATE INDEX IF NOT EXISTS watches_target ON watches(target);

-- every change-log event the cron has seen, by the feed's key, so none is sent twice. The first
-- run marks everything already logged as seen and sends nothing.
CREATE TABLE IF NOT EXISTS seen_events (
  key TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  seen_at TEXT NOT NULL
);

-- lines waiting for an address's next digest (weekly ones wait up to a week)
CREATE TABLE IF NOT EXISTS outbox (
  id INTEGER PRIMARY KEY,
  subscriber_id INTEGER NOT NULL REFERENCES subscribers(id) ON DELETE CASCADE,
  watch_id INTEGER NOT NULL REFERENCES watches(id) ON DELETE CASCADE,
  item TEXT NOT NULL,                  -- JSON AlertItem
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS outbox_subscriber ON outbox(subscriber_id);

-- signups per network per hour, for the rate limit. ip is a salted hash, kept a day.
CREATE TABLE IF NOT EXISTS signups (
  ip TEXT NOT NULL,
  at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS signups_ip ON signups(ip, at);
