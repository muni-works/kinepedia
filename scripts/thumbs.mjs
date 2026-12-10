// Small copies of every hosted picture for table rows: public/thumbs/<path>.webp is
// public/images/<path> fitted inside 112 px square (twice kit/Thumb's largest frame). Run before dev and
// build; only missing or older thumbnails are made, and ones whose picture is gone are removed.
// public/thumbs is not committed.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const SRC = path.resolve("public/images");
const OUT = path.resolve("public/thumbs");
const IMAGE = /\.(webp|png|jpe?g)$/i;
const SIZE = 112;
// a change of size remakes them all
const STAMP = path.join(OUT, ".size");
if (fs.existsSync(OUT) && (!fs.existsSync(STAMP) || fs.readFileSync(STAMP, "utf8") !== String(SIZE))) fs.rmSync(OUT, { recursive: true });

const walk = (dir) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const p = path.join(dir, e.name);
        return e.isDirectory() ? walk(p) : [p];
      })
    : [];

const want = new Set();
let made = 0;
for (const f of walk(SRC).filter((f) => IMAGE.test(f))) {
  const out = path.join(OUT, path.relative(SRC, f)).replace(IMAGE, ".webp");
  want.add(out);
  if (fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(f).mtimeMs) continue;
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await sharp(f).resize(SIZE, SIZE, { fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toFile(out);
  made++;
}
let gone = 0;
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(STAMP, String(SIZE));
for (const f of walk(OUT)) if (f !== STAMP && !want.has(f)) (fs.rmSync(f), gone++);
console.log(`thumbs: ${made} made, ${gone} removed, ${want.size} in all`);
