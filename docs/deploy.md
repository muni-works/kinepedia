# Deploy: Cloudflare Workers

The site is static. `npm run build` writes it to `dist/` (validation, table thumbnails, then
Astro), and Cloudflare Workers serves `dist/` as static assets (`wrangler.watch.jsonc`), with a
Worker only on `/api/*` for watch alerts (below).

- **Addresses:** `html_handling: force-trailing-slash` matches Astro's `trailingSlash: "always"`
  (`/robots` → `/robots/`). An unknown address gets the site's own `404.html` with a 404 status.
- **Redirects:** `public/_redirects`, the old actuator.wiki addresses.
- **Caching:** `public/_headers`. Astro's hashed bundles (`/_astro/`) are cached for a year;
  pictures, thumbnails and models for a day, then revalidated; pages always revalidate.
- **Limits:** Workers assets allow 20,000 files of up to 25 MiB each. The site is about 2,200
  files and 73 MB, with nothing near the per-file limit.

## Watch alerts

`wrangler.watch.jsonc` is the same Worker plus the alerts script on `/api/*`, a D1 database, the
email binding and a daily cron. The deploy below uses it (since 2026-12-10), with `DRY_RUN` on so
no email is sent; `wrangler.jsonc` is the static-only fallback. See [alerts.md](alerts.md).

## Automatic deploys

`.github/workflows/deploy.yml` (run by forgejo's runner) builds and deploys every push to `main`.
It needs two repository secrets:

- `CLOUDFLARE_API_TOKEN`: a Cloudflare API token with **Account · Workers Scripts · Edit**
- `CLOUDFLARE_ACCOUNT_ID`: the account's id (Workers & Pages overview, right-hand column)

Without them the job logs that and stops, so nothing else fails.

The first deploy creates the `kinepedia` Worker at `kinepedia.<account>.workers.dev`. To serve
it at kinepedia.com, the domain's zone must be on Cloudflare; then uncomment the `routes` entry
in `wrangler.jsonc` (a custom domain, which makes its own DNS record and certificate).

## By hand

```bash
npm run build
npx wrangler@4.86.0 deploy --dry-run   # what would be uploaded, no account needed
npx wrangler@4.86.0 dev --local        # serve dist/ the way Workers will, on :8787
npx wrangler@4.86.0 login && npx wrangler@4.86.0 deploy
```

Wrangler is pinned at 4.86.0 because later versions need Node 22, while CI and this repo use
Node 20. The compatibility date (2026-05-01) is the newest that version's local runtime knows;
it makes no difference to static assets.
