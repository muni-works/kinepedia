// Verifies research/raw-teleop-images/*.json, hosts a copy of each teleop photo (gloves, leader
// arms, headsets, handheld grippers) and writes src/data/teleop-images.json, as
// research/robot-images.mjs does for robots, with the same checks:
//   - a photo is kept only if its file name appears in its page's HTML (a GitHub repo page is read
//     as its raw README) and it downloads as an image;
//   - saved as public/images/teleop/<slug>.webp, at most 1600 px wide, its own framing kept.
// Ids are "teleop-<vendor>-<model>" (lib/teleop photoSlug), then …--2, --3 for further photos, so
// lib/robot-photos serves them to the same gallery, lightbox and cards robots use.
//
// Runs are incremental (research/hosted.mjs; manifest research/teleop-images-hosted.json).
//
// Run: node research/teleop-images.mjs [id ...] [--dry-run]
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
const dir = join(repo, "research/raw-teleop-images");
const entries = [];
const count = new Map();
for (const e of readdirSync(dir)
  .filter((f) => f.endsWith(".json"))
  .sort()
  .flatMap((f) => JSON.parse(readFileSync(join(dir, f), "utf8")).images)) {
  if (entries.some((x) => x.source.image === e.image)) continue;
  const slug = `teleop-${e.slug}`;
  const n = (count.get(slug) ?? 0) + 1;
  count.set(slug, n);
  entries.push({ id: n === 1 ? slug : `${slug}--${n}`, source: { image: e.image, page: e.page } });
}
const safe = (s) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};
const stem = (url) => safe(new URL(url).pathname.split("/").pop()).replace(/\.\w+$/, "");
const file = (id) => id.replace(/^teleop-/, "");
const fileOf = (id) => join(repo, "public/images/teleop", `${file(id)}.webp`);

await runHosted({
  label: "teleop photos",
  outFile: join(repo, "src/data/teleop-images.json"),
  manifestFile: join(repo, "research/teleop-images-hosted.json"),
  about:
    "Written by research/teleop-images.mjs: the research/raw-teleop-images entry each hosted photo in public/images/teleop was made from, or hosted: false where none could be hosted. An id whose entry here matches the research is not fetched again; name it on the command line to try again.",
  entries,
  fileOf,
  fetchOne: async (id, e) => {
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
    mkdirSync(dirname(fileOf(id)), { recursive: true });
    writeFileSync(fileOf(id), webp);
    return { entry: { src: `/images/teleop/${file(id)}.webp`, page: e.page, ...(await photoFacts(fileOf(id))) } };
  },
});
