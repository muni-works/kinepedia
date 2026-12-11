-- 2026-12: category watches and the front page's signup (docs/alerts.md, "Migrations").
-- Additive only: one nullable column, so every existing row and query keeps working, and the
-- Worker works before and after it is applied (it checks for the column once per isolate and
-- writes it only when it is there).
--
-- Only for a database made from an older worker/schema.sql (the live one, made 2026-12-10).
-- A database made from today's schema.sql already has the column, and ALTER TABLE ADD COLUMN
-- can't be run twice: a second run fails with "duplicate column name: source" and changes nothing.
--
--   npx wrangler@4.86.0 d1 execute kinepedia-alerts --local  --file worker/migrations/0001_watch_source.sql -c wrangler.watch.jsonc
--   npx wrangler@4.86.0 d1 execute kinepedia-alerts --remote --file worker/migrations/0001_watch_source.sql -c wrangler.watch.jsonc   (cam's go only)

-- where the signup came from: page (a record's Watch), table (Watch this filter), hero (the
-- front page), about (About's form); NULL for watches made before this column, or by a form
-- that doesn't say
ALTER TABLE watches ADD COLUMN source TEXT;
