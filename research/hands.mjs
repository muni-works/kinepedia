// Turns research/raw-hands/*.json into hand records, data/hands/<vendor>/<model>.yaml, and adds
// each robot's hand options (raw `robot_hands`) to its robot record.
//
// Every quote is checked against its page (PDFs included) before it is kept:
//   - availability: a hand whose availability quote can't be confirmed is skipped whole;
//   - specs, attributes, prices, drive, interfaces, actuators, sensors: an unconfirmed quote drops
//     just that value; a count or a spec value must be printed in its quote;
//   - documents: kept when the link answers;
//   - robot hand options: an unconfirmed quote drops the option, an unconfirmed price drops the price.
// Existing hand records are never overwritten (people edit them by hand); delete one to re-import
// it. A robot record that already lists hands is left alone; otherwise its options are appended at
// the end of its file, so the rest of the file is untouched.
// Rejects go to research/hands-rejected.json.
//
// Run: node research/hands.mjs [--dry-run]
//      node research/hands.mjs --check research/raw-hands/x.json   check one file's quotes, write nothing
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, appendFileSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { createRequire } from "node:module";
import { pageText, found } from "./verify.mjs";
import { get } from "../scripts/fetch/fetcher.mjs";

const repo = join(dirname(new URL(import.meta.url).pathname), "..");
const require = createRequire(join(repo, "package.json"));
const { stringify, parse } = require("yaml");
const checkFile = process.argv.includes("--check") ? resolve(process.argv[process.argv.indexOf("--check") + 1]) : null;
const dry = process.argv.includes("--dry-run") || !!checkFile;
const today = new Date().toISOString().slice(0, 10);

const schema = JSON.parse(readFileSync(join(repo, "schema/hand.schema.json"), "utf8"));
const SPEC_KEYS = new Set(Object.keys(schema.properties.specs.properties));
const ATTR_KEYS = new Set(Object.keys(schema.properties.attributes.properties));
const CONDITION_KEYS = new Set(Object.keys(schema.definitions.claim.properties.conditions.properties));
const KINDS = new Set(schema.properties.kind.enum);
const DRIVES = new Set(schema.properties.drive.properties.type.enum);
const BUSES = new Set(schema.properties.interfaces.items.enum);
const STATUSES = new Set(schema.properties.availability.properties.status.enum);
const DOC_KINDS = new Set(schema.properties.documents.items.properties.kind.enum);
const DOC_FORMATS = new Set(schema.properties.documents.items.properties.format.enum);
const SENSOR_KINDS = new Set(schema.properties.sensors.items.properties.kind.enum);

const slugify = (s) =>
  s
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\+/g, "-plus")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
// a hand maker that already has actuators, robots or a vendor record keeps that slug
const knownVendors = new Map();
for (const kind of ["actuators", "robots"])
  for (const v of readdirSync(join(repo, "data", kind))) {
    const f = readdirSync(join(repo, "data", kind, v)).find((x) => x.endsWith(".yaml"));
    if (f) knownVendors.set(parse(readFileSync(join(repo, "data", kind, v, f), "utf8")).vendor.toLowerCase(), v);
  }
const vendorSlug = (name) => knownVendors.get(name.toLowerCase()) ?? slugify(name.replace(/\b(robotics|robot|technology|technologies|inc|ltd|co|gmbh)\b\.?/gi, "").trim() || name);
const partIds = new Set();
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith(".yaml") ? [join(d, e.name)] : []));
for (const f of walk(join(repo, "data/parts"))) partIds.add(parse(readFileSync(f, "utf8")).id);
const actuatorIds = new Set(walk(join(repo, "data/actuators")).map((f) => f.slice(join(repo, "data/actuators").length + 1, -5)));

const check = async (url, quote) => {
  if (!url || !quote) return "no url or quote";
  try {
    return found(quote, await pageText(url)) ? null : "quote not found on page";
  } catch (err) {
    return `page unreachable: ${err.message}`;
  }
};
// a number is the source's: the quote has to print it (12 matches "12", "12N", "1,2"? no: digits only)
const prints = (n, quote) => {
  const forms = new Set([String(n), n.toFixed?.(1), String(n).replace(".", ",")]);
  return [...forms].some((f) => f && new RegExp(`(^|[^0-9])${f.replace(".", "\\.")}([^0-9]|$)`).test(quote.replace(/(\d),(\d{3})\b/g, "$1$2")));
};

const dir = join(repo, "research/raw-hands");
const files = checkFile ? [checkFile] : readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => join(dir, f));
const raws = files.map((f) => JSON.parse(readFileSync(f, "utf8")));
const raw = raws.flatMap((r) => r.hands ?? []);
const robotHands = raws.flatMap((r) => r.robot_hands ?? []);
const rejected = [];
const log = (ok, id, what, why = "") => checkFile && console.log(`${ok ? "ok  " : "FAIL"} ${id} ${what}${why ? `: ${why}` : ""}`);
let written = 0;
let kept = 0;
const ids = new Set();

for (const r of raw) {
  const vslug = r.vendor_slug ?? vendorSlug(r.vendor);
  const id = `${vslug}/${slugify(`${r.model}${r.variant ? ` ${r.variant}` : ""}`)}`;
  ids.add(id);
  const path = join(repo, "data/hands", `${id}.yaml`);
  if (existsSync(path) && !checkFile) {
    kept++;
    continue;
  }
  const reject = (what, why, extra = {}) => (rejected.push({ id, what, why, ...extra }), log(false, id, what, why));
  const pass = (what) => log(true, id, what);
  if (!KINDS.has(r.kind)) {
    reject("kind", `unknown kind ${r.kind}`);
    continue;
  }
  const sources = {};
  const keyFor = (url, type = "vendor") => {
    const hit = Object.entries(sources).find(([, s]) => s.url === url)?.[0];
    if (hit) return hit;
    const base = new URL(url).hostname.replace(/^www\./, "").replace(/[^a-z0-9]+/g, "_");
    let k = base;
    for (let i = 2; sources[k]; i++) k = `${base}_${i}`;
    sources[k] = { url, type, retrieved: today };
    return k;
  };

  const av = r.availability;
  const avWhy = !STATUSES.has(av?.status) ? `unknown status ${av?.status}` : await check(av.url, av.quote);
  if (avWhy) {
    reject("availability", avWhy, { url: av?.url, quote: av?.quote });
    continue;
  }
  pass("availability");
  const doc = { schema_version: 0, id, vendor: r.vendor, model: r.model, variant: r.variant ?? null, kind: r.kind, availability: { status: av.status, source: keyFor(av.url, av.source_type), quote: av.quote } };

  if (r.drive) {
    const why = !DRIVES.has(r.drive.type) ? `unknown drive ${r.drive.type}` : await check(r.drive.url, r.drive.quote);
    if (why) reject("drive", why, r.drive);
    else (doc.drive = { type: r.drive.type, source: keyFor(r.drive.url, r.drive.source_type), quote: r.drive.quote, ...(r.drive.note && { note: r.drive.note }) }), pass("drive");
  }
  // interfaces are stored bare, as on actuators, but only from a quote that names them
  if (r.interfaces?.list?.length) {
    const bad = r.interfaces.list.filter((i) => !BUSES.has(i));
    const why = bad.length ? `unknown interface ${bad.join(", ")}` : await check(r.interfaces.url, r.interfaces.quote);
    if (why) reject("interfaces", why, r.interfaces);
    else (doc.interfaces = r.interfaces.list), pass("interfaces");
  }
  doc.sources = sources;

  const specs = {};
  for (const c of r.claims ?? []) {
    if (typeof c.conditions === "string") c.conditions = { note: c.conditions };
    if (c.conditions && typeof c.conditions === "object") {
      const extra = Object.entries(c.conditions).filter(([k]) => !CONDITION_KEYS.has(k));
      if (extra.length) {
        for (const [k] of extra) delete c.conditions[k];
        c.conditions.note = [c.conditions.note, ...extra.map(([k, v]) => `${k}: ${v}`)].filter(Boolean).join("; ");
      }
    }
    const what = `specs.${c.key}`;
    if (!SPEC_KEYS.has(c.key) || typeof c.value !== "number") {
      reject(what, "unknown key or value", c);
      continue;
    }
    // a converted value (kg → g) can't be printed as is; the stated unit says why
    if (!c.converted && !prints(c.value, c.quote ?? "")) {
      reject(what, `value ${c.value} is not in the quote (set converted: true if the unit was converted)`, c);
      continue;
    }
    const why = await check(c.url, c.quote);
    if (why) {
      reject(what, why, c);
      continue;
    }
    pass(what);
    (specs[c.key] ??= []).push({
      value: c.value,
      kind: "claimed",
      source: keyFor(c.url, c.source_type),
      ...(c.vendor_term && { vendor_term: c.vendor_term }),
      ...(c.stated_unit && { stated_unit: c.stated_unit }),
      quote: c.quote,
      ...(c.conditions && Object.keys(c.conditions).length && { conditions: c.conditions }),
      ...(c.note && { note: c.note }),
    });
  }
  if (Object.keys(specs).length) doc.specs = specs;

  const attributes = {};
  for (const c of r.attributes ?? []) {
    const what = `attributes.${c.key}`;
    if (!ATTR_KEYS.has(c.key) || typeof c.value !== "string") {
      reject(what, "unknown key or value", c);
      continue;
    }
    const why = await check(c.url, c.quote);
    if (why) {
      reject(what, why, c);
      continue;
    }
    pass(what);
    (attributes[c.key] ??= []).push({ value: c.value, kind: "claimed", source: keyFor(c.url, c.source_type), quote: c.quote, ...(c.note && { note: c.note }) });
  }
  if (Object.keys(attributes).length) doc.attributes = attributes;

  // a price on the vendor's own site is the vendor's; anywhere else it is a reseller's
  const host = (u) => new URL(u).hostname.replace(/^www\./, "").split(".").slice(-2).join(".");
  const vendorHosts = new Set([r.product_url, av.url].filter(Boolean).map(host));
  const prices = [];
  for (const p of r.prices ?? []) {
    if (!(p.amount > 0) || !/^[A-Z]{3}$/.test(p.currency ?? "")) {
      reject("price", "bad amount or currency", p);
      continue;
    }
    const why = p.quote ? await check(p.url, p.quote) : "no quote";
    if (why) {
      reject("price", why, p);
      continue;
    }
    pass(`price ${p.amount} ${p.currency}`);
    prices.push({
      amount: p.amount,
      currency: p.currency,
      source: keyFor(p.url, p.source_type ?? (vendorHosts.has(host(p.url)) ? "vendor" : "reseller")),
      quote: p.quote,
      ...(p.quantity && { quantity: p.quantity }),
      ...(p.seller && { seller: p.seller }),
      ...(p.availability && { availability: p.availability }),
      ...(p.includes && { includes: p.includes }),
      ...(p.note && { note: p.note }),
    });
  }
  if (prices.length) doc.prices = prices;

  const acts = [];
  for (const x of r.actuators ?? []) {
    const what = `actuator ${x.label}`;
    if (x.actuator && !actuatorIds.has(x.actuator)) {
      reject(what, `unknown actuator id ${x.actuator}`, x);
      continue;
    }
    if (x.count !== undefined && !prints(x.count, x.quote ?? "")) {
      reject(what, `count ${x.count} is not in the quote`, x);
      continue;
    }
    const why = await check(x.url, x.quote);
    if (why) {
      reject(what, why, x);
      continue;
    }
    pass(what);
    acts.push({ ...(x.actuator && { actuator: x.actuator }), label: x.label, ...(x.where && { where: x.where }), ...(x.count && { count: x.count }), source: keyFor(x.url, x.source_type), quote: x.quote });
  }
  if (acts.length) doc.actuators = acts;

  const sens = [];
  for (const x of r.sensors ?? []) {
    const what = `sensor ${x.label}`;
    if (x.part && !partIds.has(x.part)) {
      reject(what, `unknown part ${x.part}`, x);
      continue;
    }
    if (x.kind && !SENSOR_KINDS.has(x.kind)) {
      reject(what, `unknown sensor kind ${x.kind}`, x);
      continue;
    }
    const why = await check(x.url, x.quote);
    if (why) {
      reject(what, why, x);
      continue;
    }
    pass(what);
    sens.push({ ...(x.part && { part: x.part }), label: x.label, ...(x.kind && { kind: x.kind }), ...(x.maker && { maker: x.maker }), ...(x.where && { where: x.where }), source: keyFor(x.url, x.source_type), quote: x.quote });
  }
  if (sens.length) doc.sensors = sens;

  const docs = [];
  for (const d of r.documents ?? []) {
    const what = `document ${d.title}`;
    if (!DOC_KINDS.has(d.kind) || !DOC_FORMATS.has(d.format) || !["vendor", "third_party"].includes(d.publisher)) {
      reject(what, "bad kind, format or publisher", d);
      continue;
    }
    // a repository or model link is checked as the README or file it opens; a sign-in page is kept as is
    const res = d.login_required ? { ok: true } : await get(d.url).catch((e) => ({ ok: false, status: e.message }));
    if (!res.ok) {
      reject(what, `link ${res.status || res.skipped}`, d);
      continue;
    }
    pass(what);
    docs.push({ kind: d.kind, title: d.title, url: d.url, format: d.format, publisher: d.publisher, ...(d.page && { page: d.page }), ...(d.login_required && { login_required: true }), retrieved: today, ...(d.note && { note: d.note }) });
  }
  if (docs.length) doc.documents = docs;
  if (r.aliases?.length) doc.aliases = r.aliases;
  if (r.note) doc.notes = r.note;

  written++;
  if (!dry) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, stringify(doc, { lineWidth: 0 }));
  }
}

// ---------- robots' hand options ----------
const byRobot = new Map();
for (const o of robotHands) byRobot.set(o.robot, [...(byRobot.get(o.robot) ?? []), o]);
let robotsTouched = 0;
const handExists = (id) => ids.has(id) || existsSync(join(repo, "data/hands", `${id}.yaml`));
for (const [robot, opts] of byRobot) {
  const path = join(repo, "data/robots", `${robot}.yaml`);
  const reject = (what, why, extra = {}) => (rejected.push({ id: `robot:${robot}`, what, why, ...extra }), log(false, `robot:${robot}`, what, why));
  if (!existsSync(path)) {
    reject("robot", "no robot record");
    continue;
  }
  if (parse(readFileSync(path, "utf8")).hands && !checkFile) continue;
  const out = [];
  for (const o of opts) {
    const what = `hand ${o.label}`;
    if (!["standard", "option"].includes(o.fit) || (o.hand && !handExists(o.hand))) {
      reject(what, o.hand && !handExists(o.hand) ? `unknown hand ${o.hand}` : `bad fit ${o.fit}`, o);
      continue;
    }
    const why = await check(o.url, o.quote);
    if (why) {
      reject(what, why, o);
      continue;
    }
    log(true, `robot:${robot}`, what);
    const entry = { ...(o.hand && { hand: o.hand }), label: o.label, fit: o.fit, url: o.url, quote: o.quote, retrieved: today };
    if (o.price) {
      const p = o.price;
      const pwhy = !(p.amount > 0) || !/^[A-Z]{3}$/.test(p.currency ?? "") ? "bad amount or currency" : await check(p.url, p.quote);
      if (pwhy) reject(`${what} price`, pwhy, p);
      else (entry.price = { amount: p.amount, currency: p.currency, ...(p.basis && { basis: p.basis }), url: p.url, quote: p.quote, ...(p.note && { note: p.note }) }), log(true, `robot:${robot}`, `${what} price`);
    }
    if (o.note) entry.note = o.note;
    out.push(entry);
  }
  if (!out.length) continue;
  robotsTouched++;
  if (!dry) appendFileSync(path, stringify({ hands: out }, { lineWidth: 0 }));
}

if (!dry) writeFileSync(join(repo, "research/hands-rejected.json"), JSON.stringify(rejected, null, 2) + "\n");
console.log(`${written} hand records ${dry ? "would be " : ""}written, ${kept} already present, ${robotsTouched} robot records given hands, ${rejected.length} values rejected${dry ? " (dry run)" : ""}`);
