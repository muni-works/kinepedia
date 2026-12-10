// Turns research/raw-teleop/*.json into teleop records, data/teleop/<vendor>/<model>.yaml: data
// gloves, haptic gloves, leader arms, headsets and handheld grippers used to drive robots and to
// record their training data (schema/teleop.schema.json).
//
// Every quote is checked against its page (research/verify.mjs, the same matching as
// scripts/check-claims.mjs) before it is kept:
//   - availability: an item whose availability quote can't be confirmed is skipped whole, since
//     nothing else on it can be trusted to be about a real product;
//   - everything else (specs, tracking, haptics, sensors, software, drives, prices, open source):
//     an unconfirmed quote drops just that value.
// Existing records are never overwritten (people edit them by hand); delete one to re-import it.
// Rejects go to research/teleop-rejected.json.
//
// Raw item: { vendor, model, variant?, type, product_url?, availability: {status, url, quote},
//   claims: [{key, value, url, quote, stated_unit?, vendor_term?, conditions?, note?, source_type?}],
//   tracking: [{method, label, url, quote}], haptics: [{kind, label, url, quote}],
//   sensors: [{label, where?, measures?, count?, url, quote}], software: [{kind, label, url, quote}],
//   connectivity: [{label, url, quote}], drives: [{label, hand?, robot?, url, quote}],
//   open_source: {what?, url, quote}, prices: [{amount, currency, url, quote, seller?, availability?, note?}],
//   documents: [{kind, title, url, format, publisher, page?}], note? }
//
// Run: node research/teleop.mjs [--dry-run]
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { createRequire } from "node:module";
import { pageText, found } from "./verify.mjs";

const repo = join(dirname(new URL(import.meta.url).pathname), "..");
const require = createRequire(join(repo, "package.json"));
const { stringify, parse } = require("yaml");
const dry = process.argv.includes("--dry-run");
const today = new Date().toISOString().slice(0, 10);

const schema = JSON.parse(readFileSync(join(repo, "schema/teleop.schema.json"), "utf8"));
const SPEC_KEYS = new Set(Object.keys(schema.properties.specs.properties));
const CONDITION_KEYS = new Set(Object.keys(schema.definitions.claim.properties.conditions.properties));
const ENUM = (list) => new Set(schema.properties[list].items.properties[list === "tracking" ? "method" : "kind"].enum);
const METHODS = ENUM("tracking");
const HAPTICS = ENUM("haptics");
const SOFTWARE = ENUM("software");
// a listing's stock, in the schema's words ("on_sale" in research means in stock)
const STOCK = { in_stock: "in_stock", on_sale: "in_stock", out_of_stock: "out_of_stock", backorder: "backorder", preorder: "preorder", discontinued: "discontinued", unknown: "unknown" };

const slugify = (s) =>
  s
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\+/g, "-plus")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
// a vendor already on file (actuators, robots, teleop) keeps the slug it has there
const known = new Map();
for (const kind of ["actuators", "robots", "teleop"]) {
  const base = join(repo, "data", kind);
  if (!existsSync(base)) continue;
  for (const v of readdirSync(base)) {
    const f = readdirSync(join(base, v)).find((x) => x.endsWith(".yaml"));
    if (f) known.set(parse(readFileSync(join(base, v, f), "utf8")).vendor.toLowerCase(), v);
  }
}
const vendorSlug = (name) => {
  if (known.has(name.toLowerCase())) return known.get(name.toLowerCase());
  if (/university|^the /i.test(name)) return slugify(name);
  return slugify(name.replace(/\b(robotics|robot|technology|technologies|inc|ltd|co|gmbh|b\.?v)\b\.?/gi, "").trim() || name);
};

const check = async (url, quote) => {
  if (!url || !quote) return "no url or quote";
  try {
    return found(quote, await pageText(url)) ? null : "quote not found on page";
  } catch (err) {
    return `page unreachable: ${err.message}`;
  }
};

const dir = join(repo, "research/raw-teleop");
const raw = readdirSync(dir)
  .filter((f) => f.endsWith(".json"))
  .sort()
  .flatMap((f) => JSON.parse(readFileSync(join(dir, f), "utf8")).items ?? []);
const rejected = [];
let written = 0;
let kept = 0;

for (const r of raw) {
  const id = `${vendorSlug(r.vendor)}/${slugify(`${r.model}${r.variant ? ` ${r.variant}` : ""}`)}`;
  const path = join(repo, "data/teleop", `${id}.yaml`);
  if (existsSync(path)) {
    kept++;
    continue;
  }
  const reject = (what, why, extra = {}) => rejected.push({ id, what, why, ...extra });
  const sources = {};
  const keyFor = (url, type = "vendor") => {
    const had = Object.entries(sources).find(([, s]) => s.url === url)?.[0];
    if (had) return had;
    const base = new URL(url).hostname.replace(/^www\./, "").replace(/[^a-z0-9]+/g, "_");
    let k = base;
    for (let i = 2; sources[k]; i++) k = `${base}_${i}`;
    sources[k] = { url, type, retrieved: today };
    return k;
  };
  // a page on the maker's own site is the vendor's word; anywhere else it is independent
  const site = (u) => new URL(u).hostname.replace(/^www\./, "").split(".").slice(-2).join(".");
  const own = new Set([r.product_url, r.availability?.url].filter(Boolean).map(site));
  const typeOf = (u, given) => given ?? (own.has(site(u)) ? "vendor" : "independent");

  const av = r.availability;
  const avWhy = await check(av?.url, av?.quote);
  if (avWhy) {
    reject("availability", avWhy, { url: av?.url, quote: av?.quote });
    continue;
  }
  const doc = {
    schema_version: 0,
    id,
    vendor: r.vendor,
    model: r.model,
    variant: r.variant ?? null,
    type: r.type,
    availability: { status: av.status, source: keyFor(av.url, typeOf(av.url)), quote: av.quote },
  };
  if (r.open_source) {
    const why = await check(r.open_source.url, r.open_source.quote);
    if (why) reject("open_source", why, r.open_source);
    else doc.open_source = { ...(r.open_source.what && { what: r.open_source.what }), source: keyFor(r.open_source.url, typeOf(r.open_source.url)), quote: r.open_source.quote };
  }
  doc.sources = sources;
  doc.specs = {};

  for (const c of r.claims ?? []) {
    if (typeof c.conditions === "string") c.conditions = { note: c.conditions };
    if (c.conditions && typeof c.conditions === "object") {
      const extra = Object.entries(c.conditions).filter(([k]) => !CONDITION_KEYS.has(k));
      for (const [k] of extra) delete c.conditions[k];
      if (extra.length) c.conditions.note = [c.conditions.note, ...extra.map(([k, v]) => `${k}: ${v}`)].filter(Boolean).join("; ");
    }
    if (!SPEC_KEYS.has(c.key) || typeof c.value !== "number") {
      reject(c.key, "unknown key or value", c);
      continue;
    }
    const why = await check(c.url, c.quote);
    if (why) {
      reject(c.key, why, c);
      continue;
    }
    (doc.specs[c.key] ??= []).push({
      value: c.value,
      kind: "claimed",
      source: keyFor(c.url, typeOf(c.url, c.source_type)),
      ...(c.vendor_term && { vendor_term: c.vendor_term }),
      ...(c.stated_unit && { stated_unit: c.stated_unit }),
      quote: c.quote,
      ...(c.conditions && Object.keys(c.conditions).length && { conditions: c.conditions }),
      ...(c.note && { note: c.note }),
    });
  }
  if (!Object.keys(doc.specs).length) delete doc.specs;

  // the quoted lists: each entry kept only if its quote is on its page
  const lists = [
    ["tracking", (x) => METHODS.has(x.method), (x) => ({ method: x.method })],
    ["haptics", (x) => HAPTICS.has(x.kind), (x) => ({ kind: x.kind })],
    ["sensors", () => true, (x) => ({ ...(x.where && { where: x.where }), ...(x.measures && { measures: x.measures }) })],
    ["software", (x) => SOFTWARE.has(x.kind), (x) => ({ kind: x.kind })],
    ["connectivity", () => true, () => ({})],
    ["drives", () => true, (x) => ({ ...(x.hand && { hand: x.hand }), ...(x.robot && { robot: x.robot }) })],
  ];
  for (const [list, ok, fields] of lists) {
    const out = [];
    for (const x of r[list] ?? []) {
      if (!x.label || !ok(x)) {
        reject(list, "no label or unknown kind", x);
        continue;
      }
      const why = await check(x.url, x.quote);
      if (why) {
        reject(list, why, x);
        continue;
      }
      // a count is the source's number: kept only when the quote prints it
      const count = x.count && new RegExp(`(^|[^0-9.])${x.count}([^0-9.]|$)`).test(x.quote) ? { count: x.count } : {};
      out.push({ ...fields(x), label: x.label, ...count, source: keyFor(x.url, typeOf(x.url, x.source_type)), quote: x.quote, ...(x.note && { note: x.note }) });
    }
    if (out.length) doc[list] = out;
  }

  const prices = [];
  for (const p of r.prices ?? []) {
    if (!(p.amount > 0) || !/^[A-Z]{3}$/.test(p.currency ?? "")) {
      reject("price", "bad amount or currency", p);
      continue;
    }
    const why = await check(p.url, p.quote);
    if (why) {
      reject("price", why, p);
      continue;
    }
    prices.push({
      amount: p.amount,
      currency: p.currency,
      source: keyFor(p.url, own.has(site(p.url)) ? "vendor" : "reseller"),
      quote: p.quote,
      ...(p.seller && { seller: p.seller }),
      ...(STOCK[p.availability] && { availability: STOCK[p.availability] }),
      ...(p.includes && { includes: p.includes }),
      ...(p.note && { note: p.note }),
    });
  }
  if (prices.length) doc.prices = prices;

  // documents are links, not claims: kept when the link answers. Research often names the
  // publisher ("Tony Zhao (GitHub)"); it is the vendor's when it is on the maker's own site, names
  // the maker, or is the repository the item's availability or open-source quote comes from
  const ownDocs = new Set([av.url, r.open_source?.url].filter(Boolean).map((u) => u.replace(/^(https:\/\/github\.com\/[^/]+\/[^/#?]+).*$/, "$1")));
  const publisherOf = (d) =>
    d.publisher === "vendor" || d.publisher === "third_party"
      ? d.publisher
      : own.has(site(d.url)) || ownDocs.has(d.url.replace(/^(https:\/\/github\.com\/[^/]+\/[^/#?]+).*$/, "$1")) || String(d.publisher ?? "").toLowerCase().includes(r.vendor.toLowerCase().split(/\s+/)[0])
        ? "vendor"
        : "third_party";
  const docs = [];
  for (const d of r.documents ?? []) {
    try {
      await pageText(d.url);
      docs.push({ kind: d.kind, title: d.title, url: d.url, format: d.format, publisher: publisherOf(d), ...(d.page && { page: d.page }), retrieved: today });
    } catch (err) {
      reject("document", `unreachable: ${err.message}`, d);
    }
  }
  if (docs.length) doc.documents = docs;
  if (r.note) doc.notes = r.note;

  written++;
  console.log(`${dry ? "would write" : "wrote"} ${id}`);
  if (!dry) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, stringify(doc, { lineWidth: 0 }));
  }
}

if (!dry) writeFileSync(join(repo, "research/teleop-rejected.json"), JSON.stringify(rejected, null, 2) + "\n");
console.log(`${written} teleop records written, ${kept} already present, ${rejected.length} values rejected${dry ? " (dry run)" : ""}`);
for (const x of rejected) console.log(`  ✗ ${x.id} ${x.what}: ${x.why}${x.quote ? ` — ${String(x.quote).slice(0, 70)}` : ""}`);
