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
data (`/products/<handle>.js`: every variant's price and whether it can be bought). PDFs, GitHub
files and plain HTML still go through `research/verify.mjs`; moving them onto this fetcher is the
next step (below).

## Price re-check: `npm run fetch:prices`

`scripts/fetch/prices.mjs` re-reads every robot and actuator listing on a Shopify store (about 70
of 194 read cleanly today) and updates its `amount`, `availability` and the source's `retrieved` date. The
other listings (WooCommerce, Magento, press releases) stay hand-checked.

A listing changes only when:

- the store answered, and its currency is the listing's currency (nothing is converted, and a
  store that converted its prices for the request is skipped)
- the store doesn't price by the visitor's country. Each store is asked for one product's
  prices as `?country=US` and `?country=DE`; if they differ there is no one price to record and
  the store is skipped. OpenELAB does this (AK10-9: 875.95 € DE, 883.31 € FR, 959.38 € US), so
  its listings stay hand-checked; a first run that didn't know this logged market differences
  as price changes and was reverted before it was pushed.
- exactly one variant is the listing's: by `?variant=` in the url, else the variant title in the
  quote, else the variant the record's `includes` names, else the only variant, else the one at
  the recorded price, else the one within 25% of it (flagged for a reviewer)
- for a new price, a new quote is found on the cited page itself, written as the page writes it,
  so the claim check still passes

Several listings on one page that land on one variant (quantity tiers, bundles) keep their
prices; only their stock updates. Stock: Shopify's "available" is also true for pre-orders, so
available becomes `in_stock` only when the cited page's visible text doesn't say pre-order,
backorder, restock or sold out (English or Japanese), and never over a recorded `preorder` or
`backorder`; not available becomes `out_of_stock` unless the record says `discontinued`. A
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
It hasn't run in CI yet.

Setup, once, in the repo settings:

- Actions → General → Workflow permissions: allow GitHub Actions to create pull requests.
- Recommended: a fine-grained token (or GitHub App token) with contents and pull-requests write,
  saved as the secret `DATA_PR_TOKEN`. A pull request opened with the default `GITHUB_TOKEN`
  doesn't trigger other workflows, so `validate.yml` won't run on it.

GitHub's runners come from data-center addresses, which some stores block more readily than a
home connection. Those show up under "Stores that refused"; run the job locally or check them by
hand.

## Price history on the site

`src/lib/price-history.ts` builds one series per store page from the change log, and
`src/components/product/PriceHistory.astro` draws it under "Where to buy" as a step line: a
price holds until the log says it changed, and the line ends at the source's `retrieved` date.
Nothing is drawn until a page's price has really changed once.

## Next

1. Move `research/verify.mjs` (claim checks, research scripts) onto the shared fetcher, so they
   get the same user agent, robots.txt and refusal handling. Today it sends Node's default
   headers.
2. Let the weekly drift job (`drift.yml`) open a pull request too, not only upload a report.
3. Move the research scripts onto one claim format, one at a time.
