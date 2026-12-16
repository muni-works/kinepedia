// The zh edition shows the English page's figures, never others: for every built zh page
// (dist/zh/…), the numbers in its <main> and its description must be the same, as a multiset, as
// those of the English page it was made from. Prose is reordered in Chinese, so order isn't
// compared; a figure dropped, added or changed by a catalog string or a zh template fails the build.
// Text inside an element marked data-zh-only (a conversion shown only in zh, say) is left out.
// A zh Learn page (the guides and their index, src/pages/zh/learn/) must also link to the same pages as
// its English page, as a multiset: every record, guide, term and cited source, and the same section
// anchors. And the guides with a zh copy must be the same in ZH_GUIDES (lib/editions.ts), the zh
// titles (lib/guides/zh.ts), the zh sources and the built pages.
// It also fails when a page lib/editions.ts gives a zh copy has none built, or when a zh page links to
// the English copy of a page that has a zh one; and it prints how many zh pages each type has.
// Run after `astro build` (npm run build runs it); `tsx scripts/check-zh.ts dist` to run it alone.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { ZH_GUIDES, ZH_PREFIX, hasZh, langOf } from "../src/lib/editions.js";
import { GUIDES_ZH } from "../src/lib/guides/zh.js";

const dist = process.argv[2] ?? "dist";
const zhRoot = join(dist, "zh");
if (!existsSync(zhRoot)) {
  console.error(`check-zh: no ${zhRoot}; build first`);
  process.exit(1);
}

const pages = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? pages(join(dir, f)) : f === "index.html" ? [join(dir, f)] : []));

const decode = (s: string) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

/** the figures a reader sees: in <main> (scripts, styles and drawings left out) and the description */
const figures = (html: string) => {
  const main = html.match(/<main\b[^>]*>([\s\S]*)<\/main>/)?.[1] ?? "";
  const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "";
  const text = decode(
    `${description}\n${main}`
      .replace(/<(script|style|svg|template)\b[\s\S]*?<\/\1>/g, " ")
      .replace(/<(\w+)\b[^>]*\sdata-zh-only\b[^>]*>[\s\S]*?<\/\1>/g, " ")
      .replace(/<[^>]+>/g, " "),
  );
  return (text.match(/\d+(?:[.,]\d+)*/g) ?? []).map((n) => n.replace(/,/g, ""));
};

/** the links a reader can follow in <main>, each as its English address (a zh page's /zh/ dropped) */
const links = (html: string) => {
  const main = html.match(/<main\b[^>]*>([\s\S]*)<\/main>/)?.[1] ?? "";
  return [...main.matchAll(/<a\b[^>]*\shref="([^"]*)"/g)].map((m) => decode(m[1])).map((h) => (h === ZH_PREFIX || h.startsWith(`${ZH_PREFIX}/`) ? h.slice(ZH_PREFIX.length) || "/" : h));
};

const count = (xs: string[]) => xs.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>());
const diff = (a: Map<string, number>, b: Map<string, number>) => [...a].flatMap(([k, n]) => Array(Math.max(0, n - (b.get(k) ?? 0))).fill(k));

let bad = 0;
let learn = 0;
let badLinks = 0;
const all = pages(zhRoot);
for (const zhFile of all) {
  const enFile = join(dist, relative(zhRoot, zhFile));
  const path = `/${relative(dist, zhFile).replace(/index\.html$/, "")}`;
  if (!existsSync(enFile)) {
    bad++;
    console.error(`${path}: no English page at ${enFile}`);
    continue;
  }
  const [zhHtml, enHtml] = [readFileSync(zhFile, "utf8"), readFileSync(enFile, "utf8")];
  const [zh, en] = [count(figures(zhHtml)), count(figures(enHtml))];
  const [lost, added] = [diff(en, zh), diff(zh, en)];
  if (lost.length || added.length) {
    bad++;
    console.error(`${path}: figures differ from the English page${lost.length ? `; missing ${lost.join(", ")}` : ""}${added.length ? `; extra ${added.join(", ")}` : ""}`);
  }
  if (path.startsWith("/zh/learn/")) {
    learn++;
    const [zl, el] = [count(links(zhHtml)), count(links(enHtml))];
    const [lostL, addedL] = [diff(el, zl), diff(zl, el)];
    if (lostL.length || addedL.length) {
      badLinks++;
      console.error(`${path}: links differ from the English page${lostL.length ? `; missing ${lostL.join(" ")}` : ""}${addedL.length ? `; extra ${addedL.join(" ")}` : ""}`);
    }
  }
}

// the guides with a zh copy: one list, one title each, one source each, one built page each
const guideErrors: string[] = [];
const sources = new Set(readdirSync("src/pages/zh/learn").filter((f) => f.endsWith(".astro") && f !== "index.astro").map((f) => f.replace(/\.astro$/, "")));
const titled = new Set(Object.keys(GUIDES_ZH));
const listed = new Set(ZH_GUIDES);
for (const s of new Set([...sources, ...titled, ...listed])) {
  const lacks = [!listed.has(s) && "ZH_GUIDES (lib/editions.ts)", !titled.has(s) && "GUIDES_ZH (lib/guides/zh.ts)", !sources.has(s) && `src/pages/zh/learn/${s}.astro`, !existsSync(join(zhRoot, "learn", s, "index.html")) && "a built page"].filter((x): x is string => !!x);
  if (lacks.length) guideErrors.push(`zh guide ${s}: not in ${lacks.join(", ")}`);
}
guideErrors.forEach((e) => console.error(e));

console.log(`${all.length - bad}/${all.length} zh pages show the English page's figures`);
console.log(`${learn - badLinks}/${learn} zh Learn pages link to the English page's links; ${listed.size} zh guides`);

// the other way: every English page lib/editions says has a zh copy has one, so no zh link, hreflang
// alternate or sitemap entry points at a page that wasn't built
const zhPaths = new Set(all.map((f) => `/${relative(zhRoot, f).replace(/index\.html$/, "")}`));
let gone = 0;
for (const enFile of pages(dist)) {
  const path = `/${relative(dist, enFile).replace(/index\.html$/, "")}`;
  if (langOf(path) === "zh" || !hasZh(path) || zhPaths.has(path)) continue;
  gone++;
  console.error(`${path}: lib/editions.ts gives it a zh copy, but ${join("zh", relative(dist, enFile))} wasn't built`);
}
if (!gone) console.log("every page with a zh copy has one built");

// and every English page has a zh copy (but the 404), so a reader on zh never has to leave it: a new page
// type fails here until it gets a wrapper in src/pages/zh/ and a pattern in lib/editions.ts
const EN_ONLY = new Set(["/404.html"]);
let uncovered = 0;
for (const enFile of pages(dist)) {
  const path = `/${relative(dist, enFile).replace(/index\.html$/, "")}`;
  if (langOf(path) === "zh" || EN_ONLY.has(path) || hasZh(path)) continue;
  uncovered++;
  if (uncovered <= 20) console.error(`${path}: no zh copy (lib/editions.ts); a zh page linking here leaves the zh edition`);
}
if (uncovered) console.error(`${uncovered} English pages have no zh copy`);
else console.log("every English page has a zh copy");

// and no zh page sends a reader to the English copy of a page that has a zh one (marked "EN"); the
// language switch, which links to the page's own English copy, is the one that should
let enLinks = 0;
for (const zhFile of all) {
  const own = `/${relative(zhRoot, zhFile).replace(/index\.html$/, "")}`;
  for (const [, href] of readFileSync(zhFile, "utf8").matchAll(/<a\b[^>]*\shref="(\/[^"?#]*)[^"]*"[^>]*\shreflang="en"/g)) {
    if (href === own) continue;
    enLinks++;
    if (enLinks <= 20) console.error(`/zh${own}: links to the English ${href}`);
  }
}
if (!enLinks) console.log("no zh page links to an English page but its own (the language switch)");

// nor do the addresses its scripts read: JSON for a script ("href":"/…/", also HTML-escaped) and data-*href
// attributes; the middleware rewrites these, and a page's script that builds one itself must use local()
let scripted = 0;
const SCRIPT_HREF = /"href":"(\/[^"?#]*\/)[?#"]|&quot;href&quot;:&quot;(\/[^&?#]*\/)[?#&]|\sdata-[\w-]*href="(\/[^"?#]*\/)[?#"]/g;
for (const zhFile of all) {
  const own = `/${relative(zhRoot, zhFile).replace(/index\.html$/, "")}`;
  for (const m of readFileSync(zhFile, "utf8").matchAll(SCRIPT_HREF)) {
    const href = m[1] ?? m[2] ?? m[3];
    if (langOf(href) === "zh" || !hasZh(href)) continue;
    scripted++;
    if (scripted <= 20) console.error(`/zh${own}: a script's address ${href} is the English copy`);
  }
}
if (!scripted) console.log("no zh page hands its scripts an English address");

// and the zh find index (src/pages/zh/find.json.ts) sends every match to its zh copy
const findZh = join(zhRoot, "find.json");
let findBad = existsSync(findZh) ? 0 : 1;
if (findBad) console.error(`${findZh} wasn't built`);
else
  for (const e of JSON.parse(readFileSync(findZh, "utf8")) as { h: string }[]) {
    if (langOf(e.h) === "zh" || !hasZh(e.h)) continue;
    findBad++;
    if (findBad <= 20) console.error(`zh/find.json: ${e.h} has a zh copy`);
  }
if (!findBad) console.log("the zh find index points into the zh edition");

// zh pages by type, for the record of how far the edition reaches
const TYPES: [string, RegExp][] = [
  ["home", /^\/$/],
  ["robots", /^\/robots\//],
  ["hands", /^\/hands\//],
  ["actuators", /^\/actuators\//],
  ["parts", /^\/(chips|sensors|models|software)\//],
  ["vendors", /^\/vendors\//],
  ["suppliers", /^\/suppliers\//],
  ["supply map", /^\/supply-map\//],
  ["drivers", /^\/drivers\//],
  ["teleop", /^\/teleop\//],
  ["learn", /^\/learn\//],
  ["compare", /^\/compare\//],
  ["papers", /^\/papers\//],
  ["changes", /^\/changes\//],
  ["build", /^\/build\//],
  ["about", /^\/about\//],
];
const by = new Map<string, number>();
for (const p of zhPaths) {
  const type = TYPES.find(([, r]) => r.test(p))?.[0] ?? "other";
  by.set(type, (by.get(type) ?? 0) + 1);
}
console.log(`zh pages by type: ${[...by].map(([k, n]) => `${k} ${n}`).join(", ")}`);
if (bad || badLinks || guideErrors.length || gone || uncovered || enLinks || scripted || findBad) process.exit(1);
