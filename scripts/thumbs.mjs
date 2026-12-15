// Small copies of every hosted picture for table rows: public/thumbs/<path>.webp is
// public/images/<path> fitted inside 112 px square (twice kit/Thumb's largest frame). The alert emails
// get their own: public/thumbs/_mail/<path>.jpg, a MAIL px square JPEG (Outlook shows no WebP), the
// picture whole in the middle on its own corner colour, as the site sets a photo on its edges. Run
// before dev and build; only missing or older thumbnails are made, and ones whose picture is gone are
// removed. public/thumbs is not committed.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const SRC = path.resolve("public/images");
const OUT = path.resolve("public/thumbs");
const IMAGE = /\.(webp|png|jpe?g)$/i;
const SIZE = 112;
const MAIL = 96;
const MAIL_OUT = path.join(OUT, "_mail");
// a change of size remakes them all
const STAMP = path.join(OUT, ".size");
const STAMPED = `${SIZE} ${MAIL}`;
if (fs.existsSync(OUT) && (!fs.existsSync(STAMP) || fs.readFileSync(STAMP, "utf8") !== STAMPED)) fs.rmSync(OUT, { recursive: true });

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
  const mail = path.join(MAIL_OUT, path.relative(SRC, f)).replace(IMAGE, ".jpg");
  want.add(out);
  want.add(mail);
  const fresh = (o) => fs.existsSync(o) && fs.statSync(o).mtimeMs >= fs.statSync(f).mtimeMs;
  if (!fresh(out)) {
    fs.mkdirSync(path.dirname(out), { recursive: true });
    await sharp(f).resize(SIZE, SIZE, { fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toFile(out);
    made++;
  }
  if (!fresh(mail)) {
    fs.mkdirSync(path.dirname(mail), { recursive: true });
    // fitted inside, on white where it's see-through, then padded square in its top-left pixel's colour
    const { data, info } = await sharp(f).flatten({ background: "#ffffff" }).resize(MAIL, MAIL, { fit: "inside" }).raw().toBuffer({ resolveWithObject: true });
    const [r, g, b] = data;
    const x = MAIL - info.width;
    const y = MAIL - info.height;
    await sharp(data, { raw: info })
      .extend({ left: x >> 1, right: x - (x >> 1), top: y >> 1, bottom: y - (y >> 1), background: { r, g, b } })
      .jpeg({ quality: 78, mozjpeg: true })
      .toFile(mail);
    made++;
  }
}
let gone = 0;
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(STAMP, STAMPED);
for (const f of walk(OUT)) if (f !== STAMP && !want.has(f)) (fs.rmSync(f), gone++);
console.log(`thumbs: ${made} made, ${gone} removed, ${want.size} in all`);
