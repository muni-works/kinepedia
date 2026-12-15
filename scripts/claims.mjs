// What counts as a claim in a record, shared by the claim check (check-claims.mjs) and the
// stale-price check (check-prices.mjs). No side effects on import.
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { norm } from "../research/verify.mjs";
import { getBytes } from "./fetch/fetcher.mjs";

// every price in a record, quoted or not: a listing in prices[], and the price of a robot's hand
// option (hands[].price). path is where it sits in the YAML, for a script that notes on it.
export const pricesOf = (doc) => {
  if (!doc) return [];
  const out = [];
  for (const [i, p] of (doc.prices ?? []).entries()) {
    const s = doc.sources?.[p.source];
    out.push({ where: "prices", path: ["prices", i], url: s?.url, image: s?.extraction === "image", quote: p.quote, amount: p.amount, currency: p.currency, seller: p.seller, includes: p.includes, quantity: p.quantity, note: p.note });
  }
  for (const [j, h] of (Array.isArray(doc.hands) ? doc.hands : []).entries())
    if (h.price) out.push({ where: `hands (${h.label}) price`, path: ["hands", j, "price"], url: h.price.url, quote: h.price.quote, amount: h.price.amount, currency: h.price.currency, seller: undefined, note: h.price.note });
  return out;
};

// shop prices often live only in the page's structured data, which the text view strips: the
// quote, or the amount as 1234.50 / 1234,50 / Shopify's "price":123450, in the raw html
export const priceInHtml = (c, html = "") => {
  const fixed = c.amount.toFixed(2);
  return [c.quote, fixed, fixed.replace(".", ","), `"price":${Math.round(c.amount * 100)}`].some((f) => f && html.includes(f));
};

// every (url, quote) pair in a record, with what it backs and whether the source is an image
export const claimsOf = (doc) => {
  if (!doc) return [];
  const out = [];
  const src = (k) => doc.sources?.[k];
  for (const group of ["specs", "attributes"])
    for (const [field, list] of Object.entries(doc[group] ?? {}))
      for (const c of list) if (c.quote && src(c.source)) out.push({ where: `${group}.${field}`, url: src(c.source).url, quote: c.quote, image: src(c.source).extraction === "image" });
  // a single quoted value: whether the thing is on sale, the actuator's gear type, a hand's drive
  // a driver's buses, control modes, feedback and motor types are each one quoted list
  for (const field of ["availability", "transmission", "driver", "drive", "open_source", "interfaces", "control", "feedback", "motors"]) {
    const c = doc[field];
    if (c?.quote && src(c.source)) out.push({ where: field, url: src(c.source).url, quote: c.quote, image: src(c.source).extraction === "image" });
  }
  // a robot's parts lists: the actuators it uses and the chips, sensors, models and software it carries;
  // a hand's actuators and sensors are the same shape,
  // and a teleop device's: how it tracks, its feedback, connection and the hands and robots it drives
  for (const group of ["actuators", "chips", "sensors", "models", "software", "tracking", "haptics", "connectivity", "drives"])
    for (const x of Array.isArray(doc[group]) ? doc[group] : [])
      if (x.quote && src(x.source)) out.push({ where: `${group} (${x.label ?? x.part ?? x.model ?? "?"})`, url: src(x.source).url, quote: x.quote, image: src(x.source).extraction === "image" });
  for (const p of pricesOf(doc)) if (p.where === "prices" && p.quote && p.url) out.push({ where: p.where, url: p.url, quote: p.quote, amount: p.amount });
  for (const u of doc.used_in ?? []) out.push({ where: `used_in (${u.robot})`, url: u.url, quote: u.quote });
  // a robot's hands, each with its own page and quote, and the option's price where one is printed
  for (const h of Array.isArray(doc.hands) ? doc.hands : []) {
    out.push({ where: `hands (${h.label})`, url: h.url, quote: h.quote });
    if (h.price) out.push({ where: `hands (${h.label}) price`, url: h.price.url, quote: h.price.quote, amount: h.price.amount });
  }
  for (const [field, list] of Object.entries(doc.facts ?? {})) for (const c of list) out.push({ where: `facts.${field}`, url: c.url, quote: c.quote });
  // a graph file's edges (an edge moved to other ends with the same page and quote isn't re-fetched)
  for (const e of doc.edges ?? []) for (const quote of [e.quote, ...(e.more ?? []).map((m) => m.quote)]) if (quote && src(e.source)) out.push({ where: `edges (${e.from} ${e.relation}${e.to ? ` ${e.to}` : ""})`, url: src(e.source).url, quote, graph: true, image: src(e.source).extraction === "image" });
  // a graph node's place: the company's address on its own site
  for (const n of doc.nodes ?? []) if (n.place_source?.quote) out.push({ where: `nodes (${n.id}) place`, url: n.place_source.url, quote: n.place_source.quote, graph: true });
  return out;
};

// a filing's or datasheet's table can line up only in pdftotext's -layout reading (cells of one
// row on one line), which is why a saved filing may keep two extractions; the live check tries
// both, for record claims as well as edges ("Transmitters 2 on front" in a spec table)
const layouts = new Map();
export const layoutText = async (url) => {
  if (!layouts.has(url))
    layouts.set(url, (async () => {
      const res = await getBytes(url);
      const bytes = res.bytes;
      if (!res.ok || bytes.subarray(0, 5).toString() !== "%PDF-") return "";
      const dir = mkdtempSync(join(tmpdir(), "claims-"));
      try {
        writeFileSync(join(dir, "f.pdf"), bytes);
        return norm(execFileSync("pdftotext", ["-q", "-layout", join(dir, "f.pdf"), "-"], { maxBuffer: 1 << 28 }).toString());
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    })());
  return layouts.get(url);
};
