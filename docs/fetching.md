# Automated fetching

Everything that reads the web on the data's behalf goes through one fetcher, and every
automated change reaches `main` only through a pull request a person merges.

```
claims (research, schedule, PRs) → fetch (scripts/fetch/fetcher.mjs) → verify → write YAML → npm run history → PR
```

## The fetcher: `scripts/fetch/fetcher.mjs`

One `get(url, { maxAge })` with the house rules built in:

- An honest user agent that names the site, `kinepedia-data-check/1 (+https://kinepedia.com)`,
  and the same headers on every request. `accept-language: en` is sent the way a browser sends
  it, because Shopify Markets prices a request without one in a different market (OpenELAB showed
  875.95 € bare and 959.38 € incl. VAT, the price its page shows a visitor).
- robots.txt is read once per host and obeyed. Shopify disallows `/cart.js`, so the store's
  currency is read from its product page instead.
- One request per host at a time, at least 1.5 s apart.
- A 403, 429 or 503 marks the host refused for the rest of the run. It is reported, never retried
  around: no other user agent, no proxies, no headless browser to get past a block. A person
  checks those stores by hand.
- Bodies are cached in `cad-src/.page-cache/raw` (git-ignored) for 12 hours by default.

Adapters read one kind of page: `scripts/fetch/shopify.mjs` reads a Shopify store's own product
data (`/products/<handle>.js`: every variant's price and whether it can be bought), and
`scripts/fetch/structured.mjs` reads the schema.org product data in other shops' pages.

Everything else reads through the fetcher too: the claim check (`research/verify.mjs`'s
`pageText`, used by `check-claims.mjs` on pull requests and by the weekly drift job, for HTML,
PDFs and GitHub files; a plain-text file such as a raw README or xacro is read both with its
markup stripped and as written, and a PDF claim not in the plain reading is tried against
pdftotext's `-layout` reading, where a table's row stays on one line) and the research scripts (`research/prices.mjs`, `research/robot-docs.mjs`).
`getBytes(url)` is the uncached variant for PDFs and photos. Nothing in the repo calls `fetch`
on a page directly any more. A store that refuses is now skipped for the rest of the run in the
drift job too, and its claims come out as "couldn't fetch: a reviewer should check it" warnings,
not errors.

## Price re-check: `npm run fetch:prices`

`scripts/fetch/prices.mjs` re-reads every robot and actuator listing whose store it can read, and
updates its `amount`, `availability` and the source's `retrieved` date. Two readers:

- **Shopify** (`shopify.mjs`): the store's `/products/<handle>.js`, every variant's price and
  "available" flag.
- **Page data** (`structured.mjs`): the schema.org `Product` JSON-LD many other shops put in their
  pages for search engines (WooCommerce, Magento, hand-built shops: Westwood, CubeMars, OZ Robotics,
  roboticscenter.ai, robotlab, top3dshop, robosavvy). A `/products/` url that turns out not to be
  Shopify (its `.js` is a 404) is read this way too. A price range (`AggregateOffer`), no
  currency, or a zero price (price on request) isn't used. Seeed's range is one offer per
  warehouse (RS00: $125 from CN and DE, $139.99 from US; stock differs by warehouse too), which is
  the country problem again, and its data isn't reliable (the reBot arm, $1,599 on the page, is
  $9.90 in every warehouse), so Seeed stays hand-checked. Microdata (`itemprop="price"`) isn't
  read: Generation Robots' gave prices on another basis than its page text (×1.176 on every
  ROBOTIS item) and €0 for robots.

About 100 of 194 listings read cleanly today. The rest are news stories and makers' pages with no
shop data, price ranges, and stores that refuse; they stay hand-checked.

A listing changes only when:

- the store answered, and its currency is the listing's currency (nothing is converted, and a
  store that converted its prices for the request is skipped)
- the store doesn't price by the visitor's country. Each store is asked for one product's
  prices as `?country=US` and `?country=DE`; if they differ there is no one price to record and
  the store is skipped. OpenELAB does this (AK10-9: 875.95 € DE, 883.31 € FR, 959.38 € US), so
  its listings stay hand-checked, with euro (openelab.io) links pinned to `?country=DE` so the
  page shows one price; a first run that didn't know this logged market differences
  as price changes and was reverted before it was pushed.
- exactly one variant is the listing's: by `?variant=` in the url, else the variant title in the
  quote, else the variant the record's `includes` names, else the only variant, else the one at
  the recorded price, else the one within 25% of it (flagged for a reviewer)
- for a new price, a new quote is found on the cited page's visible text (scripts and tag
  attributes stripped, so the shop data can't confirm itself), written as the page writes it, so
  the claim check still passes
- page data only: the old quote is gone from the page. If the data says another price while the
  page still shows the old one, the data is on another basis (robosavvy's is without VAT, 1.2×
  lower) and the listing is skipped. The country test above is Shopify-only, so every price change
  from page data is marked in the report: confirm it in a browser before merging.

Several listings on one page that land on one variant (quantity tiers, bundles) keep their
prices; only their stock updates. Stock: Shopify's "available" is also true for pre-orders, so
available becomes `in_stock` only when the cited page's visible text doesn't say pre-order,
backorder, restock or sold out (English or Japanese), and never over a recorded `preorder` or
`backorder`; not available becomes `out_of_stock` unless the record says `discontinued`. Page
data gives availability directly (`InStock`, `PreOrder`, `BackOrder`, `OutOfStock`,
`Discontinued`); none given leaves stock alone. It's one offer for the whole product, so it never
sets `in_stock` over a recorded `out_of_stock`, `backorder`, `preorder` or `discontinued` (read
by hand, maybe for one option), nor for a listing that names an option in `includes` when the data
has one offer (CubeMars AK60-6 shows "out of stock" only once "Driver
Board: NO" is picked, while its page data says InStock). They go in the report to check. A
source's `retrieved` date moves only when its quote is on the cited page that day.

```bash
npm run fetch:prices -- --dry               # read and report, write nothing
npm run fetch:prices -- --only openelab     # just one store or record
npm run fetch:prices && npm run history     # a real run, then log it
```

The report lists what changed (with how each variant was matched), what was skipped and why,
and the stores that refused. Read the flagged rows before merging: "the note mentions a price"
means the record's free-text note may now be stale.

## Weekly: `.github/workflows/prices.yml`

Mondays 05:37 UTC, and by hand from the Actions tab. It runs the re-check, `npm run history`
and `npm run validate`, then opens a pull request with the edits, with the report as its body.
A run that only moved read dates opens nothing; the dates ride along with the next real change.
First run in CI, 2026-12-09 (Shopify reader only): the same result as locally (71 read, 46
skipped, no change), so it opened nothing. RobotShop refused from GitHub as it does from home; no
other store did.

The job runs on forgejo (git.pedersen.garden), which is where the repo lives now; bifrost mirrors
it to GitHub.

Setup, once: a forgejo access token (scope `write:repository`) of a user with write access, saved
as the repo secret `DATA_PR_TOKEN`. The workflow opens the pull request with an AGit push to
`refs/for/main` as that user, so `validate.yml` runs on it. Forgejo's job token can push but can't
open a pull request, so without the secret a run with changes pushes a `data/prices-*` branch and
fails, so it gets noticed.

The runner is on the home connection, so stores that block data-center addresses should refuse
less often than they did on GitHub's runners. Those show up under "Stores that refused"; run the job locally or check them by
hand.

## Price history on the site

`src/lib/price-history.ts` builds one series per store page from the change log, and
`src/components/product/PriceHistory.astro` draws it under "Where to buy" as a step line: a
price holds until the log says it changed, and the line ends at the source's `retrieved` date.
Nothing is drawn until a page's price has really changed once.

## Stale prices: `npm run check-prices`

Re-reads every price's page and reports which quotes are gone, which pages are gone, and a
suggested price where the store's data gives one. It writes nothing but optional notes;
[stale-prices.md](stale-prices.md).

## Next

1. Let the weekly drift job (`drift.yml`) open a pull request too, not only upload a report.
2. Move the research scripts onto one claim format, one at a time.
