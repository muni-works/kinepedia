// The whole humanoid supply chain on one map (/supply-map/): every place on record across the
// robots' graphs (data/graph). A place is where a robot is built (a facility at the end of a
// made_at edge) or a supplier's city (an org at the far end of a supplied_by or processed_by edge
// that carries a sourced place, docs/graph.md): the same rule as one robot's map, lib/supplymap.
// Nothing is added here: a supplier with no place on its graph node isn't drawn, even when its
// vendor record has a headquarters, as the graph is where the place's source is.
//
// MERGE NOTE: `supplyLinks()` is a small cross-graph loader written for this map alone. If
// src/lib/suppliers.ts (the supplier index) exports a cross-graph supplier list by the time this
// lands, build `supplyLinks()` on top of it rather than reading the graphs twice.
import land from "../data/land.json";
import { robotRecords } from "./data";
import { graphOf, type Grade } from "./graph";
import { places, type Place } from "./places";
import { robots } from "./robots";
import { robotHref } from "./routes";
import { t } from "./i18n";

export type RobotRef = { id: string; name: string; href: string };
/** one robot's tie to one place: built there, or supplied from an org there */
export type SupplyLink = {
  robot: RobotRef;
  /** the graph node: a facility (built) or an org (supplier) */
  node: string;
  /** the same org across graphs: its place source's page, which names the company (two graphs
   * may name it apart, as BrainCo and 浙江强脑科技有限公司); a plant's node id */
  org: string;
  built: boolean;
  /** the name as its source prints it */
  name: string;
  /** an org's name in Latin letters */
  gloss?: string;
  /** what's done there, or what it supplies */
  says: string;
  grade: Grade;
  place: Place;
};

const strongest = (a: Grade, b: Grade): Grade => (a === "stated" || b === "stated" ? "stated" : "documented");

const robotRef = (id: string): RobotRef => {
  const r = robots.find((x) => x.record?.id === id);
  const rec = robotRecords.find((x) => x.id === id)!;
  const name = r?.name ?? rec.model;
  const maker = rec.vendor.split(/[\s(]/)[0];
  return { id, name: name.toLowerCase().startsWith(maker.toLowerCase()) ? name : `${maker} ${name}`, href: r ? robotHref(r.slug) : "" };
};

/** every robot's ties to a place on record, one per robot, node and role */
export const supplyLinks = (): SupplyLink[] =>
  robotRecords.flatMap((rec) => {
    const g = graphOf(rec.id);
    if (!g) return [];
    const node = new Map(g.nodes.map((n) => [n.id, n] as const));
    const gradeOf = (source: string): Grade => (g.sources[source]?.type === "filing" ? "documented" : "stated");
    const robot = robotRef(rec.id);
    const out = new Map<string, SupplyLink>();
    for (const e of g.edges) {
      const n = e.to ? node.get(e.to) : undefined;
      if (!n?.place || !places[n.place]) continue;
      const built = e.relation === "made_at" && n.kind === "facility";
      const supply = (e.relation === "supplied_by" || e.relation === "processed_by") && n.kind === "org" && !!(n as { place_source?: unknown }).place_source;
      if (!built && !supply) continue;
      const key = `${n.id}:${built}`;
      const says = built ? (n.use ?? e.says) : e.says;
      const had = out.get(key);
      if (had) {
        had.grade = strongest(had.grade, gradeOf(e.source));
        if (!had.says.split("; ").includes(says)) had.says = `${had.says}; ${says}`;
        continue;
      }
      const org = built ? `${g.robot}:${n.id}` : ((n as { place_source?: { url?: string } }).place_source?.url ?? n.id);
      out.set(key, { robot, node: n.id, org, built, name: n.name, gloss: n.gloss, says, grade: gradeOf(e.source), place: places[n.place] });
    }
    return [...out.values()];
  });

/** a robot built in the city, or a supplier there and the robots it serves */
/** one robot's tie to a plant or supplier, with its own grade and what its graph says */
export type EntryRobot = RobotRef & { grade: Grade; says: string };
/** a plant in the city, or a supplier there, and the robots tied to it, each graded on its own:
 * one robot's maker statement doesn't vouch for another robot's tie to the same supplier */
export type CityEntry = { built: boolean; name: string; gloss?: string; /** other names the graphs give it */ aka: string[]; grade: Grade; robots: EntryRobot[] };
export type City = {
  id: string;
  name: string;
  country: string;
  lon: number;
  lat: number;
  /** the robots that draw on the city: built there or supplied from there */
  robots: RobotRef[];
  built: boolean;
  /** filled if anything here is the maker's statement */
  grade: Grade;
  entries: CityEntry[];
};

export const supplyCities = (): City[] => {
  const byCity = new Map<number, SupplyLink[]>();
  for (const l of supplyLinks()) byCity.set(l.place.geonames, [...(byCity.get(l.place.geonames) ?? []), l]);
  return [...byCity.values()]
    .map((ls) => {
      const p = ls[0].place;
      // one entry per plant or supplier (by name: two graphs may name the same org apart)
      const entries = new Map<string, CityEntry>();
      for (const l of ls) {
        const key = l.built ? `built:${l.name}` : l.org;
        const e = entries.get(key) ?? { built: l.built, name: l.name, gloss: l.gloss, aka: [], grade: l.grade, robots: [] };
        for (const n of [l.gloss ?? l.name]) if (n !== (e.gloss ?? e.name) && !e.aka.includes(n)) e.aka.push(n);
        e.grade = strongest(e.grade, l.grade);
        const had = e.robots.find((r) => r.id === l.robot.id);
        if (had) {
          had.grade = strongest(had.grade, l.grade);
          if (!had.says.split("; ").includes(l.says)) had.says = `${had.says}; ${l.says}`;
        } else e.robots.push({ ...l.robot, grade: l.grade, says: l.says });
        entries.set(key, e);
      }
      const all = [...entries.values()];
      for (const e of all) e.robots.sort((a, b) => a.name.localeCompare(b.name));
      const robotsHere = new Map(ls.map((l) => [l.robot.id, l.robot] as const));
      return {
        id: `city-${p.geonames}`,
        name: p.name,
        country: p.country,
        lon: p.lon,
        lat: p.lat,
        robots: [...robotsHere.values()].sort((a, b) => a.name.localeCompare(b.name)),
        built: all.some((e) => e.built),
        // where a robot is built, the mark is the plant's own grade, whatever a supplier in town has
        grade: (all.some((e) => e.built) ? all.filter((e) => e.built) : all).map((e) => e.grade).reduce(strongest),
        // plants first, then suppliers by how many robots they serve, then name
        entries: all.sort((a, b) => Number(b.built) - Number(a.built) || b.robots.length - a.robots.length || (a.gloss ?? a.name).localeCompare(b.gloss ?? b.name)),
      };
    })
    .sort((a, b) => b.robots.length - a.robots.length || a.name.localeCompare(b.name));
};

// ---- drawing ----
type Ring = [number, number][];
type Box = { west: number; east: number; north: number; south: number };
/** the window land.json's East Asia rings are cut to (scripts/land.ts EAST_ASIA) */
const EAST_ASIA: Box = { west: 104, east: 134, north: 43, south: 19 };

export type Mark = {
  /** the cities this mark stands for: one, or more where they'd sit on top of each other */
  cities: string[];
  x: number;
  y: number;
  r: number;
  built: boolean;
  grade: Grade;
  label: string;
  /** robots that draw on the mark's cities */
  n: number;
  text?: { x: number; y: number; anchor: "start" | "end" };
};
export type MapView = { w: number; h: number; land: string; marks: Mark[]; box: Box; inset?: { x: number; y: number; w: number; h: number } };

/** a mark's size by how many robots draw on it */
const radius = (n: number) => Math.min(13, 3.5 + 2.6 * Math.sqrt(n));

const inBox = (c: City, b: Box) => c.lon >= b.west && c.lon <= b.east && c.lat >= b.south && c.lat <= b.north;

/** `merge`: the cities in this box share one mark, named `label` (the detail's window, on the world) */
const view = (cities: City[], box: Box, w: number, rings: Ring[], k: number, gap: number, merge?: { box: Box; label: string }): MapView => {
  const scale = w / ((box.east - box.west) * k);
  const h = Math.round((box.north - box.south) * scale);
  const proj = (lon: number, lat: number): [number, number] => [(lon - box.west) * k * scale, (box.north - lat) * scale];
  const near = (r: Ring) => {
    const xs = r.map((p) => p[0]);
    const ys = r.map((p) => p[1]);
    return Math.min(...xs) < box.east && Math.max(...xs) > box.west && Math.min(...ys) < box.north && Math.max(...ys) > box.south;
  };
  const landPath = rings
    .filter(near)
    .map((r) => `M${r.map(([x, y]) => proj(x, y).map((n) => n.toFixed(1)).join(" ")).join("L")}Z`)
    .join("");

  // cities closer than `gap` px share a mark, the bigger city first, so one never hides another
  const inside = cities.filter((c) => inBox(c, box));
  const groups: { at: [number, number]; cs: City[]; label?: string }[] = [];
  if (merge) {
    const cs = inside.filter((c) => inBox(c, merge.box));
    // at the middle of its cities, weighted by how many robots each serves
    const n = cs.reduce((t, c) => t + c.robots.length, 0);
    if (cs.length) groups.push({ at: proj(cs.reduce((t, c) => t + c.lon * c.robots.length, 0) / n, cs.reduce((t, c) => t + c.lat * c.robots.length, 0) / n), cs, label: merge.label });
  }
  for (const c of inside) {
    if (merge && inBox(c, merge.box)) continue;
    const at = proj(c.lon, c.lat);
    const g = groups.find((g) => Math.hypot(g.at[0] - at[0], g.at[1] - at[1]) < gap);
    if (g) g.cs.push(c);
    else groups.push({ at, cs: [c] });
  }
  const marks: Mark[] = groups.map(({ at, cs, label }) => {
    const n = new Set(cs.flatMap((c) => c.robots.map((r) => r.id))).size;
    const names = cs.map((c) => c.name);
    return {
      cities: cs.map((c) => c.id),
      x: at[0],
      y: at[1],
      r: radius(n),
      built: cs.some((c) => c.built),
      grade: (cs.some((c) => c.built) ? cs.filter((c) => c.built) : cs).map((c) => c.grade).reduce(strongest),
      label: label ?? (names.length > 2 ? `${names[0]} +${names.length - 1}` : names.join(" · ")),
      n,
    };
  });

  // name each mark to the right, else the left, biggest first, where nothing is in the way
  type B = { x0: number; x1: number; y0: number; y1: number };
  const hits = (a: B, b: B) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  const own = marks.map((m) => ({ x0: m.x - m.r, x1: m.x + m.r, y0: m.y - m.r, y1: m.y + m.r }));
  const taken: B[] = [...own];
  for (const [i, m] of [...marks.entries()].sort((a, b) => b[1].n - a[1].n)) {
    const tw = m.label.length * 6.6 + 2;
    for (const side of ["start", "end"] as const) {
      const x = side === "start" ? m.x + m.r + 4 : m.x - m.r - 4;
      const b = { x0: side === "start" ? x : x - tw, x1: side === "start" ? x + tw : x, y0: m.y - 7, y1: m.y + 7 };
      if (b.x0 < 2 || b.x1 > w - 2 || b.y0 < 2 || b.y1 > h - 2) continue;
      if (taken.some((t) => t !== own[i] && hits(t, b))) continue;
      taken.push(b);
      m.text = { x, y: m.y + 4, anchor: side };
      break;
    }
  }
  return { w, h, land: landPath, marks, box };
};

export type SupplyWorld = {
  cities: City[];
  world: MapView;
  /** East China, where most of it is; absent if nothing on record is there */
  detail?: MapView;
  countries: string[];
  robots: RobotRef[];
  /** robots with a supply chain graph, placed or not */
  graphs: number;
};

export const supplyWorld = (): SupplyWorld => {
  const cities = supplyCities();
  // the detail: the East Asia cities' box, padded, kept inside the land's East Asia window
  const east = cities.filter((c) => inBox(c, EAST_ASIA));
  const pad = 2.5;
  const b: Box | undefined = east.length
    ? {
        west: Math.max(EAST_ASIA.west, Math.min(...east.map((c) => c.lon)) - pad - 1),
        east: Math.min(EAST_ASIA.east, Math.max(...east.map((c) => c.lon)) + pad + 1),
        north: Math.min(EAST_ASIA.north, Math.max(...east.map((c) => c.lat)) + pad),
        south: Math.max(EAST_ASIA.south, Math.min(...east.map((c) => c.lat)) - pad),
      }
    : undefined;
  const detail = b && view(cities, b, 340, land.eastAsia as Ring[], Math.cos((((b.north + b.south) / 2) * Math.PI) / 180), 16);

  // the world, cropped to the latitudes on record with room around them; the detail's cities
  // are one mark there, inside the detail's window
  const lats = cities.map((c) => c.lat);
  const north = Math.min(80, Math.ceil((Math.max(...lats, 50) + 14) / 5) * 5);
  const south = Math.max(-58, Math.floor((Math.min(...lats, 10) - 14) / 5) * 5);
  const world = view(cities, { west: -180, east: 180, north, south }, 720, land.world as Ring[], 1, 14, b && { box: b, label: t("East China") });
  if (b) world.inset = { x: (b.west + 180) * 2, y: (north - b.north) * 2, w: (b.east - b.west) * 2, h: (b.north - b.south) * 2 };

  const robotsOn = new Map(cities.flatMap((c) => c.robots).map((r) => [r.id, r] as const));
  return {
    cities,
    world,
    detail,
    countries: [...new Set(cities.map((c) => c.country))].sort(),
    robots: [...robotsOn.values()].sort((a, b) => a.name.localeCompare(b.name)),
    graphs: robotRecords.filter((r) => graphOf(r.id)).length,
  };
};
