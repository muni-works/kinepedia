// Fills missing specs in existing records from research/raw-gaps/*.json.
//
// Each raw file holds claims: { id, key, value, stated_unit, vendor_term, url, source_type,
// quote, conditions?, note? }. A claim is added only if
//   - the record exists and the spec key is in the schema,
//   - the record has no claims for that key yet (hand-edited specs are never touched),
//   - its quote is found on the page (PDFs included), or was confirmed in a browser
//     (research/rendered-checks.json).
// Rejected claims go to research/gaps-rejected.json with the reason.
//
// Run: node research/gaps.mjs [--dry-run]
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { createRequire } from "node:module";
import { pageText, found, norm } from "./verify.mjs";

const repo = join(dirname(new URL(import.meta.url).pathname), "..");
const require = createRequire(join(repo, "package.json"));
const { parse, stringify } = require("yaml");
const dry = process.argv.includes("--dry-run");
const today = new Date().toISOString().slice(0, 10);

const schema = JSON.parse(readFileSync(join(repo, "schema/actuator.schema.json"), "utf8"));
const SPEC_KEYS = new Set(Object.keys(schema.properties.specs.properties ?? {}));
const CONDITION_KEYS = new Set(Object.keys(schema.definitions.claim.properties.conditions.properties));
const rendered = JSON.parse(readFileSync(join(repo, "research/rendered-checks.json"), "utf8")).checks;

const dir = join(repo, "research/raw-gaps");
const claims = readdirSync(dir)
  .filter((f) => f.endsWith(".json"))
  .flatMap((f) => JSON.parse(readFileSync(join(dir, f), "utf8")).claims.map((c) => ({ ...c, file: f })));

const siteKey = (url) => new URL(url).hostname.replace(/^www\./, "").replace(/[^a-z0-9]+/g, "_");
const docs = new Map();
const doc = (id) => {
  if (!docs.has(id)) {
    const path = join(repo, "data/actuators", `${id}.yaml`);
    docs.set(id, existsSync(path) ? { path, data: parse(readFileSync(path, "utf8")), touched: false } : null);
  }
  return docs.get(id);
};

const rejected = [];
const reject = (c, why) => rejected.push({ id: c.id, key: c.key, value: c.value, url: c.url, quote: c.quote, why });
// keys a record had before this run; claims for those are skipped, new ones may stack
const before = new Map();
let skipped = 0;

for (const c of claims) {
  const d = doc(c.id);
  if (!d) {
    reject(c, "no such record");
    continue;
  }
  if (!SPEC_KEYS.has(c.key)) {
    reject(c, "unknown spec key");
    continue;
  }
  if (typeof c.value !== "number" || !Number.isFinite(c.value)) {
    reject(c, "value is not a number");
    continue;
  }
  if (!before.has(c.id)) before.set(c.id, new Set(Object.keys(d.data.specs ?? {})));
  if (before.get(c.id).has(c.key)) {
    // a claim merged on an earlier run is not a rejection
    const merged = (d.data.specs[c.key] ?? []).some((x) => x.value === c.value && d.data.sources[x.source]?.url === c.url);
    if (merged) skipped++;
    else reject(c, "record already has this spec");
    continue;
  }
  const bad = Object.keys(c.conditions ?? {}).filter((k) => !CONDITION_KEYS.has(k));
  if (bad.length) {
    reject(c, `unknown condition ${bad.join(", ")}`);
    continue;
  }
  let ok = rendered.some((r) => r.url === c.url && norm(c.quote).includes(norm(r.quote)));
  if (!ok) {
    try {
      ok = found(c.quote, await pageText(c.url));
    } catch (err) {
      reject(c, `page unreachable: ${err.message}`);
      continue;
    }
  }
  if (!ok) {
    reject(c, "quote not found on page");
    continue;
  }
  if (!/\d/.test(c.quote)) {
    reject(c, "quote has no number");
    continue;
  }

  const sources = (d.data.sources ??= {});
  let key = Object.entries(sources).find(([, s]) => s.url === c.url)?.[0];
  if (!key) {
    key = siteKey(c.url);
    for (let i = 2; sources[key]; i++) key = `${siteKey(c.url)}_${i}`;
    sources[key] = { url: c.url, type: c.source_type ?? "vendor", retrieved: today };
  }
  const claim = {
    value: c.value,
    kind: "claimed",
    source: key,
    ...(c.vendor_term && { vendor_term: c.vendor_term }),
    ...(c.stated_unit && { stated_unit: c.stated_unit }),
    quote: c.quote,
    ...(c.conditions && Object.keys(c.conditions).length && { conditions: c.conditions }),
    ...(c.note && { note: c.note }),
  };
  ((d.data.specs ??= {})[c.key] ??= []).push(claim);
  d.touched = true;
}

for (const d of docs.values()) if (d?.touched && !dry) writeFileSync(d.path, stringify(d.data, { lineWidth: 0 }));
const accepted = claims.length - rejected.length - skipped;
if (!dry) writeFileSync(join(repo, "research/gaps-rejected.json"), JSON.stringify(rejected, null, 2) + "\n");
console.log(`${accepted} claims added to ${[...docs.values()].filter((d) => d?.touched).length} records, ${skipped} already merged, ${rejected.length} rejected${dry ? " (dry run)" : ""}`);
const why = rejected.reduce((m, r) => ((m[r.why.replace(/:.*/, "")] = (m[r.why.replace(/:.*/, "")] ?? 0) + 1), m), {});
if (rejected.length) console.log(why);
