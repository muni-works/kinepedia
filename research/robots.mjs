// Turns research/raw-robots/*.json into robot records, data/robots/<vendor>/<model>.yaml.
//
// Every quote is checked against its page (PDFs included) before it is kept:
//   - availability: a robot whose "on sale" or "preorder" quote can't be confirmed is skipped,
//     since being orderable is why it is listed;
//   - specs, prices and actuators: an unconfirmed quote drops just that value.
// Existing records are never overwritten (people edit them by hand); delete one to re-import it.
// Rejects go to research/robots-rejected.json.
//
// Run: node research/robots.mjs [batch ...] [--dry-run]
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { createRequire } from "node:module";
import { pageText, found } from "./verify.mjs";

const repo = join(dirname(new URL(import.meta.url).pathname), "..");
const require = createRequire(join(repo, "package.json"));
const { stringify, parse } = require("yaml");
const dry = process.argv.includes("--dry-run");
const today = new Date().toISOString().slice(0, 10);

const schema = JSON.parse(readFileSync(join(repo, "schema/robot.schema.json"), "utf8"));
const SPEC_KEYS = new Set(Object.keys(schema.properties.specs.properties));
const CONDITION_KEYS = new Set(Object.keys(schema.definitions.claim.properties.conditions.properties));

const slugify = (s) =>
  s
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\+/g, "-plus")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
// a robot vendor that also makes actuators keeps the slug its actuators use
const actuatorVendors = new Map();
for (const v of readdirSync(join(repo, "data/actuators"))) {
  const f = readdirSync(join(repo, "data/actuators", v)).find((x) => x.endsWith(".yaml"));
  if (f) actuatorVendors.set(parse(readFileSync(join(repo, "data/actuators", v, f), "utf8")).vendor.toLowerCase(), v);
}
// "Pollen Robotics" → pollen, but a name that is only a common word once trimmed keeps it ("DEEP Robotics" → deep-robotics)
const KEEP_WHOLE = new Set(["deep", "hello"]);
const vendorSlug = (name) => {
  if (actuatorVendors.has(name.toLowerCase())) return actuatorVendors.get(name.toLowerCase());
  // a university or a "The …" name keeps every word ("Suzhou University of Technology", "The Robot Learning Company")
  if (/university|^the /i.test(name)) return slugify(name);
  const trimmed = slugify(name.replace(/\b(robotics|robot|technology|technologies|inc|ltd|co)\b\.?/gi, "").trim() || name);
  return KEEP_WHOLE.has(trimmed) ? slugify(name) : trimmed;
};

const check = async (url, quote) => {
  try {
    return found(quote, await pageText(url)) ? null : "quote not found on page";
  } catch (err) {
    return `page unreachable: ${err.message}`;
  }
};

const dir = join(repo, "research/raw-robots");
// named raw files only, when given (node research/robots.mjs quadrupeds arms), so a batch can be
// imported without bringing back robots deleted on purpose
const only = process.argv.slice(2).filter((a) => !a.startsWith("--")).map((a) => a.replace(/^.*\//, "").replace(/\.json$/, ""));
const raw = readdirSync(dir)
  .filter((f) => f.endsWith(".json") && (!only.length || only.includes(f.replace(/\.json$/, ""))))
  .flatMap((f) => JSON.parse(readFileSync(join(dir, f), "utf8")).robots ?? []);
const rejected = [];
let written = 0;
let kept = 0;

for (const r of raw) {
  const vslug = vendorSlug(r.vendor);
  const id = `${vslug}/${slugify(`${r.model}${r.variant ? ` ${r.variant}` : ""}`)}`;
  const path = join(repo, "data/robots", `${id}.yaml`);
  if (existsSync(path)) {
    kept++;
    continue;
  }
  const reject = (what, why, extra = {}) => rejected.push({ id, what, why, ...extra });
  const sources = {};
  // the schema's source types; research may say "press" or "news" for an independent report
  const TYPE = { vendor: "vendor", reseller: "reseller", independent: "independent", press: "independent", news: "independent" };
  const keyFor = (url, type = "vendor") => {
    type = TYPE[type] ?? "independent";
    const found = Object.entries(sources).find(([, s]) => s.url === url)?.[0];
    if (found) return found;
    const base = new URL(url).hostname.replace(/^www\./, "").replace(/[^a-z0-9]+/g, "_");
    let k = base;
    for (let i = 2; sources[k]; i++) k = `${base}_${i}`;
    sources[k] = { url, type, retrieved: today };
    return k;
  };

  // the maker's own site is the product page's; a page elsewhere is a reseller's when it carries a
  // price, otherwise an independent report (a news story, a guide)
  const host = (u) => new URL(u).hostname.replace(/^www\./, "").split(".").slice(-2).join(".");
  const vendorHosts = new Set([r.product_url].filter(Boolean).map(host));
  const priceHosts = new Set((r.prices ?? []).filter((p) => p.url).map((p) => host(p.url)));
  const typeOf = (u, given) => (vendorHosts.has(host(u)) ? "vendor" : given && given !== "vendor" ? given : priceHosts.has(host(u)) ? "reseller" : "independent");
  const av = r.availability;
  const avWhy = av?.url && av?.quote ? await check(av.url, av.quote) : "no availability source";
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
    type: r.type ?? "humanoid",
    availability: { status: av.status, source: keyFor(av.url, typeOf(av.url, av.source_type)), quote: av.quote },
    sources,
    specs: {},
  };

  for (const c of r.claims ?? []) {
    // conditions given as prose, or with keys the schema lacks, are kept as a note on the condition
    if (typeof c.conditions === "string") c.conditions = { note: c.conditions };
    if (c.conditions && typeof c.conditions === "object") {
      const extra = Object.entries(c.conditions).filter(([k]) => !CONDITION_KEYS.has(k));
      if (extra.length) {
        for (const [k] of extra) delete c.conditions[k];
        c.conditions.note = [c.conditions.note, ...extra.map(([k, v]) => `${k}: ${v}`)].filter(Boolean).join("; ");
      }
    }
    if (!SPEC_KEYS.has(c.key) || typeof c.value !== "number") {
      reject(c.key, "unknown key or value", c);
      continue;
    }
    const bad = Object.keys(c.conditions ?? {}).filter((k) => !CONDITION_KEYS.has(k));
    if (bad.length) {
      reject(c.key, `unknown condition ${bad.join(", ")}`, c);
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

  // a price on the vendor's own site is the vendor's; anywhere else it is a reseller's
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
    prices.push({
      amount: p.amount,
      currency: p.currency,
      source: keyFor(p.url, vendorHosts.has(host(p.url)) ? "vendor" : "reseller"),
      quote: p.quote,
      ...(p.seller && { seller: p.seller }),
      ...(p.availability && { availability: p.availability }),
      ...(p.note && { note: p.note }),
    });
  }
  if (prices.length) doc.prices = prices;

  const acts = [];
  for (const x of r.actuators ?? []) {
    const why = await check(x.url, x.quote);
    if (why) {
      reject("actuator", why, x);
      continue;
    }
    acts.push({ label: x.label, ...(x.where && { where: x.where }), source: keyFor(x.url, typeOf(x.url, x.source_type)), quote: x.quote });
  }
  if (acts.length) doc.actuators = acts;
  // the name actuator records use for this robot, so the two join exactly
  if (r.used_in_name && r.used_in_name !== doc.model) doc.aliases = [r.used_in_name];
  if (r.note) doc.notes = r.note;

  written++;
  if (!dry) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, stringify(doc, { lineWidth: 0 }));
  }
}

if (!dry) writeFileSync(join(repo, "research/robots-rejected.json"), JSON.stringify(rejected, null, 2) + "\n");
console.log(`${written} robot records written, ${kept} already present, ${rejected.length} values rejected${dry ? " (dry run)" : ""}`);
const tally = rejected.reduce((m, r) => ((m[`${r.what}: ${r.why.replace(/:.*/, "")}`] = (m[`${r.what}: ${r.why.replace(/:.*/, "")}`] ?? 0) + 1), m), {});
if (rejected.length) console.log(tally);
