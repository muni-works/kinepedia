# Watch alerts

A **Watch** button on every robot, actuator, part and vendor page, and **Watch this filter** on
the robots, actuators and vendors tables, email a reader when what they watch changes in the
change log (`data/history/`, see [history.md](history.md)). Email only, no account. What people
watch is also demand data: what to read next, and who cares about what.

**Status: built, off.** Nothing is deployed, no database or key exists, and no email has been
sent. The UI only draws when the site is built with `PUBLIC_WATCH=1`, and the Worker only
deploys from `wrangler.watch.jsonc`, which the deploy workflow does not use. Turning it on is
listed at the end.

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
| `vendor:<slug>` | events about the vendor and everything under it (its robots and actuators) |
| `part:<kind/id>` | robots' on-board events naming that part record (`chips[chips/jetson-orin-nx]`); parts log nothing of their own |
| `filter:<table>?<query>` | the table's address query (`type=humanoid&price_max=50000`, as `UrlFilters` writes it), matched against the feed's rows the way `FilterBar` matches them |

A filter keeps the row ids it matched last run (`watches.matched`); a row in the new match but
not the old gets "Now matches this filter", and any event about a row in the new match is
passed on. Filters on the four part tables aren't offered: parts have no events.

### Signup, confirm, stop

- `POST /api/watch` (email, target, frequency, Turnstile token, honeypot `website`). It checks
  Turnstile, allows 10 signups an hour per network (a salted, daily-rotated hash of the IP, kept a
  day) and 3 confirm emails a day per address, then stores the watch unconfirmed and sends the
  confirm email. The answer is the same whether the address or watch is new, so the form says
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
2. Read `/alerts/feed.json` from the Worker's own assets. Events whose key isn't in `seen_events`
   are new; record them. **The first run only records**: everything already logged is marked
   seen and nothing is sent.
3. For each confirmed watch, file its lines in `outbox`.
4. For each address with lines that is due (daily: every run; weekly: a week since its last
   digest), send one digest, then clear its lines.

A digest groups lines by watch, folds a record's supply-chain ("Graph") lines into one, carries
at most 60 lines (the rest: "and N more" → /changes/), and has a stop link per watch and one
for all. Plain text and simple HTML, no tracking pixels or tracked links.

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

`wrangler dev` never sends: with the binding local it logs each email, and `DRY_RUN=1` (the
default in `wrangler.watch.jsonc`) logs before the binding is reached. The cron test route
(`/__scheduled`) doesn't reach the Worker with assets in front, so `/api/dev/run` runs the same
job; it answers only on localhost with `DEV_RUN=1`, which only `.dev.vars` sets.

## Demand data

```bash
npx wrangler@4.86.0 d1 execute kinepedia-alerts --remote -c wrangler.watch.jsonc --command \
  "SELECT target, label, count(*) AS watchers FROM watches WHERE confirmed_at IS NOT NULL AND removed_at IS NULL GROUP BY target ORDER BY watchers DESC LIMIT 50"
```

Stopped watches keep their row (`removed_at`), so what people stopped caring about is there too.
Stopping every watch deletes the address and its rows.

## Turning it on (each step needs cam's go)

1. Put the kinepedia.com zone on Cloudflare (still open, see [deploy.md](deploy.md)).
2. Onboard it for sending: `npx wrangler email sending enable kinepedia.com` (SPF and DKIM
   records are added); add a DMARC record.
3. `npx wrangler@4.86.0 d1 create kinepedia-alerts`; put its id in `wrangler.watch.jsonc`; apply
   `worker/schema.sql` with `--remote`.
4. A Turnstile widget for kinepedia.com (managed mode): the site key goes in the build as
   `PUBLIC_TURNSTILE_SITEKEY`, the secret into the Worker with `wrangler secret put TURNSTILE_SECRET`.
5. Deploy with `wrangler.watch.jsonc` (in the workflow: `-c wrangler.watch.jsonc`, or make it
   `wrangler.jsonc`) and build with `PUBLIC_WATCH=1`. `DRY_RUN` stays `"1"`: the first cron run
   primes `seen_events`, and signups log their confirm email instead of sending.
6. Set `DRY_RUN` to `"0"` to send.

`SITE_URL` is `https://kinepedia.com`; while the site is only on workers.dev, links in emails
would point at a domain that isn't serving yet, which is one more reason to wait for step 1.
