// Shopify adapter: a store's own public product data, the same JSON its product page loads.
//
//   readProduct(url)  → { title, currency, variants: [{ id, title, price, available }] } | { error }
//
// url is any product link (/products/<handle>, with or without .js/.json or ?variant=).
// Prices come back in the store's presentment currency for where the request comes from, so the
// currency is read from a product page of the same store (Shopify.currency = {"active","rate"};
// /cart.js would say it too, but Shopify's robots.txt disallows it) and returned alongside: a job
// must compare like with like and skip a listing whose currency differs. A rate other than 1 means
// the store converted its prices for us; those readings are refused as not the store's own price.
import { get } from "./fetcher.mjs";

const productBase = (url) => {
  const u = new URL(url);
  const m = u.pathname.match(/^(.*\/products\/[^/.?]+)/);
  return m ? `${u.origin}${m[1]}` : null;
};

export const variantParam = (url) => new URL(url).searchParams.get("variant");

const currencies = new Map(); // origin → Promise<{ code, rate } | null>
export const pageCurrency = (html) => {
  const m = html.match(/Shopify\.currency\s*=\s*\{"active":"([A-Z]{3})","rate":"([\d.]+)"/);
  return m ? { code: m[1], rate: Number(m[2]) } : null;
};
const currencyOf = (base) => {
  const origin = new URL(base).origin;
  if (!currencies.has(origin))
    currencies.set(
      origin,
      get(base).then((r) => (r.ok ? pageCurrency(r.body) : null)),
    );
  return currencies.get(origin);
};

// Some stores price by the visitor's country (Shopify Markets: VAT, regional prices), so there is no
// one price to record: OpenELAB's AK10-9 is 875.95 € for DE, 883.31 € for FR, 959.38 € for US.
// Each store is tested once, on its first product, by asking for two countries.
const markets = new Map(); // origin → Promise<boolean>
const pricesFor = async (base, country) => {
  const r = await get(`${base}.js?country=${country}`);
  try {
    return r.ok
      ? JSON.parse(r.body)
          .variants.map((v) => v.price)
          .join(",")
      : null;
  } catch {
    return null;
  }
};
const pricedByCountry = (base) => {
  const origin = new URL(base).origin;
  if (!markets.has(origin))
    markets.set(
      origin,
      Promise.all([pricesFor(base, "US"), pricesFor(base, "DE")]).then(([us, de]) => us !== null && de !== null && us !== de),
    );
  return markets.get(origin);
};

export const isShopifyUrl = (url) => productBase(url) !== null;

export const readProduct = async (url, { maxAge } = {}) => {
  const base = productBase(url);
  if (!base) return { error: "not a /products/ link" };
  const r = await get(`${base}.js`, { maxAge });
  if (!r.ok) return { error: r.skipped ?? `HTTP ${r.status}`, status: r.status };
  let p;
  try {
    p = JSON.parse(r.body);
  } catch {
    return { error: "not a Shopify store (no product JSON)" };
  }
  if (!Array.isArray(p?.variants)) return { error: "not a Shopify store (no variants)" };
  const cur = await currencyOf(base);
  if (!cur)
    return {
      error: "store currency unknown (no Shopify.currency on its product page)",
    };
  if (cur.rate !== 1)
    return {
      error: `store converted its prices to ${cur.code} (rate ${cur.rate})`,
    };
  if (await pricedByCountry(base)) return { error: "store prices by the visitor's country (US and DE differ): no one price to record" };
  return {
    title: p.title,
    currency: cur.code,
    variants: p.variants.map((v) => ({
      id: String(v.id),
      title: v.title,
      price: v.price / 100,
      available: !!v.available,
    })),
  };
};
