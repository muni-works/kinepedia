// Sets the transmission type of records that don't have one, from research/raw-drives/*.json.
//
// Each raw file holds drives: { id, type, url, source_type, quote, note? }. A drive is applied
// only if the record's transmission is missing or "unknown" (a stated type is never replaced)
// and its quote is found on the page (PDFs included) or was confirmed in a browser
// (research/rendered-checks.json). Rejects go to research/drives-rejected.json.
//
// Run: node research/drives.mjs [--dry-run]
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
const TYPES = new Set(schema.properties.transmission.properties.type.enum.filter((t) => t !== "unknown"));
const rendered = JSON.parse(readFileSync(join(repo, "research/rendered-checks.json"), "utf8")).checks;
const dir = join(repo, "research/raw-drives");
const drives = readdirSync(dir)
  .filter((f) => f.endsWith(".json"))
  .flatMap((f) => JSON.parse(readFileSync(join(dir, f), "utf8")).drives);

const siteKey = (url) => new URL(url).hostname.replace(/^www\./, "").replace(/[^a-z0-9]+/g, "_");
const rejected = [];
let applied = 0;
let already = 0;

for (const d of drives) {
  const reject = (why) => rejected.push({ ...d, why });
  const path = join(repo, "data/actuators", `${d.id}.yaml`);
  if (!existsSync(path)) {
    reject("no such record");
    continue;
  }
  if (!TYPES.has(d.type)) {
    reject(`unknown type ${d.type}`);
    continue;
  }
  const doc = parse(readFileSync(path, "utf8"));
  const current = doc.transmission?.type;
  if (current && current !== "unknown") {
    const same = current === d.type && doc.sources?.[doc.transmission.source]?.url === d.url;
    same ? already++ : reject(`record already states ${current}`);
    continue;
  }
  let ok = rendered.some((r) => r.url === d.url && norm(d.quote).includes(norm(r.quote)));
  if (!ok) {
    try {
      ok = found(d.quote, await pageText(d.url));
    } catch (err) {
      reject(`page unreachable: ${err.message}`);
      continue;
    }
  }
  if (!ok) {
    reject("quote not found on page");
    continue;
  }
  const sources = (doc.sources ??= {});
  let key = Object.entries(sources).find(([, s]) => s.url === d.url)?.[0];
  if (!key) {
    key = siteKey(d.url);
    for (let i = 2; sources[key]; i++) key = `${siteKey(d.url)}_${i}`;
    sources[key] = { url: d.url, type: d.source_type ?? "vendor", retrieved: today };
  }
  doc.transmission = { type: d.type, source: key, quote: d.quote, ...(d.note && { note: d.note }) };
  applied++;
  if (!dry) writeFileSync(path, stringify(doc, { lineWidth: 0 }));
}

if (!dry) writeFileSync(join(repo, "research/drives-rejected.json"), JSON.stringify(rejected, null, 2) + "\n");
console.log(`${applied} drive types set, ${already} already set, ${rejected.length} rejected${dry ? " (dry run)" : ""}`);
for (const r of rejected) console.log(`  ${r.id}: ${r.why}`);
