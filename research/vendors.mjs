// Verifies vendor research and writes data/vendors/<slug>.yaml.
//
// research/raw-vendors.json holds facts (headquarters, founded, ...) with a URL and a
// quote each. A fact is kept only if its quote is found on the page. Links are kept
// as given. Rejected facts go to research/vendors-rejected.json.
//
// Run: node research/vendors.mjs [research/raw-vendors-<batch>.json]
//      (default research/raw-vendors.json, the first batch, read 2026-11-29; a later batch named
//      on the command line is dated the day it is run, and writes its own rejects file)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { createRequire } from "node:module";
import { pageText, found, cleanQuote, norm } from "./verify.mjs";

const repo = join(dirname(new URL(import.meta.url).pathname), "..");
const require = createRequire(join(repo, "package.json"));
const { stringify, parse } = require("yaml");
const input = process.argv[2] ?? "research/raw-vendors.json";
const first = input === "research/raw-vendors.json";
const RETRIEVED = first ? "2026-11-29" : new Date().toISOString().slice(0, 10);
const FIELDS = ["legal_name", "parent", "headquarters", "founded", "product_lines"];

const raw = JSON.parse(readFileSync(join(repo, input), "utf8"));
const renderedChecks = JSON.parse(readFileSync(join(repo, "research/rendered-checks.json"), "utf8")).checks;
const rejected = [];
mkdirSync(join(repo, "data/vendors"), { recursive: true });

for (const v of raw.vendors) {
  const facts = {};
  for (const f of v.facts ?? []) {
    if (!FIELDS.includes(f.field)) continue;
    // a quote confirmed on the rendered page (research/rendered-checks.json) also counts;
    // the checked text is what gets stored
    const rendered = renderedChecks.find((c) => c.url === f.url && norm(f.quote).startsWith(norm(c.quote)));
    if (rendered) f.quote = rendered.quote;
    let why = "";
    if (!rendered)
      try {
        if (!found(f.quote, await pageText(f.url))) why = "quote not found on page";
      } catch (e) {
        why = `fetch failed: ${e.message}`;
      }
    if (why) {
      rejected.push({ vendor: v.slug, ...f, why });
      continue;
    }
    (facts[f.field] ??= []).push({
      value: String(f.value),
      url: f.url,
      source_type: f.source_type === "vendor" ? "vendor" : "third_party",
      quote: cleanQuote(f.quote).replace(/\s+/g, " ").trim(),
      retrieved: RETRIEVED,
      ...(f.note ? { note: f.note } : {}),
    });
  }
  const seen = new Set();
  const links = (v.links ?? [])
    .filter((l) => ["website", "docs", "github", "gitee", "store"].includes(l.kind) && /^https?:\/\//.test(l.url))
    .filter((l) => !seen.has(l.url) && seen.add(l.url))
    .map((l) => ({ kind: l.kind, ...(l.label ? { label: l.label } : {}), url: l.url }));
  const doc = {
    schema_version: 0,
    slug: v.slug,
    name: v.name,
    ...(v.summary ? { summary: v.summary } : {}),
    ...(Object.keys(facts).length ? { facts } : {}),
    ...(links.length ? { links } : {}),
  };
  // the vendor files are edited by hand: what is already there wins; research only fills gaps
  const path = join(repo, "data/vendors", `${v.slug}.yaml`);
  if (existsSync(path)) {
    const cur = parse(readFileSync(path, "utf8"));
    cur.summary ??= doc.summary;
    for (const [field, claims] of Object.entries(doc.facts ?? {})) (cur.facts ??= {})[field] ??= claims;
    const have = new Set((cur.links ?? []).map((l) => l.url));
    for (const l of doc.links ?? []) if (!have.has(l.url)) (cur.links ??= []).push(l);
    writeFileSync(path, stringify(cur, { lineWidth: 0 }));
  } else writeFileSync(path, stringify(doc, { lineWidth: 0 }));
  console.log(`${v.slug}: ${Object.values(facts).flat().length} facts, ${links.length} links`);
}

writeFileSync(join(repo, first ? "research/vendors-rejected.json" : input.replace(/raw-vendors-?([^/]*)\.json$/, "vendors-rejected-$1.json")), JSON.stringify(rejected, null, 2) + "\n");
console.log(`rejected ${rejected.length}`);
for (const r of rejected) console.log(`  ✗ ${r.vendor} · ${r.field} · ${r.why}`);
