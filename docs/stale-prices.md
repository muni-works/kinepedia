# Stale-price check

`npm run check-prices` (`scripts/check-prices.mjs`) re-reads the page behind every price on the
site and sorts each price into one of five groups. It covers robots, actuators, hands, drivers,
teleop and parts: every `prices[]` listing and every robot hand option's `price`.

| Status | Meaning |
|---|---|
| ok | the quote is still on the page, or the amount is in the page's shop data (the same test as `check-claims.mjs`) |
| changed | the page is up but the quote is gone, so the price or the listing likely changed. A suggested price is read from the store's own data: Shopify `/products/<handle>.js`, or schema.org JSON-LD, with the variant matched as `fetch:prices` matches it. Failing that, the report lists prices printed on the page within 2× of the old one, as a hint. |
| gone | HTTP 404 or 410, a redirect to the site's home page, or a page that says "not found" / "no longer available" |
| blocked | the store refused (403, 429, 503), robots.txt says no, a timeout (30 s), or another error. These are never retried or worked around. |
| unchecked | nothing for a fetch to check: no quote, an image source, or a quote held by a browser read (`research/rendered-checks.json`) |

```bash
npm run check-prices                                  # every price; report on stdout
npm run check-prices -- --report stale.md --json stale.json
npm run check-prices -- --only robstride              # a record path or url containing this text
npm run check-prices -- --write                       # notes on gone listings (below)
npm run check-prices -- --cached                      # reuse cached pages while editing the script
```

It never changes an amount, a quote or stock. Suggested prices go in the report for a person to
confirm in a browser, then edit by hand or with `npm run fetch:prices` (Shopify and JSON-LD
stores). Page-data suggestions carry "confirm in a browser", because a shop's JSON-LD can be on
another tax basis than its page (robosavvy, docs/fetching.md).

`--write` puts `stale <date>: <why>; check the listing by hand.` at the front of a gone listing's
`note`, and takes it off again when a later run reads the quote fine. It uses `note` rather than
a new field because price objects are `additionalProperties: false` in every schema. A note is
public on the product page and isn't in the change log (`history-core` logs no notes), so
review the diff before merging.

## How it reads

- Every request goes through the shared fetcher (`scripts/fetch/fetcher.mjs`): our user agent,
  robots.txt, one request per host at a time 1.5 s apart, a 30 s timeout, and a host that refuses
  is skipped for the rest of the run. Different hosts are read in parallel.
- Each page is read once per run, however many prices cite it, and fresh by default:
  `research/verify.mjs` now has `readPage(url, { fresh })`. `pageText` is unchanged and still
  reads its never-expiring cache, which suits research but not a staleness check.
- The text test is the claim check's: `found()`, then pdftotext's `-layout` reading for a PDF,
  then the amount in the raw HTML (`priceInHtml`, shared with `check-claims.mjs` through
  `scripts/claims.mjs`).
- A redirect is seen through the fetcher's new `url` field, which gives the final address.

Shared pieces moved so both scripts can import them without running anything: `claimsOf`,
`layoutText`, `priceInHtml` and the new `pricesOf` live in `scripts/claims.mjs`, and
`pickVariant` lives in `scripts/fetch/match.mjs`. `prices.mjs` still exports `pickVariant`.
`claimsOf` returns exactly what it did before: checked on all 5,914 claims in `data/`.

## Weekly, in CI: `.github/workflows/stale-prices.yml` (off)

The workflow is in the repo but **off**. As committed it runs only by hand (Actions →
stale-prices → Run). It is read-only (`contents: read`): the report goes to the run summary and
a `stale-prices` artifact (markdown and JSON), and nothing is committed, pushed or deployed. It
sits in `.github/workflows/` beside the others; forgejo reads that folder only while there's no
`.forgejo/workflows/`, so don't create one.

To switch it on (cam):

1. **Weekly:** uncomment the `schedule:` block. It is set for Wednesday 06:47 UTC, away from
   Monday's `prices` (05:37) and `drift` (06:17) jobs, which read the same stores.
2. **An issue with the report** (optional): set the repository variable `STALE_PRICES_ISSUE` to
   `true`. A run with anything changed or gone then opens one issue through forgejo's API, using
   `DATA_PR_TOKEN`. That token is documented as `write:repository`; creating issues needs
   `write:issue` too, which hasn't been tried. Add the scope or make a separate token.

It doesn't open a pull request: the check writes nothing unless `--write` is passed, so there is
no diff. To review gone-listing notes as a PR, run `--write` locally, or add a `--write` step and
the AGit push from `prices.yml` (`refs/for/main` with `DATA_PR_TOKEN`).

The `drift` job re-checks every claim weekly, these quotes included. This job adds what drift
doesn't: price suggestions, gone-versus-blocked, and a report that is only about prices.

## First run

2026-12-15, from home, about 1 m 40 s: **426 prices**. 407 ok, 5 changed, 0 gone, 6 couldn't be
read, 8 unchecked.

- changed: Booster T1 at Canada Satellite (page data 50,361.91 CAD, was 50,074.22, confirm in a
  browser); two Damiao DM-J4310 variants at OpenELAB (the store prices by visitor country, so
  there's no store reading, only prices seen on the page); Robotiq 2F-85 at Robotics Center
  (2 variants, none clearly the listing's); i2rt YAM at Robotics Center (store data still says
  $2,999, so only the page's wording moved).
- couldn't be read: RobotShop (403) and Seeed Studio (429; the rest of Seeed was then skipped),
  6 prices.
- unchecked: the 8 CubeMars and RobStride prices held by browser reads.

`--write` was tested on a forced 404 (note added) and on a listing that read fine (note taken
off), then reverted. The real run wrote nothing.
