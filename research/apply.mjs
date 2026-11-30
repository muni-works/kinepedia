// Applies importer output to the canonical records in data/actuators/, in place.
//
// The YAML records are the source of truth and people edit them by hand. Importers
// only own these sections, which this script replaces or merges:
//   cad      ← research/cad.json        (replaced)
//   used_in  ← research/used-in.json    (replaced; run research/used-in.mjs first)
//   prices   ← research/prices.json     (merged: listings from a re-checked site replace
//                                         that site's old listings; others are kept)
// Specs, attributes, transmission and hand-written notes are never touched.
//
// Run: node research/apply.mjs [--dry-run]
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { createRequire } from "node:module";

const repo = join(dirname(new URL(import.meta.url).pathname), "..");
const require = createRequire(join(repo, "package.json"));
const { parse, stringify } = require("yaml");
const dry = process.argv.includes("--dry-run");
const load = (f) => (existsSync(join(repo, "research", f)) ? JSON.parse(readFileSync(join(repo, "research", f), "utf8")) : {});
const cad = load("cad.json");
const usedIn = load("used-in.json");
const retail = load("prices.json");
const today = new Date().toISOString().slice(0, 10);

const siteOf = (url) => new URL(url).hostname.replace(/^www\./, "");

const mergePrices = (doc, listings) => {
  const keyFor = (url) => {
    const existing = Object.entries(doc.sources).find(([, s]) => s.url === url);
    if (existing) return existing[0];
    const base = siteOf(url).replace(/[^a-z0-9]+/g, "_");
    let k = base;
    for (let i = 2; doc.sources[k]; i++) k = `${base}_${i}`;
    return k;
  };
  const fresh = listings.map((l) => {
    const k = keyFor(l.url);
    doc.sources[k] ??= { url: l.url, type: l.type, retrieved: today };
    const { url, type, ...rest } = l;
    return { ...rest, source: k };
  });
  const sites = new Set(listings.map((l) => siteOf(l.url)));
  const kept = (doc.prices ?? []).filter((p) => !sites.has(siteOf(doc.sources[p.source].url)));
  const dropped = (doc.prices ?? []).filter((p) => !kept.includes(p)).map((p) => p.source);
  doc.prices = [...kept, ...fresh];
  const used = new Set(
    [...Object.values(doc.specs).flat(), ...Object.values(doc.attributes ?? {}).flat(), ...doc.prices, doc.transmission].map((c) => c?.source),
  );
  for (const k of dropped) if (!used.has(k)) delete doc.sources[k];
};

// keep importer-owned sections just before notes, so diffs stay small and stable
const ordered = (doc) => {
  const { cad: c, used_in: u, notes, ...rest } = doc;
  return { ...rest, ...(c ? { cad: c } : {}), ...(u ? { used_in: u } : {}), ...(notes ? { notes } : {}) };
};

const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
let changed = 0;
for (const file of walk(join(repo, "data/actuators")).filter((f) => f.endsWith(".yaml"))) {
  const before = readFileSync(file, "utf8");
  const doc = parse(before);
  if (retail[doc.id]) mergePrices(doc, retail[doc.id]);
  if (cad[doc.id]) doc.cad = cad[doc.id].map((c) => ({ ...c, retrieved: c.retrieved ?? today }));
  if (usedIn[doc.id]) doc.used_in = usedIn[doc.id];
  const after = stringify(ordered(doc), { lineWidth: 0 });
  if (after !== before) {
    changed++;
    console.log(`${dry ? "would update" : "updated"} ${doc.id}`);
    if (!dry) writeFileSync(file, after);
  }
}
console.log(`${changed} record(s) ${dry ? "would change" : "changed"}`);
