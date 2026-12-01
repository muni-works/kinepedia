// Verifies research/raw-robot-images/*.json, hosts a copy of each robot photo and writes
// src/data/robot-images.json.
//
// A photo is kept only if its file name appears in its page's HTML (GitHub repo pages are read
// as their raw README) and it downloads as an image. Each is saved as
// public/images/robots/<slug>.webp, at most 1600 px wide, keeping its own framing (robot photos
// aren't studio shots, so they aren't trimmed or padded).
//
// Run: node research/robot-images.mjs
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { createRequire } from "node:module";
import { fetchable } from "./verify.mjs";
import { photoFacts } from "./photo-facts.mjs";

const repo = join(dirname(new URL(import.meta.url).pathname), "..");
const sharp = createRequire(join(repo, "package.json"))("sharp");
const dir = join(repo, "research/raw-robot-images");
const entries = readdirSync(dir)
  .filter((f) => f.endsWith(".json"))
  .flatMap((f) => JSON.parse(readFileSync(join(dir, f), "utf8")).images);
const UA = { "user-agent": "Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/130 Safari/537.36" };
const get = async (url, headers = {}, tries = 3) => {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { headers: { ...UA, ...headers }, redirect: "follow", signal: AbortSignal.timeout(30000) });
      if (res.ok || i >= tries) return res;
      await res.body?.cancel();
    } catch (err) {
      if (i >= tries) throw err;
    }
    await new Promise((r) => setTimeout(r, 2500 * i));
  }
};
const safe = (s) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};
const stem = (url) => safe(new URL(url).pathname.split("/").pop()).replace(/\.\w+$/, "");

const out = {};
let dropped = 0;
mkdirSync(join(repo, "public/images/robots"), { recursive: true });
for (const e of entries) {
  const html = await get(fetchable(e.page)).then((r) => (r.ok ? r.text() : "")).catch(() => "");
  const onPage = safe(html.replace(/\\\//g, "/")).includes(stem(e.image));
  const res = await get(e.image, { referer: e.page }).catch(() => null);
  const isImage = !!res?.ok && (res.headers.get("content-type") ?? "").startsWith("image/");
  if (!onPage || !isImage) {
    dropped++;
    console.log(`drop ${e.slug}: ${!onPage ? "not on page" : `image ${res?.status ?? "unreachable"}`}`);
    await res?.body?.cancel();
    continue;
  }
  const file = `images/robots/${e.slug}.webp`;
  await sharp(Buffer.from(await res.arrayBuffer()))
    .flatten({ background: "#ffffff" })
    .resize(1600, 1200, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(join(repo, "public", file));
  // research notes stay in research/raw-robot-images; the site only needs the photo and its credit
  out[e.slug] = { src: `/${file}`, page: e.page, ...(await photoFacts(join(repo, "public", file))) };
}
writeFileSync(join(repo, "src/data/robot-images.json"), JSON.stringify(out, null, 2) + "\n");
console.log(`${Object.keys(out).length} robot photos kept, ${dropped} dropped`);
