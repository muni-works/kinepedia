// Verifies retailer listings against their product pages and writes research/prices.json.
//
// A listing in research/raw-prices/*.json is kept only if its price appears in the
// fetched page (the verbatim price text, or the amount with two decimals in either
// decimal style). Listings that can't be checked are written to prices-rejected.json.
//
// Run: node research/prices.mjs
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { USER_AGENT } from "../scripts/fetch/fetcher.mjs";

const repo = join(dirname(new URL(import.meta.url).pathname), "..");
const require = createRequire(join(repo, "package.json"));
const { parse } = require("yaml");
const cacheDir = join(repo, "cad-src/.page-cache-raw");
mkdirSync(cacheDir, { recursive: true });

const page = async (url) => {
  const file = join(cacheDir, createHash("sha1").update(url).digest("hex"));
  if (existsSync(file)) return readFileSync(file, "utf8");
  const res = await fetch(url, { headers: { "user-agent": USER_AGENT }, redirect: "follow", signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = (await res.text()).replace(/\s+/g, " ");
  writeFileSync(file, html);
  return html;
};

const priceForms = (row) => {
  const fixed = row.amount.toFixed(2);
  const [int, dec] = fixed.split(".");
  const grouped = Number(int).toLocaleString("en-US");
  return [
    row.price_text?.replace(/\s+/g, " ").trim(),
    `${int}.${dec}`,
    `${grouped}.${dec}`,
    `${int},${dec}`,
    `${grouped.replace(/,/g, ".")},${dec}`,
    `${grouped.replace(/,/g, " ")},${dec}`,
    // trailing zero dropped, as some shops write it ("$479.9")
    ...(dec.endsWith("0") && dec !== "00" ? ["$" + int + "." + dec[0], int + "." + dec[0] + " "] : []),
    // whole-number prices (yen and similar), only when the amount has no fractional part
    ...(Number.isInteger(row.amount) && row.amount >= 1000 ? [grouped, `${grouped}円`, `¥${grouped}`, `${int}円`] : []),
    // Shopify JSON prices in minor units
    `"price":${Math.round(row.amount * 100)}`,
    `"price":"${fixed}"`,
  ].filter(Boolean);
};

const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const records = walk(join(repo, "data/actuators")).map((f) => parse(readFileSync(f, "utf8")));
const key = (s) => s.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]/g, "");
const match = (name) => {
  const k = key(name);
  const hits = records.filter((r) => k.includes(key(r.model)));
  const best = Math.max(0, ...hits.map((r) => key(r.model).length));
  const top = hits.filter((r) => key(r.model).length === best);
  const named = top.filter((r) => r.variant && k.includes(key(r.variant)));
  return named.length ? named : top;
};

const out = {};
const rejected = [];
for (const file of readdirSync(join(repo, "research/raw-prices")).filter((f) => f.endsWith(".json"))) {
  const raw = JSON.parse(readFileSync(join(repo, "research/raw-prices", file), "utf8"));
  for (const row of raw.listings ?? []) {
    if (/model mismatch/i.test(row.note ?? "")) {
      rejected.push({ ...row, why: "listing is a different model" });
      continue;
    }
    const targets = match(row.actuator);
    if (!targets.length) {
      rejected.push({ ...row, why: "no matching record" });
      continue;
    }
    let why = "";
    try {
      const html = await page(row.url);
      if (!priceForms(row).some((f) => html.includes(f))) why = "price not found on page";
    } catch (e) {
      why = `fetch failed: ${e.message}`;
    }
    if (why) {
      rejected.push({ ...row, why });
      continue;
    }
    for (const r of targets)
      (out[r.id] ??= []).push({
        seller: row.seller,
        url: row.url,
        type: row.seller_type === "vendor" ? "vendor" : "reseller",
        amount: row.amount,
        currency: row.currency,
        ...(row.availability ? { availability: row.availability } : {}),
        ...(row.includes ? { includes: row.includes } : {}),
        quote: row.price_text ?? row.amount.toFixed(2),
        ...(row.note || targets.length > 1 ? { note: [row.note, targets.length > 1 ? "Listing does not say which hardware revision." : ""].filter(Boolean).join(" ") } : {}),
      });
  }
}

writeFileSync(join(repo, "research/prices.json"), JSON.stringify(out, null, 2) + "\n");
writeFileSync(join(repo, "research/prices-rejected.json"), JSON.stringify(rejected, null, 2) + "\n");
console.log(`kept ${Object.values(out).flat().length} listings on ${Object.keys(out).length} records; rejected ${rejected.length}`);
for (const r of rejected) console.log(`  ✗ ${r.actuator} · ${r.seller} · ${r.why}`);
