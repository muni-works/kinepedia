// Verifies research/images.json, hosts a copy of each photo and writes src/data/images.json.
//
// An image is kept only if its file name appears in its page's HTML (or the page is marked
// as checked in a browser) and it downloads as an image. Every photo gets the same studio
// framing: background trimmed, product scaled to fill 80% of a white 1200 px square, centred.
// Each is saved as public/images/<vendor>/<model>.webp.
//
// Runs are incremental (research/hosted.mjs): only new or edited research, missing files and
// named ids are fetched, through the project's fetcher (scripts/fetch/fetcher.mjs, honest user
// agent, robots.txt obeyed). A failed fetch keeps the photo already hosted.
//
// Run: node research/images.mjs [id ...] [--dry-run]     e.g. node research/images.mjs hebi/t5-4
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { createRequire } from "node:module";
import { get, getBytes } from "../scripts/fetch/fetcher.mjs";
import { runHosted } from "./hosted.mjs";

const repo = join(dirname(new URL(import.meta.url).pathname), "..");
const sharp = createRequire(join(repo, "package.json"))("sharp");
const { images } = JSON.parse(readFileSync(join(repo, "research/images.json"), "utf8"));
const safe = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
// the file name without a CDN size suffix, so a page listing another size of the same photo counts
const stem = (url) => safe(new URL(url).pathname.split("/").pop()).replace(/\.\w+$/, "").replace(/(_\d+x\d*|-\d+x\d+)$/, "");

// flatten onto white (the site multiplies photos into the paper, so white disappears),
// trim the near-white margin, then fit the product into the same box on every square
const SIDE = 1200;
const FILL = 0.8;
const studio = async (bytes) => {
  const flat = await sharp(bytes).flatten({ background: "#ffffff" }).toBuffer();
  const trimmed = await sharp(flat).trim({ background: "#ffffff", threshold: 28 }).toBuffer();
  const box = Math.round(SIDE * FILL);
  const fitted = await sharp(trimmed).resize(box, box, { fit: "inside" }).toBuffer({ resolveWithObject: true });
  const { width, height } = fitted.info;
  const left = Math.floor((SIDE - width) / 2);
  const top = Math.floor((SIDE - height) / 2);
  return sharp(fitted.data)
    .extend({ left, right: SIDE - width - left, top, bottom: SIDE - height - top, background: "#ffffff" })
    .webp({ quality: 82 })
    .toBuffer();
};

const html = async (url) => {
  const r = await get(url);
  return r.ok ? safe(r.body.replace(/\\\//g, "/")) : "";
};
const fileOf = (id) => join(repo, "public/images", `${id}.webp`);

await runHosted({
  label: "images",
  outFile: join(repo, "src/data/images.json"),
  manifestFile: join(repo, "research/images-hosted.json"),
  about:
    "Written by research/images.mjs: the research/images.json entry each hosted photo in public/images was made from. An id whose entry here matches the research is not fetched again; delete an id here (or name it on the command line) to re-fetch it.",
  entries: Object.entries(images).map(([id, source]) => ({ id, source })),
  fileOf,
  fetchOne: async (id, e) => {
    if (!e.rendered && !(await html(e.page)).includes(stem(e.image))) return { fail: "not on page" };
    const res = await getBytes(e.image);
    if (!res.ok || !res.type.startsWith("image/"))
      return { fail: `image ${res.status || res.skipped}${res.ok ? ` (${res.type})` : ""}` };
    const webp = await studio(res.bytes);
    mkdirSync(dirname(fileOf(id)), { recursive: true });
    writeFileSync(fileOf(id), webp);
    return { entry: { src: `/images/${id}.webp`, page: e.page, ...(e.shows && { shows: e.shows }) } };
  },
});
