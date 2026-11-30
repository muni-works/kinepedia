// Verifies "used in" research against the live pages and writes research/used-in.json.
//
// Each row in research/raw-used-in/*.json names an actuator, a robot, a URL and a quote.
// A row is kept only if the quote is found in the page's text (after normalising
// whitespace, quotes and dashes). Rows that can't be verified are listed, not published.
//
// Run: node research/used-in.mjs
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { pageText, found, cleanQuote } from "./verify.mjs";

const repo = join(dirname(new URL(import.meta.url).pathname), "..");
const require = createRequire(join(repo, "package.json"));
const { parse } = require("yaml");
const RETRIEVED = "2026-11-29";

// map "CubeMars AK80-9" etc. onto record ids
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const records = walk(join(repo, "data/actuators")).map((f) => parse(readFileSync(f, "utf8")));
const key = (s) => s.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]/g, "");
const match = (name) => {
  const k = key(name);
  const hits = records.filter((r) => k.includes(key(r.model).replace(/2ec$/, "")) || k.includes(key(r.model)));
  // prefer the longest model match (XM430-W350-T over XM430)
  const best = Math.max(0, ...hits.map((r) => key(r.model).length));
  const top = hits.filter((r) => key(r.model).length === best);
  // a source that names the hardware revision attaches only to that revision's record
  const named = top.filter((r) => r.variant && k.includes(key(r.variant)));
  return named.length ? named : top;
};

const out = {};
const rejected = [];
for (const file of readdirSync(join(repo, "research/raw-used-in")).filter((f) => f.endsWith(".json"))) {
  const raw = JSON.parse(readFileSync(join(repo, "research/raw-used-in", file), "utf8"));
  for (const row of raw.used_in ?? []) {
    const targets = match(row.actuator);
    if (targets.length === 0) {
      rejected.push({ ...row, why: "no matching record" });
      continue;
    }
    let ok = false;
    let why = "";
    try {
      ok = found(row.quote, await pageText(row.url));
      if (!ok) why = "quote not found on page";
    } catch (e) {
      why = `fetch failed: ${e.message}`;
    }
    if (!ok) {
      rejected.push({ ...row, why });
      continue;
    }
    for (const r of targets) {
      const revisionNote = targets.length > 1 ? "Source does not say which hardware revision." : undefined;
      const entry = {
        robot: row.robot,
        ...(row.maker ? { maker: row.maker } : {}),
        ...(row.kind ? { kind: row.kind } : {}),
        ...(row.where ? { where: row.where } : {}),
        url: row.url,
        source_type: row.source_type,
        quote: cleanQuote(row.quote).replace(/`/g, "").replace(/\s+/g, " ").trim(),
        retrieved: RETRIEVED,
        ...([row.note, revisionNote].filter(Boolean).length ? { note: [row.note, revisionNote].filter(Boolean).join(" ") } : {}),
      };
      (out[r.id] ??= []).push(entry);
    }
  }
}

writeFileSync(join(repo, "research/used-in.json"), JSON.stringify(out, null, 2) + "\n");
writeFileSync(join(repo, "research/used-in-rejected.json"), JSON.stringify(rejected, null, 2) + "\n");
const kept = Object.values(out).flat().length;
console.log(`kept ${kept} rows on ${Object.keys(out).length} records; rejected ${rejected.length}`);
for (const r of rejected) console.log(`  ✗ ${r.actuator} · ${r.robot} · ${r.why}`);
