// The zh edition shows the English page's figures, never others: for every built zh page
// (dist/zh/…), the numbers in its <main> and its description must be the same, as a multiset, as
// those of the English page it was made from. Prose is reordered in Chinese, so order isn't
// compared; a figure dropped, added or changed by a catalog string or a zh template fails the build.
// Text inside an element marked data-zh-only (a conversion shown only in zh, say) is left out.
// It also fails when a page lib/editions.ts gives a zh copy has none built, or when a zh page links to
// the English copy of a page that has a zh one; and it prints how many zh pages each type has.
// Run after `astro build` (npm run build runs it); `tsx scripts/check-zh.ts dist` to run it alone.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { hasZh, langOf } from "../src/lib/editions.js";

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

const count = (xs: string[]) => xs.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>());
const diff = (a: Map<string, number>, b: Map<string, number>) => [...a].flatMap(([k, n]) => Array(Math.max(0, n - (b.get(k) ?? 0))).fill(k));

let bad = 0;
const all = pages(zhRoot);
for (const zhFile of all) {
  const enFile = join(dist, relative(zhRoot, zhFile));
  const path = `/${relative(dist, zhFile).replace(/index\.html$/, "")}`;
  if (!existsSync(enFile)) {
    bad++;
    console.error(`${path}: no English page at ${enFile}`);
    continue;
  }
  const [zh, en] = [count(figures(readFileSync(zhFile, "utf8"))), count(figures(readFileSync(enFile, "utf8")))];
  const [lost, added] = [diff(en, zh), diff(zh, en)];
  if (lost.length || added.length) {
    bad++;
    console.error(`${path}: figures differ from the English page${lost.length ? `; missing ${lost.join(", ")}` : ""}${added.length ? `; extra ${added.join(", ")}` : ""}`);
  }
}
console.log(`${all.length - bad}/${all.length} zh pages show the English page's figures`);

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

// and no zh page sends a reader to the English copy of a page that has a zh one (marked "EN"); the
// language switch, which links to the page's own English copy, is the one that should
let enLinks = 0;
for (const zhFile of all) {
  const own = `/${relative(zhRoot, zhFile).replace(/index\.html$/, "")}`;
  for (const [, href] of readFileSync(zhFile, "utf8").matchAll(/<a\b[^>]*\shref="(\/[^"?#]*)[^"]*"[^>]*\shreflang="en"/g)) {
    if (!hasZh(href) || href === own) continue;
    enLinks++;
    console.error(`/zh${own}: links to the English ${href}, which has a zh copy`);
  }
}
if (!enLinks) console.log("no zh page links to the English copy of a translated page");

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
];
const by = new Map<string, number>();
for (const p of zhPaths) {
  const type = TYPES.find(([, r]) => r.test(p))?.[0] ?? "other";
  by.set(type, (by.get(type) ?? 0) + 1);
}
console.log(`zh pages by type: ${[...by].map(([k, n]) => `${k} ${n}`).join(", ")}`);
if (bad || gone || enLinks) process.exit(1);
