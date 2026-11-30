// Verifies research/images.json, hosts a copy of each photo and writes src/data/images.json.
//
// An image is kept only if its file name appears in its page's HTML (or the page is marked
// as checked in a browser) and it downloads as an image. Every photo gets the same studio
// framing: background trimmed, product scaled to fill 80% of a white 1200 px square, centred.
// Each is saved as public/images/<vendor>/<model>.webp.
//
// Run: node research/images.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { createRequire } from "node:module";

const repo = join(dirname(new URL(import.meta.url).pathname), "..");
const sharp = createRequire(join(repo, "package.json"))("sharp");
const { images } = JSON.parse(readFileSync(join(repo, "research/images.json"), "utf8"));
const UA = { "user-agent": "Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/130 Safari/537.36" };
// retried with a pause: some stores drop connections when asked for several pages in a row
const get = async (url, headers = {}, tries = 4) => {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { headers: { ...UA, ...headers }, signal: AbortSignal.timeout(30000) });
      if (res.ok || i >= tries) return res;
      await res.body?.cancel();
    } catch (err) {
      if (i >= tries) throw err;
    }
    await new Promise((r) => setTimeout(r, 3000 * i));
  }
};
const safe = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
// the file name without a CDN size suffix, so a page listing another size of the same photo counts
const stem = (url) => safe(new URL(url).pathname.split("/").pop()).replace(/\.\w+$/, "").replace(/(_\d+x\d*|-\d+x\d+)$/, "");

// flatten onto white (the site multiplies photos into the paper, so white disappears),
// trim the near-white margin, then fit the product into the same box on every square
const SIDE = 1200;
const FILL = 0.8;
const studio = async (bytes, path) => {
  const flat = await sharp(bytes).flatten({ background: "#ffffff" }).toBuffer();
  const trimmed = await sharp(flat).trim({ background: "#ffffff", threshold: 28 }).toBuffer();
  const box = Math.round(SIDE * FILL);
  const fitted = await sharp(trimmed).resize(box, box, { fit: "inside" }).toBuffer({ resolveWithObject: true });
  const { width, height } = fitted.info;
  const left = Math.floor((SIDE - width) / 2);
  const top = Math.floor((SIDE - height) / 2);
  await sharp(fitted.data)
    .extend({ left, right: SIDE - width - left, top, bottom: SIDE - height - top, background: "#ffffff" })
    .webp({ quality: 82 })
    .toFile(path);
};

const pages = new Map();
const page = (url) => {
  if (!pages.has(url)) pages.set(url, get(url).then((r) => (r.ok ? r.text() : "")).then((h) => safe(h.replace(/\\\//g, "/"))).catch(() => ""));
  return pages.get(url);
};

const out = {};
let failed = 0;
for (const [id, e] of Object.entries(images)) {
  const onPage = e.rendered || (await page(e.page)).includes(stem(e.image));
  const res = await get(e.image, { referer: e.page }).catch(() => null);
  const isImage = !!res?.ok && (res.headers.get("content-type") ?? "").startsWith("image/");
  const bytes = isImage ? Buffer.from(await res.arrayBuffer()) : null;
  if (!isImage) await res?.body?.cancel();
  if (!onPage || !bytes) {
    failed++;
    console.log(`drop ${id}: ${!onPage ? "not on page" : `image ${res?.status ?? "unreachable"}`}`);
    continue;
  }
  const file = `images/${id}.webp`;
  mkdirSync(join(repo, "public", dirname(file)), { recursive: true });
  await studio(bytes, join(repo, "public", file));
  out[id] = { src: `/${file}`, page: e.page, ...(e.shows && { shows: e.shows }) };
}
writeFileSync(join(repo, "src/data/images.json"), JSON.stringify(out, null, 2) + "\n");
console.log(`${Object.keys(out).length} images kept, ${failed} dropped`);
