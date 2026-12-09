// The map of a robot's supply chain (data/graph/<robot>.yaml): where it's built and where its
// named suppliers are. A facility's place is on its node; an org's place is on its node with the
// page that says it (place_source, docs/graph.md). A supplier is an org at the far end of a
// supplied_by or processed_by edge, so the maker, which only designs, isn't drawn as one. A
// point's grade is its edge's: filled where the maker says it, hollow where a filing shows it.
// The view is fitted to the points, not the world: a robot built and sourced in one region is
// drawn at that region's scale. The land is src/data/land.json (Natural Earth, public domain,
// scripts/land.ts): its East Asia rings when the view sits inside their window, else the world.
import land from "../data/land.json";
import { graphOf, type Grade } from "./graph";
import { places, type Place } from "./places";

type Ring = [number, number][];
/** the window land.json's East Asia rings are cut to (scripts/land.ts EAST_ASIA) */
const EAST_ASIA = { west: 104, east: 134, north: 43, south: 19 };

export type MapItem = {
  kind: "facility" | "org";
  /** the name as its source prints it */
  name: string;
  /** an org's name in Latin letters */
  gloss?: string;
  /** what's done there, or what it supplies */
  says: string;
  grade: Grade;
};
export type MapSite = {
  id: string;
  /** "Hangzhou, China" */
  place: string;
  x: number;
  y: number;
  /** the robot is built here */
  built: boolean;
  /** filled if any item here is the maker's statement */
  grade: Grade;
  items: MapItem[];
  label?: { x: number; y: number; anchor: "start" | "end" | "middle" };
};
export type SupplyMap = { w: number; h: number; land: string; sites: MapSite[]; links: { d: string; grade: Grade }[]; region: string };

const W = 600;
const H_FIT = 420;
/** past this many degrees of longitude a fitted view says little: draw the whole world instead */
const WORLD_AT = 150;
/** the whole world, as on the vendor map: 80°N to 58°S */
const WORLD = { west: -180, east: 180, north: 80, south: -58 };
/** the least a view spans, in degrees of latitude, so a single city still shows its coast */
const MIN_SPAN = 7;
/** padding around the points, as a share of their spread, and at least this many degrees */
const PAD = 0.18;
const PAD_MIN = 1.5;

const strongest = (a: Grade, b: Grade): Grade => (a === "stated" || b === "stated" ? "stated" : "documented");

export const supplyMap = (robotId: string): SupplyMap | null => {
  const g = graphOf(robotId);
  if (!g) return null;
  const node = new Map(g.nodes.map((n) => [n.id, n] as const));
  const gradeOf = (source: string): Grade => (g.sources[source]?.type === "filing" ? "documented" : "stated");

  // one point per facility the robot is made at, and per supplier with a sourced place
  type Point = MapItem & { place: Place; key: string; built: boolean };
  const points = new Map<string, Point>();
  for (const e of g.edges) {
    if (!e.to) continue;
    const n = node.get(e.to);
    if (!n?.place || !places[n.place]) continue;
    const isBuilt = e.relation === "made_at" && n.kind === "facility";
    const isSupply = (e.relation === "supplied_by" || e.relation === "processed_by") && n.kind === "org" && !!(n as { place_source?: unknown }).place_source;
    if (!isBuilt && !isSupply) continue;
    const had = points.get(n.id);
    const grade = gradeOf(e.source);
    const says = isBuilt ? (n.use ?? e.says) : e.says;
    if (had) {
      had.grade = strongest(had.grade, grade);
      if (!had.says.split("; ").includes(says)) had.says = `${had.says}; ${says}`;
      continue;
    }
    points.set(n.id, { kind: n.kind as "facility" | "org", name: n.name, gloss: n.gloss, says, grade, place: places[n.place], key: n.place, built: isBuilt });
  }
  if (!points.size) return null;

  // one site per city: the plant and the suppliers in it share a mark
  const byCity = new Map<number, Point[]>();
  for (const p of points.values()) byCity.set(p.place.geonames, [...(byCity.get(p.place.geonames) ?? []), p]);
  const cities = [...byCity.values()];

  // fit: the points' box, padded, grown to the minimum span and then to the frame's shape. The
  // projection is equirectangular, its longitude scaled by the cosine of the view's middle latitude.
  const lons = cities.map((c) => c[0].place.lon);
  const lats = cities.map((c) => c[0].place.lat);
  let [west, east, south, north] = [Math.min(...lons), Math.max(...lons), Math.min(...lats), Math.max(...lats)];
  const padLon = Math.max(PAD_MIN, (east - west) * PAD);
  const padLat = Math.max(PAD_MIN, (north - south) * PAD);
  [west, east, south, north] = [west - padLon, east + padLon, south - padLat, north + padLat];
  const midLat = (north + south) / 2;
  let k = Math.cos((midLat * Math.PI) / 180);
  let H = H_FIT;
  const spanLat = Math.max(MIN_SPAN, north - south, ((east - west) * k * H) / W);
  const spanLon = (spanLat * W) / (H * k);
  if (spanLon > WORLD_AT || spanLat > 70) {
    ({ west, east, north, south } = WORLD);
    k = 1;
    H = Math.round(((north - south) * W) / (east - west));
  } else {
    const [cLon, cLat] = [(west + east) / 2, midLat];
    [west, east, south, north] = [cLon - spanLon / 2, cLon + spanLon / 2, cLat - spanLat / 2, cLat + spanLat / 2];
  }
  const scale = H / (north - south);
  const proj = (lon: number, lat: number): [number, number] => [(lon - west) * k * scale, (north - lat) * scale];

  const inEastAsia = west >= EAST_ASIA.west && east <= EAST_ASIA.east && south >= EAST_ASIA.south && north <= EAST_ASIA.north;
  const rings = (inEastAsia ? land.eastAsia : land.world) as Ring[];
  // only the rings whose box overlaps the view, so the page carries little path (a box, not a
  // vertex, as a continent's vertices are all on its coast)
  const near = (r: Ring) => {
    const xs = r.map((p) => p[0]);
    const ys = r.map((p) => p[1]);
    return Math.min(...xs) < east && Math.max(...xs) > west && Math.min(...ys) < north && Math.max(...ys) > south;
  };
  const landPath = rings
    .filter(near)
    .map((r) => `M${r.map(([x, y]) => proj(x, y).map((n) => n.toFixed(1)).join(" ")).join("L")}Z`)
    .join("");

  // the build site first, then the suppliers' cities by name
  const sites: MapSite[] = cities.map((ps) => {
    const [x, y] = proj(ps[0].place.lon, ps[0].place.lat);
    const built = ps.some((p) => p.built);
    return {
      id: `site-${ps[0].place.geonames}`,
      place: `${ps[0].place.name}, ${ps[0].place.country}`,
      x,
      y,
      built,
      // where it's built, the mark is the plant's own grade, whatever a supplier in town has
      grade: (built ? ps.filter((p) => p.built) : ps).map((p) => p.grade).reduce(strongest),
      // the plant first, then suppliers by name
      items: ps.sort((a, b) => Number(b.built) - Number(a.built) || (a.gloss ?? a.name).localeCompare(b.gloss ?? b.name)).map(({ kind, name, gloss, says, grade }) => ({ kind, name, gloss, says, grade })),
    };
  }).sort((a, b) => Number(b.built) - Number(a.built) || a.place.localeCompare(b.place));

  // a line from each supplier's city to where the robot is built
  const home = sites.find((s) => s.built);
  const links = home
    ? sites.filter((s) => s !== home).map((s) => ({ d: `M${s.x.toFixed(1)} ${s.y.toFixed(1)}L${home.x.toFixed(1)} ${home.y.toFixed(1)}`, grade: s.grade }))
    : [];

  // name each city on the map where there's room: right, left, above, below; the build site
  // first, then the others west to east. A city with no room is named in the list beside.
  type Box = { x0: number; x1: number; y0: number; y1: number };
  const hits = (a: Box, b: Box) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  const R = 6;
  const taken: Box[] = sites.map((s) => ({ x0: s.x - R, x1: s.x + R, y0: s.y - R, y1: s.y + R }));
  const order = [...sites].sort((a, b) => Number(b.built) - Number(a.built) || a.x - b.x);
  for (const s of order) {
    const text = s.place.split(",")[0];
    const w = text.length * 7.4 + 2;
    const tries: [Box, MapSite["label"]][] = [
      [{ x0: s.x + R + 3, x1: s.x + R + 3 + w, y0: s.y - 8, y1: s.y + 8 }, { x: s.x + R + 4, y: s.y + 4, anchor: "start" }],
      [{ x0: s.x - R - 3 - w, x1: s.x - R - 3, y0: s.y - 8, y1: s.y + 8 }, { x: s.x - R - 4, y: s.y + 4, anchor: "end" }],
      [{ x0: s.x - w / 2, x1: s.x + w / 2, y0: s.y - R - 18, y1: s.y - R - 2 }, { x: s.x, y: s.y - R - 6, anchor: "middle" }],
      [{ x0: s.x - w / 2, x1: s.x + w / 2, y0: s.y + R + 2, y1: s.y + R + 18 }, { x: s.x, y: s.y + R + 14, anchor: "middle" }],
    ];
    const own = (t: Box) => t.x0 === s.x - R && t.y0 === s.y - R;
    for (const [box, label] of tries) {
      if (box.x0 < 4 || box.x1 > W - 4 || box.y0 < 4 || box.y1 > H - 4) continue;
      if (taken.some((t) => !own(t) && hits(t, box))) continue;
      taken.push(box);
      s.label = label;
      break;
    }
  }

  const region = inEastAsia ? "East Asia" : k === 1 && west === WORLD.west ? "the world" : "the region";
  return { w: W, h: H, land: landPath, sites, links, region };
};
