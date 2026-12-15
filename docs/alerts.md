# Watch alerts

A **Watch** button on every robot, actuator, part and vendor page, and **Watch this filter** on
the robots, actuators and vendors tables, email a reader when what they watch changes in the
change log (`data/history/`, see [history.md](history.md)). The front page's hero and About's
watching section have a broader form: an email box and a chip per category of change (new
robots, new actuators, …, price changes, availability), all on by default, which is a watch on
everything. Email only, no account. What people watch is also demand data: what to read next,
and who cares about what. The watch list is the site's only email list.

**Status: live since 2026-12-11** (`DRY_RUN` `"0"`, built with `PUBLIC_WATCH=1`). Category
watches and the front-page form need one migration first: see [Migrations](#migrations).
Workers Logs are on (`observability`), so the cron's summary line and each dry-run email can be
read afterwards in the dashboard (Workers & Pages → kinepedia → Logs).

## Decisions (cam, 2026-12-10)

| | |
| --- | --- |
| storage | Cloudflare D1, on the same Worker |
| sending | Cloudflare Email Service (the Worker's `send_email` binding), from `alerts@kinepedia.com` |
| how often | the watcher picks: at most once a day, or once a week |
| spam | Turnstile (managed, interaction-only), a honeypot field, a per-network rate limit, double opt-in |
| a filter fires when | a record newly matches it, or a record that matches it changes. A record leaving the filter says nothing. |

Email Service is for transactional mail. Alerts someone asked for and confirmed fit; the list
can't be reused through it for a newsletter or offers, and the consent wording promises nothing
else is sent.

## How it fits together

```
build   src/pages/alerts/feed.json.ts → dist/alerts/feed.json
        recent events (60 days), worded as /changes/ words them, each keyed by a hash of its
        log line; the rows of the robots/actuators/vendors tables (their data-* values); the
        name and page of everything watchable
Worker  worker/index.ts, on /api/* only (assets.run_worker_first); every other address is a
        static file served without running it
core    worker/core.ts: targets, filter matching, the email words. No Worker or Node APIs, so
        the Worker and the dry run share it
D1      worker/schema.sql
```

### A watch

| target | matches |
| --- | --- |
| `robot:<slug>` | events about that robot |
| `actuator:<vendor/model>` | events about that actuator |
| `hand:<vendor/model>` | events about that hand or gripper (a robot's hand options are the robot's events) |
| `teleop:<vendor/model>` | events about that teleop rig (glove, leader arm, headset). Teleop rigs have no table, so no `filter:` matches them |
| `vendor:<slug>` | events about the vendor and everything under it (its robots, actuators and hands) |
| `part:<kind/id>` | robots' on-board events naming that part record (`chips[chips/jetson-orin-nx]`); parts log nothing of their own. An entry that names the part only as one of a buyer's options, or by a label not linked to the record, isn't caught |
| `filter:<table>?<query>` | `robots`, `actuators`, `hands` or `vendors`: the table's address query (`type=humanoid&price_max=50000`, as `UrlFilters` writes it), matched against the feed's rows the way `FilterBar` matches them |
| `all` | every event in the feed, of any kind (a kind added later is included) |
| `cat:<a>,<b>` | events in those categories (below), written in `CATEGORIES` order. All seven is stored as `all` |

#### Categories (`CATEGORIES`, `catOf` in worker/core.ts)

Every event falls in exactly one, so the seven together are `all`. Only what the change log can
tell apart: a new record is a `record-added` event of its kind, and prices and availability are
field groups (`lib/changes` `fieldGroup`, carried on each feed event as `field`).

| id | events | "and N more" links to |
| --- | --- | --- |
| `new-robots`, `new-actuators`, `new-hands`, `new-vendors` | `record-added` of that kind | `/changes/?kind=robot&type=new%20record` … |
| `prices` | field group `price` (`prices[<url>]`, any kind) | `/changes/?field=price` |
| `availability` | field group `availability` (`stock[<url>]`, a robot's `availability`): on sale, back in stock, sold out | `/changes/?field=availability` |
| `other` ("Specs and other changes") | everything else: specs, on-board entries, supply chain, vendor facts, removals, a new record of a kind with no category | `/changes/` |

New teleop rigs (and motor drivers) have no category of their own and fall in `other`. Teleop
joined the log on 2026-12-15 with a `record-added` for each rig already on the site; the feed
leaves those seed lines out (`TELEOP_SEEDED` in feed.json.ts) so broad watches aren't told 14
old rigs are new. Driver events are still kept out of the feed entirely. An address has **one** broad watch: confirming a new `all`/`cat:`
watch retires the address's confirmed one (and its waiting lines). A pending one keeps its link.

A filter target is checked before it is stored: set values must be ones some row has, the name
box keeps only letters, digits and `- . +` (at most 40), and the whole target is at most 400
characters, so nothing a stranger types reaches an email's subject or body.

How often is per address, not per watch: the form asks with each watch, and the last one
confirmed sets it for the address.

A filter keeps the row ids it matched last run (`watches.matched`); a row in the new match but
not the old gets "Now matches this filter", and any event about a row in the new match is
passed on. Filters on the four part tables aren't offered: parts have no events.

### Signup, confirm, stop

- `POST /api/watch` (email, target, frequency, Turnstile token, honeypot `website`, and `source`:
  page, table, hero or about). The broad form sends no `target`: one `cat` field per ticked
  category (and `cats=1`, so none ticked is "pick at least one"); the Worker builds `cat:…` or
  `all` from them, so the form works without its script. It checks
  Turnstile, allows 10 signups an hour per network (a salted, daily-rotated hash of the IP, kept a
  day) and 3 confirm emails a day per address (counted on the address, whatever is asked), then
  stores the watch unconfirmed and sends the confirm email. The answer is the same whether the address or watch is new, so the form says
  nothing about who is subscribed.
- `GET /api/confirm?t=w_…` shows a Confirm button; only the `POST` confirms, because mail
  scanners open links. Confirming a filter watch records what it matches now, so nothing has
  "entered" yet.
- `GET /api/stop?t=w_…` stops one watch, `?t=s_…` every watch, and deleting the address with
  them. Both are a page with a button; the `POST` acts. The digest's `List-Unsubscribe` header
  points at the `s_` link with `List-Unsubscribe-Post: List-Unsubscribe=One-Click`, which
  Gmail and Yahoo POST to directly.
- Tokens are 128 random bits in D1; no address is ever put in a link.

### The daily run (cron, 14:00 UTC)

1. Delete unconfirmed watches and addresses older than 7 days, and rate-limit rows older than a day.
2. Read `/alerts/feed.json` from the Worker's own assets. Events whose key isn't in the `seen`
   state row are new. **The first run only records**: with no `seen` row yet, everything already
   logged is marked seen and nothing is sent.
3. For each confirmed watch, work out its lines; then, in one batch (one transaction), file them
   in `outbox` (a row per watch with news), update filters' `matched`, and write the new `seen`
   list. A failure leaves nothing half done, and the next run tries again.
4. For each address with lines that is due (daily: every run; weekly: a week since its last
   digest), send one digest, then clear its lines (by id, one bound value). A send that fails
   leaves the lines for the next run and doesn't stop the others; an address Cloudflare reports
   as suppressed (hard bounce, complaint) is deleted.

A digest groups lines by watch, folds a record's supply-chain ("Graph") lines into one, carries
at most 60 lines (the rest: "and N more" → /changes/), and has a stop link per watch and one
for all. A broad watch is summarized at send time (`summarize`), so a weekly digest counts the
whole week: per category, a count ("Price changes (119 on 40 records)"), the five records
changed most recently (a record's one change as its line, or "3 price changes"), and "and N
more" linking to that category on /changes/. The whole 60-day feed at once (the worst case) is
about 45 lines. A line a specific watch already shows in the same email isn't repeated under the
broad one, which comes last. Plain text and simple HTML, no tracking pixels or tracked links.

Keys are hashes of the log line itself, so `npm run history -- --forget` dropping other lines
moves nothing; a feed event stays sendable for 60 days after its log date.

## Trying it

Dry run, no Worker or database: print the emails for some watches and recent events.

```bash
npm run build
npm run alerts                                   # sample watches, the latest logged day
npm run alerts -- --since 2026-12-01 --confirm   # also the confirm emails
npm run alerts -- --watch robot:unitree-g1 --watch "filter:robots?type=humanoid&price_max=50000"
npm run alerts -- --frequency weekly --html
```

The whole thing locally (the "watch" entry in `.claude/launch.json` runs the `wrangler dev` line):

```bash
cp .dev.vars.example .dev.vars        # Turnstile's test secret, and DEV_RUN=1
PUBLIC_WATCH=1 npx astro build
npx wrangler@4.86.0 d1 execute kinepedia-alerts --local --file worker/schema.sql -c wrangler.watch.jsonc
npx wrangler@4.86.0 dev --local -c wrangler.watch.jsonc --port 8787
curl -X POST http://localhost:8787/api/dev/run   # the daily run, now
```

`wrangler dev` never sends: with the binding local it logs each email. `wrangler.watch.jsonc` has
`DRY_RUN` `"0"` since going live, so put `DRY_RUN=1` in `.dev.vars` as well, which logs before the
binding is reached. Build with the test site key (`.env.production` holds the real one):
`PUBLIC_TURNSTILE_SITEKEY=1x00000000000000000000AA PUBLIC_WATCH=1 npx astro build`; rebuilding
deletes `dist/` under a running `wrangler dev`, so start it again after. With the custom-domain
route in the config, `wrangler dev` hands the Worker kinepedia.com URLs; add
`--local-upstream localhost:8787` so `/api/dev/run` sees localhost. To try the worst case, set
`state.seen` to `'[]'` locally and run again: every feed event arrives as new. The cron test route
(`/__scheduled`) doesn't reach the Worker with assets in front, so `/api/dev/run` runs the same
job; it answers only on localhost with `DEV_RUN=1`, which only `.dev.vars` sets.

## Migrations

`worker/schema.sql` is the whole schema for a new database. A live database gets changes as
numbered files in `worker/migrations/`, additive only, each safe to apply before or after the
Worker that uses it is deployed (a push to main deploys; the SQL is run by hand).

| file | adds | Worker without it |
| --- | --- | --- |
| `0001_watch_source.sql` | `watches.source` (page, table, hero, about) | checks once per isolate (`pragma_table_info`) and leaves the column out; signups work the same |

Apply (cam's go; read-only check first):

```bash
npx wrangler@4.86.0 d1 execute kinepedia-alerts --remote -c wrangler.watch.jsonc --command "SELECT name FROM pragma_table_info('watches')"
npx wrangler@4.86.0 d1 execute kinepedia-alerts --remote -c wrangler.watch.jsonc --file worker/migrations/0001_watch_source.sql
```

Run it once: a second run fails with "duplicate column name: source" and changes nothing. A
Worker isolate that started before the migration keeps leaving the column out until it is
recycled (minutes to hours), so the first hero signups may have `source` NULL.

## Demand data

```bash
npx wrangler@4.86.0 d1 execute kinepedia-alerts --remote -c wrangler.watch.jsonc --command \
  "SELECT target, label, count(*) AS watchers FROM watches WHERE confirmed_at IS NOT NULL AND removed_at IS NULL GROUP BY target ORDER BY watchers DESC LIMIT 50"
```

Which form brings people (after migration 0001):

```bash
npx wrangler@4.86.0 d1 execute kinepedia-alerts --remote -c wrangler.watch.jsonc --command \
  "SELECT coalesce(source, '?') AS source, count(*) AS watches FROM watches WHERE confirmed_at IS NOT NULL AND removed_at IS NULL GROUP BY source"
```

Stopped watches keep their row (`removed_at`), so what people stopped caring about is there too;
a broad watch replaced by a new choice of categories is one of those.
Stopping every watch deletes the address and its rows.

## Limits to check before turning it on

Local dev enforces none of the plan's limits. Each run is a handful of queries plus one batch
with a statement per watch that has news, and per due address one read, one send and one batch;
signup and confirm parse the ~600 KB feed (cached per isolate for 5 minutes). Check the account's
plan for CPU time per invocation, D1 queries per invocation and Email Service's daily quota.
Hundreds of watchers fit; many thousands would want the digests fanned out through a Queue.
A broad watch files every event it matches in one outbox row (~200 bytes a line): an ordinary day
is a few KB, but the whole 60-day feed is ~350 KB, so a row near D1's 2 MB limit would take a
very large logging week for a weekly `all` watcher.

## Turning it on (each step needs cam's go; 1–5 done 2026-12-10, 6 on the alerts-live branch)

1. Put the kinepedia.com zone on Cloudflare (still open, see [deploy.md](deploy.md)).
2. Onboard it for sending: `npx wrangler email sending enable kinepedia.com` (SPF and DKIM
   records are added); add a DMARC record.
3. `npx wrangler@4.86.0 d1 create kinepedia-alerts`; put its id in `wrangler.watch.jsonc`; apply
   `worker/schema.sql` with `--remote`.
4. A Turnstile widget for kinepedia.com (managed mode): the site key goes in the build as
   `PUBLIC_TURNSTILE_SITEKEY` (in `.env.production`), the secret into the Worker with `wrangler secret put TURNSTILE_SECRET`.
5. Deploy with `wrangler.watch.jsonc` (in the workflow: `-c wrangler.watch.jsonc`, or make it
   `wrangler.jsonc`), still built **without** `PUBLIC_WATCH` and with `DRY_RUN` `"1"`, and let the
   cron run once: it primes the `seen` list, and no one can sign up yet.
6. Then, together: set `DRY_RUN` to `"0"` and build with `PUBLIC_WATCH=1`. Never the form with
   `DRY_RUN` on: visitors would be told to check their inbox and get nothing, and their confirm
   links would sit in the logs.

`SITE_URL` is `https://kinepedia.com`; while the site is only on workers.dev, links in emails
would point at a domain that isn't serving yet, which is one more reason to wait for step 1.
