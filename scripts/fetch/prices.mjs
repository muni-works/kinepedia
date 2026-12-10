// Price re-check: re-reads every robot, actuator and hand listing whose store is a Shopify shop or puts
// schema.org product data (JSON-LD) in its pages, and updates its price, stock and read date in the
// record. Run `npm run history` after it so the
// change log (and the price charts built from it) picks the changes up. docs/fetching.md.
//
//   node scripts/fetch/prices.mjs [--dry] [--report <file>] [--only <text>]
//
//   --dry      read and report, write nothing
//   --report   also write the markdown report to <file> (the weekly workflow puts it in the PR)
//   --only     just the listings whose record file or store url contains <text>
//
// A listing changes only when all of this holds:
//   - the store answered (a refusal or robots.txt "no" is reported, never worked around)
//   - the store's currency is the listing's currency (nothing is converted)
//   - exactly one variant is the listing's: by ?variant= in the url, else by the variant title in
//     the quote, else the one the record's includes names, else the only variant, else the one at
//     the recorded price, else the one within 25% of it (flagged in the report for a reviewer)
//   - for a new price, a new quote is found on the cited page itself, so the claim check still
//     passes; if none is, the reading is reported and the record left alone
//   - the store doesn't price by the visitor's country (no one price to record; Shopify only, so
//     every price change from page data is marked for the reviewer)
//   - page data only: the old quote is gone from the page (if it's still there, the data is on
//     another basis, such as without tax, and the listing is skipped)
// Stock, page data: its availability (InStock, PreOrder, BackOrder, OutOfStock, Discontinued) as
// given, nothing when it gives none, and never in_stock over a hand-read out_of_stock, backorder,
// preorder or discontinued, nor for a listing that names an option (includes) when the data has
// one offer (it's for the whole product; the record may be one option's).
// Stock, Shopify: available → in_stock unless the record says preorder or backorder, and only
// when the cited page doesn't itself say pre-order, backorder, restock or sold out (Shopify's flag
// is also true for pre-orders); not available → out_of_stock unless it says discontinued.
// A source's retrieved date moves only when its quote (old or new) is on the cited page today.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, relative, dirname } from "node:path";
import { parseDocument } from "yaml";
import { blockedHosts, get } from "./fetcher.mjs";
import { isShopifyUrl, readProduct, variantParam } from "./shopify.mjs";
import { readOffers } from "./structured.mjs";
import { found, htmlText, norm } from "../../research/verify.mjs";

const repo = join(dirname(new URL(import.meta.url).pathname), "../..");
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);
const DRY = process.argv.includes("--dry");
const ONLY = arg("--only");
const REPORT = arg("--report");
const TODAY = new Date().toISOString().slice(0, 10);

const yamlUnder = (d) =>
  readdirSync(join(repo, d), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? yamlUnder(join(d, e.name)) : e.name.endsWith(".yaml") ? [join(d, e.name)] : [],
  );

// a quote copied from product JSON escapes slashes ("Left side \/ Without Wrist"); the variant title has none
const quoteTitles = (q = "") => [...q.matchAll(/"(?:public_)?title"\s*:\s*"([^"]*)"/g)].map((m) => m[1].replace(/\\\//g, "/").toLowerCase());

/** the listing's variant, and how it was picked */
export const pickVariant = (variants, { url, quote, amount, includes }) => {
  const id = variantParam(url);
  if (id) {
    const v = variants.find((x) => x.id === id);
    return v ? { v, how: "variant id" } : { why: `variant ${id} is gone` };
  }
  const titles = quoteTitles(quote);
  for (const t of titles.reverse()) {
    const v = variants.filter((x) => x.title.toLowerCase() === t);
    if (v.length === 1) return { v: v[0], how: "variant title" };
  }
  // the record's includes names the variant: "With Driver", "Variant 'Motor (w/o …)'"
  const inc = (includes ?? "").toLowerCase();
  const named = variants.filter((x) => x.title !== "Default Title" && (inc === x.title.toLowerCase() || inc.includes(`'${x.title.toLowerCase()}'`)));
  if (named.length === 1) return { v: named[0], how: "variant named in includes" };
  if (variants.length === 1) return { v: variants[0], how: "only variant" };
  const exact = variants.filter((x) => Math.abs(x.price - amount) < 0.005);
  if (exact.length === 1) return { v: exact[0], how: "same price" };
  const near = variants.filter((x) => Math.abs(x.price - amount) / amount <= 0.25);
  if (near.length === 1) return { v: near[0], how: "nearest price", flag: true };
  return { why: `${variants.length} variants, none clearly this listing` };
};

export const nextStock = (was, available) => {
  if (available) return was === "preorder" || was === "backorder" ? was : "in_stock";
  return was === "discontinued" ? was : "out_of_stock";
};

/** ways a price is written on a page: 875.95, 875,95, 1,234.56, 1.234,56, and whole amounts bare */
const priceForms = (n) => {
  const fixed = n.toFixed(2);
  const [int, dec] = fixed.split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const dotted = int.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const forms = [fixed, `${int},${dec}`, `${grouped}.${dec}`, `${dotted},${dec}`];
  if (dec === "00") forms.push(grouped, int);
  return [...new Set(forms)];
};

/** a quote for the new price that the cited page itself contains, or null: written exactly as the
 *  page writes it if any form is, else the first that the claim check's looser match finds */
const newQuote = (page, oldQuote, oldAmount, newAmount, variantTitle) => {
  const candidates = [];
  for (const o of priceForms(oldAmount)) if (oldQuote?.includes(o)) for (const n of priceForms(newAmount)) candidates.push(oldQuote.split(o).join(n));
  for (const n of priceForms(newAmount)) candidates.push(`"title":"${variantTitle}","price":"${n}"`, n);
  const ok = candidates.filter((q) => norm(q).length >= 6);
  const flat = (t) => t.replace(/\s+/g, " ");
  return ok.find((q) => page.raw.includes(flat(q))) ?? ok.find((q) => found(q, page.norm)) ?? null;
};

const pageOf = async (url) => {
  const r = await get(url, { maxAge: 15 * 60 }); // the page-data reader's fresh copy, if it just read it
  if (!r.ok) return null;
  const text = htmlText(r.body);
  return { raw: text.replace(/\s+/g, " "), norm: norm(text) };
};

const NOT_READY = /pre-?order|back-?order|restock|coming soon|sold out|out of stock|売り切れ|在庫切れ|予約|入荷待ち/i;

const results = {
  held: [],
  changed: [],
  confirmed: 0,
  unchanged: [],
  skipped: [],
  unread: [],
  manual: 0,
};
const files = ["data/robots", "data/actuators", "data/hands"].flatMap(yamlUnder).sort();

for (const file of files) {
  const text = readFileSync(join(repo, file), "utf8");
  const doc = parseDocument(text);
  const rec = doc.toJS();
  const prices = rec.prices ?? [];
  const touchedSources = new Set();
  let dirty = false;

  // read every listing first: listings on one page that land on the same variant are quantity
  // tiers or bundles of one product, so their prices are left alone (their stock still updates)
  const reads = [];
  for (const [i, p] of prices.entries()) {
    const src = rec.sources?.[p.source];
    if (!src) continue;
    if (ONLY && !file.includes(ONLY) && !src.url.includes(ONLY)) continue;
    const where = {
      file,
      store: new URL(src.url).host,
      url: src.url,
      was: `${p.amount} ${p.currency}`,
    };
    let shopify = isShopifyUrl(src.url);
    let prod = shopify ? await readProduct(src.url, { maxAge: 0 }) : await readOffers(src.url);
    // a /products/ url that isn't a Shopify store (myactuator.us, robstride.com): read its page data
    if (shopify && prod.status === 404) {
      shopify = false;
      prod = await readOffers(src.url);
    }
    if (!shopify && prod.error && !prod.status && !/refused|robots/.test(prod.error)) {
      results.manual++; // no shop data, or none we trust: a news story, a maker's page, a price range
      if (prod.error !== "no shop data on the page") results.unread.push({ ...where, why: prod.error });
      continue;
    }
    if (prod.error) {
      results.skipped.push({
        ...where,
        why: prod.status === 404 ? (shopify ? "no product data (HTTP 404): not a Shopify product, or it moved" : "page gone (HTTP 404)") : prod.error,
      });
      continue;
    }
    if (prod.currency !== p.currency) {
      results.skipped.push({
        ...where,
        why: `store shows ${prod.currency}, listing is ${p.currency}`,
      });
      continue;
    }
    const pick = pickVariant(prod.variants, {
      url: src.url,
      quote: p.quote,
      amount: p.amount,
      includes: p.includes,
    });
    if (!pick.v) {
      results.skipped.push({ ...where, why: pick.why });
      continue;
    }
    reads.push({ i, p, src, where, shopify, ...pick });
  }
  const shared = new Map();
  for (const r of reads) shared.set(`${r.src.url}|${r.v.id}|${r.v.title}`, (shared.get(`${r.src.url}|${r.v.id}|${r.v.title}`) ?? 0) + 1);

  for (const { i, p, src, where, shopify, v, how, flag } of reads) {
    const tiers = shared.get(`${src.url}|${v.id}|${v.title}`) > 1;
    const page = await pageOf(src.url);
    let stock = shopify ? nextStock(p.availability, v.available) : p.availability === "discontinued" ? p.availability : (v.stock ?? p.availability);
    // page data is one offer for the whole product, but a hand check may have read one option's
    // stock (CubeMars AK60-6: "Driver Board: NO" is out of stock while the page's offer is InStock)
    const handChecked = ["out_of_stock", "backorder", "preorder", "discontinued"].includes(p.availability);
    if (!shopify && stock === "in_stock" && p.availability !== "in_stock" && (handChecked || (p.includes && how === "only variant"))) {
      results.held.push({
        ...where,
        why: handChecked
          ? `page data says in stock for the product, but the record says ${p.availability} (read by hand, maybe for one option): check in a browser`
          : `page data says in stock for the product, but the listing is one option ("${p.includes}") and the data has one offer: stock left as ${p.availability ?? "not stated"}`,
      });
      stock = p.availability;
    }
    if (stock === "in_stock" && p.availability !== "in_stock" && (!page || NOT_READY.test(page.raw))) {
      results.held.push({
        ...where,
        why: `store data says available, but ${page ? "the page mentions pre-order, restock or sold out" : "the page didn't load"}: stock left as ${p.availability ?? "not stated"}`,
      });
      stock = p.availability;
    }
    const priceMoved = !tiers && Math.abs(v.price - p.amount) >= 0.005;
    const stockMoved = stock !== p.availability;

    let q = null;
    if (priceMoved && !shopify && page && p.quote && found(p.quote, page.norm)) {
      results.skipped.push({
        ...where,
        why: `page data says ${v.price} ${p.currency}, but the old quote is still on the page: another basis (tax?), left alone`,
      });
      continue;
    }
    if (priceMoved) {
      q = page && newQuote(page, p.quote, p.amount, v.price, v.title);
      if (!q) {
        results.skipped.push({ ...where, why: `store data says ${v.price} ${p.currency} (${v.title}), but no quote for it was found on the cited page` });
        continue;
      }
      doc.setIn(["prices", i, "amount"], Math.round(v.price * 100) / 100);
      doc.setIn(["prices", i, "quote"], q);
    }
    if (stockMoved) doc.setIn(["prices", i, "availability"], stock);
    if (q || (page && p.quote && found(p.quote, page.norm))) touchedSources.add(p.source);
    results.confirmed++;
    if (priceMoved || stockMoved) {
      dirty = true;
      results.changed.push({
        ...where,
        now: priceMoved ? `${Math.round(v.price * 100) / 100} ${p.currency}` : where.was,
        stock: stockMoved ? `${p.availability ?? "not stated"} → ${stock}` : undefined,
        variant: v.title,
        how: [
          !shopify && "page data",
          tiers ? `${how}; price kept (one of several listings on this variant: tiers?)` : how,
          priceMoved && /\d/.test(p.note ?? "") && "the note mentions a price: check it",
          priceMoved && !shopify && "no country check for page data: confirm the price in a browser",
        ]
          .filter(Boolean)
          .join("; "),
        flag,
      });
    } else results.unchanged.push(where);
  }

  for (const key of touchedSources)
    if (String(rec.sources[key].retrieved) !== TODAY) {
      doc.setIn(["sources", key, "retrieved"], TODAY);
      dirty = true;
    }
  if (dirty && !DRY) writeFileSync(join(repo, file), doc.toString({ lineWidth: 0 }));
}

// ---------- report ----------
const lines = [];
const short = (f) => f.replace(/^data\//, "").replace(/\.yaml$/, "");
lines.push(`# Price re-check, ${TODAY}`, "");
lines.push(
  `${results.confirmed} listings read from their store (${results.changed.length} changed, ${results.unchanged.length} unchanged), ${results.skipped.length} skipped, ${results.manual} with no store data to read (checked by hand).`,
  "",
);
if (results.changed.length) {
  lines.push("## Changed", "", "| Record | Store | Was | Now | Stock | Matched by |", "|---|---|---|---|---|---|");
  for (const c of results.changed)
    lines.push(
      `| ${short(c.file)} | [${c.store}](${c.url}) | ${c.was} | ${c.now} | ${c.stock ?? ""} | ${c.how}${c.flag ? " ⚠ check the variant: " + c.variant : ""} |`,
    );
  lines.push("");
}
if (results.held.length) {
  lines.push("## Stock left alone", "", "| Record | Store | Why |", "|---|---|---|");
  for (const h of results.held) lines.push(`| ${short(h.file)} | [${h.store}](${h.url}) | ${h.why} |`);
  lines.push("");
}
if (results.skipped.length) {
  lines.push("## Skipped", "", "| Record | Store | Why |", "|---|---|---|");
  for (const s of results.skipped) lines.push(`| ${short(s.file)} | [${s.store}](${s.url}) | ${s.why} |`);
  lines.push("");
}
if (results.unread.length) {
  lines.push("## Store data not used", "", "| Record | Store | Why |", "|---|---|---|");
  for (const s of results.unread) lines.push(`| ${short(s.file)} | [${s.store}](${s.url}) | ${s.why} |`);
  lines.push("");
}
const blocked = blockedHosts();
if (blocked.length) {
  lines.push("## Stores that refused", "", "Not retried. Check these by hand in a browser.", "");
  for (const b of blocked) lines.push(`- ${b.host} (HTTP ${b.status})`);
  lines.push("");
}
const report = lines.join("\n");
console.log(report);
if (REPORT) writeFileSync(REPORT, report);
if (DRY) console.error("(dry run: nothing written)");
