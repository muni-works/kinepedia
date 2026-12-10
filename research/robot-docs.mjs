// Adds documents (datasheets, manuals, papers, repositories, models) to robot records from
// research/raw-robot-docs/*.json.
//
// A document is kept only if its link answers a plain GET, a PDF really is a PDF, and, where the
// research says which page the link was found on, that page's HTML contains the link. Links only:
// nothing is downloaded and kept. A robot's documents are replaced as a whole on each run, in the
// order researched (best first), so the raw files are the place to edit.
//
// Run: node research/robot-docs.mjs [batch ...] [--dry-run]
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { createRequire } from "node:module";
import { fetchable } from "./verify.mjs";
import { getBytes } from "../scripts/fetch/fetcher.mjs";

const repo = join(dirname(new URL(import.meta.url).pathname), "..");
const { parse, stringify } = createRequire(join(repo, "package.json"))("yaml");
const dry = process.argv.includes("--dry-run");
const RETRIEVED = new Date().toISOString().slice(0, 10);
const KINDS = ["datasheet", "manual", "paper", "repository", "model"];
const FORMATS = ["pdf", "html", "repository", "urdf", "mjcf", "step", "other"];

// the shared fetcher keeps the house rules (user agent, robots.txt, one request per host at a
// time); a host that refuses (403, 429, 503) isn't retried, and its links are left for a person
// to check rather than rejected as broken
const pages = new Map();
const pageHtml = async (url) => {
  if (!pages.has(url)) pages.set(url, await getBytes(fetchable(url)).then((r) => (r.ok ? r.bytes.toString("utf8") : "")).catch(() => ""));
  return pages.get(url);
};
const loose = (s) => decodeURIComponent(s.replace(/\\\//g, "/")).replace(/&amp;/g, "&");

const dir = join(repo, "research/raw-robot-docs");
// named raw files only, when given (node research/robot-docs.mjs arms), so other robots' documents are left as they are
const only = process.argv.slice(2).filter((a) => !a.startsWith("--")).map((a) => a.replace(/^.*\//, "").replace(/\.json$/, ""));
const raw = readdirSync(dir).filter((f) => f.endsWith(".json") && (!only.length || only.includes(f.replace(/\.json$/, "")))).flatMap((f) => JSON.parse(readFileSync(join(dir, f), "utf8")).documents ?? []);
const rejected = [];
const byRobot = new Map();
for (const d of raw) {
  const reject = (why) => rejected.push({ robot: d.robot, url: d.url, why });
  const path = join(repo, "data/robots", `${d.robot}.yaml`);
  if (!existsSync(path)) { reject("no such robot record"); continue; }
  if (!KINDS.includes(d.kind) || !FORMATS.includes(d.format) || !d.title || !/^https?:\/\//.test(d.url ?? "")) { reject("bad kind, format, title or url"); continue; }
  if (!d.login_required) {
    const res = await getBytes(d.url);
    if (res.skipped || [403, 429, 503].includes(res.status)) { reject(`couldn't check the link (${res.skipped ?? `HTTP ${res.status}`}): check it by hand`); continue; }
    if (!res.ok) { reject(`link ${res.status || "unreachable"}`); continue; }
    if (d.format === "pdf" && !res.bytes.subarray(0, 5).toString("latin1").startsWith("%PDF")) { reject("not a PDF"); continue; }
  }
  if (d.page && d.page !== d.url) {
    const html = await pageHtml(d.page);
    // the link as written, or its path alone (pages often write site-relative links)
    const pathOnly = new URL(d.url).pathname;
    let on = false;
    try { const h = loose(html); on = h.includes(d.url) || (pathOnly.length > 8 && h.includes(pathOnly)); } catch { on = html.includes(d.url); }
    if (!on) { reject("link not on its page"); continue; }
  }
  const doc = { kind: d.kind, title: d.title.trim(), url: d.url, format: d.format, publisher: d.publisher === "third_party" ? "third_party" : "vendor", ...(d.page && d.page !== d.url ? { page: d.page } : {}), ...(d.login_required ? { login_required: true } : {}), retrieved: RETRIEVED, ...(d.note ? { note: d.note } : {}) };
  const list = byRobot.get(d.robot) ?? [];
  if (!list.some((x) => x.url === doc.url)) list.push(doc);
  byRobot.set(d.robot, list);
}

for (const [robot, documents] of byRobot) {
  const path = join(repo, "data/robots", `${robot}.yaml`);
  const { notes, aliases, documents: _old, ...rest } = parse(readFileSync(path, "utf8"));
  if (!dry) writeFileSync(path, stringify({ ...rest, documents, ...(aliases ? { aliases } : {}), ...(notes ? { notes } : {}) }, { lineWidth: 0 }));
}
if (!dry && !only.length) writeFileSync(join(repo, "research/robot-docs-rejected.json"), JSON.stringify(rejected, null, 2) + "\n");
if (only.length) for (const r of rejected) console.log("rejected", r.robot, r.why, r.url);
const why = {};
for (const r of rejected) why[r.why] = (why[r.why] ?? 0) + 1;
console.log(`${[...byRobot.values()].flat().length} documents on ${byRobot.size} robots, ${rejected.length} rejected${dry ? " (dry run)" : ""}`, why);
