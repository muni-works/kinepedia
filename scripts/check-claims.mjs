// Checks the claims a pull request adds or changes: each quote must appear on the page it cites.
//
// Compares data/**/*.yaml against a base ref and fetches only new or edited claims.
//   - quote not found on the page        → error (fails the check)
//   - page can't be fetched (403, JS-only, image source) → warning, for a reviewer to look at
//
// Run: node scripts/check-claims.mjs [--base origin/main]
//      node scripts/check-claims.mjs --all    every claim in every record, for drift (the weekly
//                                             drift workflow); needs no git history
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { createRequire } from "node:module";
import { pageText, found } from "../research/verify.mjs";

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
  ? ["data/robots", "data/actuators", "data/vendors"].flatMap(yamlUnder).sort()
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
  for (const p of doc.prices ?? []) if (p.quote && src(p.source)) out.push({ where: "prices", url: src(p.source).url, quote: p.quote, amount: p.amount });
  for (const u of doc.used_in ?? []) out.push({ where: `used_in (${u.robot})`, url: u.url, quote: u.quote });
  for (const [field, list] of Object.entries(doc.facts ?? {})) for (const c of list) out.push({ where: `facts.${field}`, url: c.url, quote: c.quote });
  return out;
};
const key = (c) => `${c.url}\n${c.quote}`;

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
      if (found(c.quote, await pageText(c.url))) continue;
      // shop prices often live only in the page's structured data, which the text view strips
      if (c.amount !== undefined) {
        const html = await (await fetch(c.url, { redirect: "follow", signal: AbortSignal.timeout(30000) })).text();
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
