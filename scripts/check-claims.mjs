// Checks the claims a pull request adds or changes: each quote must appear on the page it cites.
//
// Compares data/**/*.yaml against a base ref and fetches only new or edited claims.
//   - quote not found on the page        → error (fails the check)
//   - page can't be fetched (403, JS-only, image source) → warning, for a reviewer to look at
//
// Run: node scripts/check-claims.mjs [--base origin/main]
//      node scripts/check-claims.mjs --all    every claim in every record and every graph edge, for
//                                             drift (the weekly drift workflow); needs no git history
//
// Every quoted field is a claim: specs, attributes, prices, transmission, an actuator's driver, a robot's availability and
// its actuators/chips/sensors/models/software and hands lists, an actuator's used_in, a hand's drive, a driver's lists and drives, a vendor's facts, and a
// graph file's edges and node places (docs/fields.md, "Checked quotes"). A field with a quote that
// isn't in claimsOf below is never re-read, so a stale "on sale" can sit for weeks.
//
// Graph edges (data/graph, docs/graph.md) are claims too. The build already holds their quotes to
// the saved text under research/bom/ (scripts/graph-text.ts); here they are held to the live page,
// so a filing or page that changed or vanished since it was read shows up.
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync, readdirSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import { pageText, found, norm } from "../research/verify.mjs";
import { get, getBytes } from "./fetch/fetcher.mjs";

const repo = join(dirname(new URL(import.meta.url).pathname), "..");
const require = createRequire(join(repo, "package.json"));
const { parse } = require("yaml");
const base = process.argv.includes("--base") ? process.argv[process.argv.indexOf("--base") + 1] : "origin/main";
const gh = !!process.env.GITHUB_ACTIONS;

const git = (args) => execFileSync("git", args, { cwd: repo, encoding: "utf8" });
// in CI compare the PR's commits; locally include uncommitted edits too
const range = gh ? [`${base}...HEAD`] : [base];
const all = process.argv.includes("--all");
const yamlUnder = (dir) =>
  readdirSync(join(repo, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? yamlUnder(join(dir, e.name)) : e.name.endsWith(".yaml") ? [join(dir, e.name)] : []));
const changed = all
  ? ["data/robots", "data/actuators", "data/hands", "data/drivers", "data/teleop", "data/vendors", "data/parts", "data/graph"].filter((d) => existsSync(join(repo, d))).flatMap(yamlUnder).sort()
  : git(["diff", "--name-only", "--diff-filter=AM", ...range, "--", "data"])
      .split("\n")
      .filter((f) => f.endsWith(".yaml"));
const rendered = JSON.parse(readFileSync(join(repo, "research/rendered-checks.json"), "utf8")).checks;

// every (url, quote) pair in a record, with what it backs and whether the source is an image
const claimsOf = (doc) => {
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
  for (const p of doc.prices ?? []) if (p.quote && src(p.source)) out.push({ where: "prices", url: src(p.source).url, quote: p.quote, amount: p.amount });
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
const key = (c) => `${c.url}\n${c.quote}`;

// graph quotes are often short Chinese table cells, which found() skips (pieces under 6
// characters) or loses where the PDF breaks a line inside a word: compare with every space
// removed, each " ... " piece in order
const graphFound = (quote, text) => {
  const t = text.replace(/ /g, "");
  let at = 0;
  for (const piece of quote.split(" ... ").map((p) => norm(p).replace(/ /g, ""))) {
    const i = piece ? t.indexOf(piece, at) : -1;
    if (i < 0) return false;
    at = i + piece.length;
  }
  return true;
};

// a filing's or datasheet's table can line up only in pdftotext's -layout reading (cells of one
// row on one line), which is why a saved filing may keep two extractions; the live check tries
// both, for record claims as well as edges ("Transmitters 2 on front" in a spec table)
const layouts = new Map();
const layoutText = async (url) => {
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

let errors = 0;
let warnings = 0;
let checked = 0;
const report = (level, file, msg) => {
  if (level === "error") errors++;
  else warnings++;
  console.log(gh ? `::${level} file=${file}::${msg}` : `${level === "error" ? "✗" : "!"} ${file}: ${msg}`);
};

for (const file of changed) {
  const now = parse(readFileSync(join(repo, file), "utf8"));
  let before = null;
  if (!all) try {
    before = parse(git(["show", `${base}:${file}`]));
  } catch {
    // new file
  }
  const old = new Set(claimsOf(before).map(key));
  for (const c of claimsOf(now).filter((c) => !old.has(key(c)))) {
    checked++;
    if (rendered.some((r) => r.url === c.url && c.quote.startsWith(r.quote))) continue;
    if (c.image) {
      report("warning", file, `${c.where}: source is an image; check the transcription by eye (${c.url})`);
      continue;
    }
    try {
      const text = await pageText(c.url);
      if (c.graph ? graphFound(c.quote, text) || graphFound(c.quote, await layoutText(c.url)) : found(c.quote, text) || (/\.pdf($|\?)/i.test(c.url) && found(c.quote, await layoutText(c.url)))) continue;
      // shop prices often live only in the page's structured data, which the text view strips
      if (c.amount !== undefined) {
        const html = (await get(c.url)).body;
        const fixed = c.amount.toFixed(2);
        if ([c.quote, fixed, fixed.replace(".", ","), `"price":${Math.round(c.amount * 100)}`].some((f) => html.includes(f))) continue;
      }
      report("error", file, `${c.where}: quote not found on ${c.url}`);
    } catch (e) {
      report("warning", file, `${c.where}: couldn't fetch ${c.url} (${e.message}); a reviewer should check it`);
    }
  }
}

console.log(`${changed.length} ${all ? "" : "changed "}record(s), ${checked} new or edited claim(s), ${errors} error(s), ${warnings} warning(s)`);
if (errors) process.exit(1);
