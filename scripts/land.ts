// Writes src/data/land.json, the land outline the vendor map draws: the world at 1:110m and
// East Asia at 1:50m, as rings of [lon, lat]. The outline is Natural Earth (naturalearthdata.com,
// public domain). Run once; rerun only to change the detail or the inset's window.
//   npx tsx scripts/land.ts <ne_110m_land.geojson> <ne_50m_land.geojson>
// (both from https://github.com/nvkelso/natural-earth-vector/tree/master/geojson)
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const [world, detail] = process.argv.slice(2);
if (!world || !detail) throw new Error("usage: tsx scripts/land.ts <ne_110m_land.geojson> <ne_50m_land.geojson>");

type Ring = [number, number][];
const rings = (file: string): Ring[] =>
  (JSON.parse(readFileSync(file, "utf8")) as { features: { geometry: { type: string; coordinates: Ring[] | Ring[][] } }[] }).features.flatMap((f) =>
    f.geometry.type === "Polygon" ? [(f.geometry.coordinates as Ring[])[0]] : (f.geometry.coordinates as Ring[][]).map((p) => p[0]),
  );
const round = (ring: Ring, places: number): Ring => {
  const k = 10 ** places;
  const out: Ring = [];
  for (const [x, y] of ring) {
    const p: [number, number] = [Math.round(x * k) / k, Math.round(y * k) / k];
    if (!out.length || out.at(-1)![0] !== p[0] || out.at(-1)![1] !== p[1]) out.push(p);
  }
  return out;
};

// the inset's window, with a margin; a ring that crosses it keeps every point inside and one in
// twenty outside, so it still closes
export const EAST_ASIA = { west: 104, east: 134, north: 43, south: 19 };
const M = 3;
const inside = ([x, y]: [number, number]) => x >= EAST_ASIA.west - M && x <= EAST_ASIA.east + M && y >= EAST_ASIA.south - M && y <= EAST_ASIA.north + M;
const eastAsia = rings(detail)
  .filter((r) => r.some(inside))
  .map((r) => round(r.filter((p, i) => inside(p) || i % 20 === 0), 2))
  .filter((r) => r.length > 3);

const out = { world: rings(world).map((r) => round(r, 1)).filter((r) => r.length > 3), eastAsia };
writeFileSync(join(root, "src", "data", "land.json"), JSON.stringify(out));
console.log(`world ${out.world.length} rings, east asia ${out.eastAsia.length} rings`);
