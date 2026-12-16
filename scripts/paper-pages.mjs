// Page 1 of every paper on file, as a small picture (docs/papers.md): public/images/papers/<id>.webp,
// WIDTH px wide, too small to read, there to recognise the paper by its figure. scripts/thumbs.mjs
// makes the table-row copy from it. Only papers without one are fetched, one PDF from arxiv.org
// every GAP_MS (its robots.txt asks for a 15 s crawl delay; export.arxiv.org disallows everything),
// through the shared fetcher; the PDF is rendered with poppler's pdftoppm and not kept.
//
//   node scripts/paper-pages.mjs [--limit N] [--ids 2612.22832,2610.27998]
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { parse } from "yaml";
import { getBytes, blockedHosts } from "./fetch/fetcher.mjs";

const WIDTH = 320;
const GAP_MS = 15_000;
const OUT = "public/images/papers";
const DIR = "data/papers";

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : undefined;
};
const limit = Number(arg("--limit") ?? Infinity);
const only = arg("--ids")?.split(",");

const papers = readdirSync(DIR)
  .filter((f) => /^\d{4}-\d{2}\.yaml$/.test(f))
  .flatMap((f) => parse(readFileSync(join(DIR, f), "utf8")) ?? []);
const file = (id) => join(OUT, `${id.replace("/", "_")}.webp`);
const todo = papers
  .map((p) => p.id)
  .filter((id) => (only ? only.includes(id) : true))
  .filter((id) => !existsSync(file(id)))
  .slice(0, limit);

mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tmp = mkdtempSync(join(tmpdir(), "paper-pages-"));
const done = [];
const missed = [];
console.log(`${papers.length} papers, ${todo.length} to fetch, about ${Math.ceil((todo.length * GAP_MS) / 60000)} min`);

for (const [i, id] of todo.entries()) {
  if (i) await sleep(GAP_MS);
  const res = await getBytes(`https://arxiv.org/pdf/${id}`);
  if (!res.ok || !res.type.includes("pdf")) {
    missed.push({ id, why: res.skipped ?? `${res.status} ${res.type}` });
    console.log(`  ${id}: ${missed.at(-1).why}`);
    if (blockedHosts().length) break;
    continue;
  }
  try {
    const pdf = join(tmp, "p.pdf");
    writeFileSync(pdf, res.bytes);
    execFileSync("pdftoppm", ["-f", "1", "-l", "1", "-singlefile", "-scale-to-x", String(WIDTH * 2), "-scale-to-y", "-1", "-png", pdf, join(tmp, "p")], { timeout: 60_000 });
    await sharp(join(tmp, "p.png")).resize({ width: WIDTH }).flatten({ background: "#ffffff" }).webp({ quality: 60 }).toFile(file(id));
    done.push(id);
    console.log(`  ${id}: ok (${i + 1}/${todo.length})`);
  } catch (e) {
    missed.push({ id, why: `render: ${e.message.split("\n")[0]}` });
    console.log(`  ${id}: ${missed.at(-1).why}`);
  }
}
rmSync(tmp, { recursive: true, force: true });
console.log(`made ${done.length}, missed ${missed.length}${blockedHosts().length ? `, refused: ${JSON.stringify(blockedHosts())}` : ""}`);
