// Sets an actuator's driver from research/raw-actuator-drivers/*.json: whether the motor driver is
// built in, and which driver record (data/drivers/) it is when a source names one.
//
// Each raw file holds drivers: { id, integrated, driver?, url, source_type, quote, note? }, where
// driver is a driver record id. An entry is applied only if the record has no driver yet (one
// already stated is never replaced), the named driver is on record, and its quote is found on the
// page (PDFs included) or was confirmed in a browser (research/rendered-checks.json). Nothing is
// inferred from a product family: each entry quotes a page that says it for that actuator.
// Rejects go to research/actuator-drivers-rejected.json.
//
// Run: node research/actuator-drivers.mjs [--dry-run]
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { createRequire } from "node:module";
import { pageText, found, norm } from "./verify.mjs";

const repo = join(dirname(new URL(import.meta.url).pathname), "..");
const require = createRequire(join(repo, "package.json"));
const { parseDocument } = require("yaml");
const dry = process.argv.includes("--dry-run");
const today = new Date().toISOString().slice(0, 10);

const rendered = JSON.parse(readFileSync(join(repo, "research/rendered-checks.json"), "utf8")).checks;
const dir = join(repo, "research/raw-actuator-drivers");
const entries = readdirSync(dir)
  .filter((f) => f.endsWith(".json"))
  .flatMap((f) => JSON.parse(readFileSync(join(dir, f), "utf8")).drivers);

const siteKey = (url) => new URL(url).hostname.replace(/^www\./, "").replace(/[^a-z0-9]+/g, "_");
// the record is edited as a YAML document so the rest of the file keeps its formatting; the driver
// goes after transmission (or class) so records read in the same order
const place = (ydoc, driver) => {
  const items = ydoc.contents.items;
  const at = items.findIndex((p) => p.key.value === "transmission") + 1 || items.findIndex((p) => p.key.value === "class") + 1;
  items.splice(at, 0, ydoc.createPair("driver", driver));
};

const rejected = [];
let applied = 0;
let already = 0;

for (const d of entries) {
  const reject = (why) => rejected.push({ ...d, why });
  const path = join(repo, "data/actuators", `${d.id}.yaml`);
  if (!existsSync(path)) {
    reject("no such record");
    continue;
  }
  if (typeof d.integrated !== "boolean" || (!d.integrated && !d.driver)) {
    reject("needs integrated, and a driver when it is not built in");
    continue;
  }
  if (d.driver && !existsSync(join(repo, "data/drivers", `${d.driver}.yaml`))) {
    reject(`no driver record ${d.driver}`);
    continue;
  }
  const ydoc = parseDocument(readFileSync(path, "utf8"));
  const doc = ydoc.toJS();
  if (doc.driver) {
    const same = doc.driver.id === d.driver && doc.driver.integrated === d.integrated && doc.sources?.[doc.driver.source]?.url === d.url;
    same ? already++ : reject("record already states a driver");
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
  const sources = doc.sources ?? {};
  let key = Object.entries(sources).find(([, s]) => s.url === d.url)?.[0];
  if (!key) {
    key = siteKey(d.url);
    for (let i = 2; sources[key]; i++) key = `${siteKey(d.url)}_${i}`;
    ydoc.setIn(["sources", key], ydoc.createNode({ url: d.url, type: d.source_type ?? "vendor", retrieved: today }));
  }
  place(ydoc, { integrated: d.integrated, ...(d.driver && { id: d.driver }), source: key, quote: d.quote, ...(d.note && { note: d.note }) });
  applied++;
  if (!dry) writeFileSync(path, ydoc.toString({ lineWidth: 0 }));
}

if (!dry) writeFileSync(join(repo, "research/actuator-drivers-rejected.json"), JSON.stringify(rejected, null, 2) + "\n");
console.log(`${applied} drivers set, ${already} already set, ${rejected.length} rejected${dry ? " (dry run)" : ""}`);
for (const r of rejected) console.log(`  ${r.id}: ${r.why}`);
