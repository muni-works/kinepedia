// What the site needs to know to frame a hosted photo cleanly: its size, and what is at its edges.
//
//   top, bottom   the mean colour of the photo's top and bottom edge
//   side          the mean colour of its side edges at the top, middle and bottom
//   studio        its edges are even (a plain or smoothly graded backdrop): the photo can sit whole
//                 in a frame of any shape, on a backdrop graded between those two colours, and the
//                 bands beside it won't show. Otherwise it is a scene, and fills its frame instead.
//
// Run on its own to refresh src/data/robot-images.json from the hosted files:
//   node research/photo-facts.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { createRequire } from "node:module";

const repo = join(dirname(new URL(import.meta.url).pathname), "..");
const sharp = createRequire(join(repo, "package.json"))("sharp");
const hex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;

export const photoFacts = async (file) => {
  // read at a small size: edges and proportions are all that is measured
  const { width: w, height: h } = await sharp(file).metadata();
  const { data, info } = await sharp(file).removeAlpha().resize(200, 200, { fit: "inside" }).raw().toBuffer({ resolveWithObject: true });
  const [W, H] = [info.width, info.height];
  /** the mean colour of a strip and how much it varies (largest channel standard deviation) */
  const strip = (x0, y0, x1, y1) => {
    const sum = [0, 0, 0];
    const sq = [0, 0, 0];
    let n = 0;
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++, n++)
        for (let c = 0; c < 3; c++) {
          const v = data[(y * W + x) * 3 + c];
          sum[c] += v;
          sq[c] += v * v;
        }
    const mean = sum.map((v) => v / n);
    return { mean, spread: Math.max(...mean.map((m, c) => Math.sqrt(Math.max(0, sq[c] / n - m * m)))) };
  };
  const t = Math.max(2, Math.round(H * 0.04));
  const e = Math.max(2, Math.round(W * 0.04));
  const top = strip(0, 0, W, t);
  const bottom = strip(0, H - t, W, H);
  // the sides are read in thirds, so a backdrop that grades from top to bottom still counts as even
  const sides = [0, W - e].flatMap((x) => [0, 1, 2].map((i) => strip(x, Math.floor((H * i) / 3), x + e, Math.floor((H * (i + 1)) / 3))));
  const EVEN = 12;
  const studio = top.spread < EVEN && bottom.spread < EVEN && sides.every((x) => x.spread < EVEN * 1.8);
  // the two sides together, at three heights: the backdrop for the space beside a tall photo
  const side = [0, 1, 2].map((i) => hex(sides[i].mean.map((v, c) => (v + sides[i + 3].mean[c]) / 2)));
  return { w, h, top: hex(top.mean), bottom: hex(bottom.mean), side, studio };
};

if (import.meta.url === `file://${process.argv[1]}`) {
  const path = join(repo, "src/data/robot-images.json");
  const data = JSON.parse(readFileSync(path, "utf8"));
  for (const v of Object.values(data)) Object.assign(v, await photoFacts(join(repo, "public", v.src)));
  writeFileSync(path, JSON.stringify(data, null, 2) + "\n");
  const all = Object.values(data);
  console.log(`${all.length} photos: ${all.filter((v) => v.studio).length} studio, ${all.filter((v) => !v.studio).length} scenes`);
}
