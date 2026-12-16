// The zh edition shows the English page's figures, never others: for every built zh page
// (dist/zh/…), the numbers in its <main> and its description must be the same, as a multiset, as
// those of the English page it was made from. Prose is reordered in Chinese, so order isn't
// compared; a figure dropped, added or changed by a catalog string or a zh template fails the build.
// Text inside an element marked data-zh-only (a conversion shown only in zh, say) is left out.
// Run after `astro build` (npm run build runs it); `tsx scripts/check-zh.ts dist` to run it alone.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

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
if (bad) process.exit(1);
