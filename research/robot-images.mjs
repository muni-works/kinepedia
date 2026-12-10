// Verifies research/raw-robot-images/*.json, hosts a copy of each robot photo and writes
// src/data/robot-images.json.
//
// A photo is kept only if its file name appears in its page's HTML (GitHub repo pages are read
// as their raw README) and it downloads as an image. Each is saved as
// public/images/robots/<id>.webp (<slug>, then <slug>--2 … for a robot's further photos), at most 1600 px wide, keeping its own framing (robot photos
// aren't studio shots, so they aren't trimmed or padded).
//
// Runs are incremental (research/hosted.mjs): only new or edited research, missing files and
// named slugs are fetched, through the project's fetcher (scripts/fetch/fetcher.mjs, honest user
// agent, robots.txt obeyed). A failed fetch keeps the photo already hosted.
//
// Run: node research/robot-images.mjs [id ...] [--dry-run]
// Check one candidate without hosting it: node research/robot-images.mjs --check <page> <image>
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { createRequire } from "node:module";
import { fetchable } from "./verify.mjs";
import { photoFacts } from "./photo-facts.mjs";
import { get, getBytes } from "../scripts/fetch/fetcher.mjs";
import { runHosted } from "./hosted.mjs";

const repo = join(dirname(new URL(import.meta.url).pathname), "..");
const sharp = createRequire(join(repo, "package.json"))("sharp");
const dir = join(repo, "research/raw-robot-images");
// every photo researched for a robot, in research order: the first is <slug> (its main photo),
// the rest <slug>--2, <slug>--3 … (its gallery); the same image twice is kept once. Notes stay in
// the raw files.
const entries = [];
const count = new Map();
for (const e of readdirSync(dir)
  .filter((f) => f.endsWith(".json"))
  .sort()
  .flatMap((f) => JSON.parse(readFileSync(join(dir, f), "utf8")).images)) {
  if (entries.some((x) => x.source.image === e.image)) continue;
  const n = (count.get(e.slug) ?? 0) + 1;
  count.set(e.slug, n);
  entries.push({ id: n === 1 ? e.slug : `${e.slug}--${n}`, source: { image: e.image, page: e.page } });
}
const safe = (s) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};
const stem = (url) => safe(new URL(url).pathname.split("/").pop()).replace(/\.\w+$/, "");
const fileOf = (slug) => join(repo, "public/images/robots", `${slug}.webp`);

if (process.argv[2] === "--check") {
  const [page, image] = process.argv.slice(3);
  const p = await get(fetchable(page));
  const onPage = p.ok && safe(p.body.replace(/\\\//g, "/")).includes(stem(image));
  const res = onPage ? await getBytes(image) : null;
  const ok = onPage && res?.ok && res.type.startsWith("image/");
  const meta = ok ? await sharp(res.bytes).metadata() : null;
  console.log(ok ? `ok ${meta.width}x${meta.height}` : !p.ok ? `page ${p.status || p.skipped}` : !onPage ? "not on page" : `image ${res.status || res.skipped} ${res.type ?? ""}`);
  process.exit(ok ? 0 : 1);
}

await runHosted({
  label: "robot photos",
  outFile: join(repo, "src/data/robot-images.json"),
  manifestFile: join(repo, "research/robot-images-hosted.json"),
  about:
    "Written by research/robot-images.mjs: the research/raw-robot-images entry each hosted photo in public/images/robots was made from, or hosted: false where none could be hosted. An id whose entry here matches the research is not fetched again; name it on the command line to try again.",
  entries,
  fileOf,
  fetchOne: async (slug, e) => {
    const page = await get(fetchable(e.page));
    if (!(page.ok ? safe(page.body.replace(/\\\//g, "/")) : "").includes(stem(e.image)))
      return { fail: page.ok ? "not on page" : `page ${page.status || page.skipped}` };
    const res = await getBytes(e.image);
    if (!res.ok || !res.type.startsWith("image/"))
      return { fail: `image ${res.status || res.skipped}${res.ok ? ` (${res.type})` : ""}` };
    const webp = await sharp(res.bytes)
      .flatten({ background: "#ffffff" })
      .resize(1600, 1200, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
    mkdirSync(dirname(fileOf(slug)), { recursive: true });
    writeFileSync(fileOf(slug), webp);
    // the site only needs the photo and its credit
    return { entry: { src: `/images/robots/${slug}.webp`, page: e.page, ...(await photoFacts(fileOf(slug))) } };
  },
});
