// The product data many shops put in their pages for search engines (schema.org Product) in a
// <script type="application/ld+json"> block. One reader covers WooCommerce, Magento, PrestaShop,
// BigCommerce and hand-built shops. itemprop="price" microdata is parsed by microOffers but not
// used (Generation Robots' was on another tax basis than its page). docs/fetching.md.
//
// readOffers(url) → { currency, variants: [{ id, title, price, available, stock }] } or { error }
//   price      a number in the page's currency
//   stock      the schema availability mapped to our values, or undefined when the page doesn't say
//   available  true / false / undefined, for the same matching rules as the Shopify reader
import { get } from "./fetcher.mjs";

const blocks = (html) =>
  [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].flatMap((m) => {
    try {
      return [JSON.parse(m[1].trim())];
    } catch {
      return [];
    }
  });
const flat = (x) => (Array.isArray(x) ? x.flatMap(flat) : x && typeof x === "object" ? [x, ...flat(x["@graph"] ?? [])] : []);
const isType = (o, t) => [].concat(o?.["@type"] ?? []).some((x) => String(x).replace(/^.*[/#:]/, "") === t);

/** schema.org availability → ours; undefined when absent or unknown */
export const stockOf = (a) => {
  const k = String(a ?? "")
    .replace(/^.*[/#:]/, "")
    .toLowerCase();
  if (["instock", "limitedavailability", "onlineonly", "instoreonly"].includes(k)) return "in_stock";
  if (k === "preorder" || k === "presale") return "preorder";
  if (k === "backorder") return "backorder";
  if (k === "outofstock" || k === "soldout") return "out_of_stock";
  if (k === "discontinued") return "discontinued";
  return undefined;
};
const availableOf = (stock) => (stock === undefined ? undefined : stock === "in_stock");

const num = (v) => {
  if (typeof v === "number") return v;
  const s = String(v ?? "").trim();
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
};

/** offers from JSON-LD: a Product's offers, or a ProductGroup's variants' offers */
export const ldOffers = (html) => {
  const nodes = blocks(html).flatMap(flat);
  const products = nodes.filter((o) => isType(o, "Product") || isType(o, "ProductGroup"));
  const out = [];
  for (const p of products) {
    const owners = [p, ...[].concat(p.hasVariant ?? []).filter((v) => typeof v === "object")];
    for (const owner of owners)
      for (const o of [].concat(owner.offers ?? []).flatMap(flat)) {
        if (isType(o, "AggregateOffer")) {
          out.push({ aggregate: true });
          continue;
        }
        if (!isType(o, "Offer") && o.price === undefined) continue;
        const price = num(o.price ?? o.priceSpecification?.price);
        const stock = stockOf(o.availability);
        out.push({
          id: String(o.sku ?? owner.sku ?? o.url ?? owner.name ?? ""),
          title: String(owner === p ? (o.name ?? p.name ?? "") : (owner.name ?? o.name ?? "")),
          price,
          currency: o.priceCurrency ?? o.priceSpecification?.priceCurrency,
          stock,
          available: availableOf(stock),
        });
      }
  }
  return out;
};

/** microdata: itemprop="price" content="…" next to itemprop="priceCurrency" (one product per page) */
export const microOffers = (html) => {
  const attr = (prop) =>
    [...html.matchAll(new RegExp(`<[^>]*itemprop=["']${prop}["'][^>]*>`, "gi"))].map((m) => (m[0].match(/\b(?:content|href)=["']([^"']*)["']/i) ?? [])[1]);
  const prices = [...new Set(attr("price").filter(Boolean))];
  const currencies = [...new Set(attr("priceCurrency").filter(Boolean))];
  const avail = [...new Set(attr("availability").filter(Boolean))];
  if (prices.length !== 1 || currencies.length !== 1) return prices.length ? [{ aggregate: true }] : [];
  const stock = avail.length === 1 ? stockOf(avail[0]) : undefined;
  return [{ id: "", title: "", price: num(prices[0]), currency: currencies[0], stock, available: availableOf(stock) }];
};

export const readOffers = async (url) => {
  const r = await get(url, { maxAge: 0 }); // fresh: stock moves; the re-check reads this copy again
  if (!r.ok) return { error: r.skipped ?? `HTTP ${r.status}`, status: r.status };
  // JSON-LD only: microdata (Generation Robots) gave prices on another tax basis than the page's
  // own, and €0 for price-on-request robots, so it isn't read; microOffers stays for a later look
  const offers = ldOffers(r.body);
  const from = "ld+json";
  if (!offers.length) return { error: "no shop data on the page" };
  if (offers.some((o) => o.aggregate)) return { error: "the page gives a price range, not one price" };
  if (offers.some((o) => !Number.isFinite(o.price) || o.price <= 0))
    return { error: "a price in the shop data isn't a plain positive number (price on request?)" };
  const currencies = [...new Set(offers.map((o) => o.currency))];
  if (currencies.length !== 1 || !currencies[0])
    return { error: currencies[0] ? `prices in several currencies (${currencies.join(", ")})` : "no currency in the shop data" };
  // the same offer repeated (a page with two product blocks) is one offer
  const seen = new Map();
  for (const o of offers) seen.set(`${o.id}|${o.title}|${o.price}|${o.stock}`, o);
  const variants = [...seen.values()].map(({ id, title, price, stock, available }) => ({ id, title: title || "Default Title", price, stock, available }));
  return { currency: currencies[0], variants, from };
};
