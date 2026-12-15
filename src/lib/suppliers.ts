// Every supplier across the robots' supply-chain graphs (data/graph, read through lib/graph): one
// entry per company, with each robot and part it supplies, the grade of each line and its source.
// A supplier is an org a graph names as designing, supplying or processing a part, an org that
// `supplies` the maker with no part named, the maker of an on-board part a component names (its
// part record's `maker`: NVIDIA, Livox), or the vendor of the robot's joint actuators: the same
// names the supply-chain figure draws. A robot's own maker is never its own supplier.
//
// The same company is named in several graphs. Mentions are joined only on an exact key: the
// vendor slug, or the name or gloss with case, spaces and punctuation ignored (a vendor's name
// joins its slug). Anything looser is a hand-written alias below, with what shows it is one
// company. Two names that only look alike are kept apart: 北京因时机器人科技有限公司 (Unitree's
// filing) is not joined to Inspire, since no source prints that legal name for it.
import { graphOf, type Grade, type GraphEdge, type GraphNode } from "./graph";
import { actuators as actuatorRecords, robotRecords, shortVendor, vendorSlug, vendors, type RobotPart, type RobotRecord } from "./data";
import { partById } from "./parts";
import { places } from "./places";
import { robots } from "./robots";
import { actuatorHref, partHref, robotHref, slugify } from "./routes";

export type Category = "joints" | "power" | "computing" | "sensing" | "body" | "other";
export const CATEGORIES: { key: Category; label: string }[] = [
  { key: "joints", label: "Joints" },
  { key: "power", label: "Power" },
  { key: "computing", label: "Computing" },
  { key: "sensing", label: "Sensing" },
  { key: "body", label: "Body" },
  { key: "other", label: "Part not named" },
];

/** one thing a supplier is said to supply to one robot */
export type Supply = {
  /** the robot's record id ("unitree/g1") */
  robot: string;
  robotName: string;
  robotHref: string;
  /** the part, as the robot's page names it; absent when the source names none */
  part?: string;
  partHref?: string;
  category: Category;
  /** what it does for the part: "designs", "supplies", "processes", "makes" */
  role: "designs" | "supplies" | "processes" | "makes";
  says: string;
  grade: Grade;
  /** what the source speaks about when wider than this robot: "all Unitree humanoids" */
  scope?: string;
  period?: string;
  quote: string;
  source: { title: string; href: string };
  /** the robot page, at this line */
  at: string;
};
export type Supplier = {
  slug: string;
  /** the name in Latin letters: the vendor's, the name a source prints, or a gloss */
  name: string;
  /** the name in its own script, as a filing prints it, when that isn't Latin */
  native?: string;
  /** the native name in Latin letters (ours, not the source's) */
  gloss?: string;
  /** other names sources print for it */
  aka: string[];
  /** its vendor slug, when it has a vendor page */
  vendor?: string;
  /** where the company says it is */
  place?: { id: string; text: string; url: string; quote: string };
  /** robot record ids, in rank order of the robots list */
  robots: string[];
  categories: Category[];
  supplies: Supply[];
};

/**
 * Names that are one company but no exact key joins. Each with what shows it.
 * - Booster prints "Inspire Robots", Unitree "Inspire Robotics"; both link inspire-robots.com
 *   (research/bom/booster-t2/notes.md, research/bom/unitree-g1/places.md), and the hand records'
 *   vendor `inspire` is "Inspire Robots".
 * - Booster prints "WUJI TECH's Wuji Hand 2"; the hand record wuji/wuji-hand-2 is that hand, by
 *   "Wuji Technology", sourced from wuji.tech.
 */
const ALIASES: string[][] = [
  ["Inspire Robots", "Inspire Robotics"],
  ["Wuji Technology", "WUJI TECH"],
];

const norm = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, "");
/** Han, kana or hangul: a name in its own script, not Latin letters */
const isNative = (s: string) => /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(s);
const GRADE_ORDER: Grade[] = ["stated", "documented", "reported"];
const ROLE: Partial<Record<GraphEdge["relation"], Supply["role"]>> = { designed_by: "designs", supplied_by: "supplies", processed_by: "processes", supplies: "supplies" };

/** a name a source prints for a company in one robot's graph, with what it supplies there */
type Mention = { keys: string[]; name: string; gloss?: string; vendor?: string; place?: Supplier["place"]; supply: Supply };

// a robot's name with its maker ("Unitree G1", not "G1": Galbot has a G1 too) and its page
const robotOf = (rec: RobotRecord) => {
  const r = robots.find((x) => x.record?.id === rec.id);
  return { name: `${shortVendor(rec.vendor)} ${r?.name ?? rec.model}`, href: r ? robotHref(r.slug) : "#" };
};

const mentionsOf = (rec: RobotRecord): Mention[] => {
  const g = graphOf(rec.id);
  if (!g) return [];
  const own = rec.id.split("/")[0];
  const selfNames = new Set([rec.vendor, shortVendor(rec.vendor), ...vendors.filter((v) => v.slug === own).map((v) => v.name)].map(norm));
  const isSelf = (name: string | undefined, vendor?: string) => vendor === own || (!!name && selfNames.has(norm(name)));
  const robot = robotOf(rec);
  const node = new Map(g.nodes.map((n) => [n.id, n] as const));
  const gradeOf = (source: string): Grade => (g.sources[source]?.type === "filing" ? "documented" : "stated");
  const vendorName = shortVendor(rec.vendor);
  const scopeText = (e: GraphEdge) =>
    e.scope === "model"
      ? undefined
      : e.scope === "series"
        ? `the ${(e.series ?? [rec.id]).map((id) => robotRecords.find((r) => r.id === id)?.model ?? id).join(" and ")} series`
        : e.scope === "line"
          ? `all ${vendorName} ${rec.type.replace("_", " ")}s`
          : `${vendorName}, all products`;
  const groupOf = (n: GraphNode | undefined): Category => (n?.group ?? (n?.within ? node.get(n.within)?.group : undefined) ?? "other") as Category;
  const keysOf = (name: string, gloss?: string, vendor?: string) => [...(vendor ? [`v:${vendor}`] : []), `n:${norm(name)}`, ...(gloss ? [`n:${norm(gloss)}`] : [])];
  const placeOf = (n: GraphNode): Supplier["place"] => {
    const ps = (n as GraphNode & { place_source?: { url: string; quote: string } }).place_source;
    const p = n.place ? places[n.place] : undefined;
    return n.place && p && ps ? { id: n.place, text: `${p.name}, ${p.country}`, url: ps.url, quote: ps.quote } : undefined;
  };
  const out: Mention[] = [];

  // the graph's own lines: org → part
  for (const e of g.edges) {
    const role = ROLE[e.relation];
    if (!role) continue;
    const orgId = e.relation === "supplies" ? e.from : e.to;
    const org = orgId ? node.get(orgId) : undefined;
    if (!org || org.kind !== "org" || isSelf(org.name, org.vendor) || isSelf(org.gloss)) continue;
    const part = e.relation === "supplies" ? undefined : node.get(e.from);
    const src = g.sources[e.source];
    out.push({
      keys: keysOf(org.name, org.gloss, org.vendor),
      name: org.name,
      gloss: org.gloss,
      vendor: org.vendor,
      place: placeOf(org),
      supply: {
        robot: rec.id,
        robotName: robot.name,
        robotHref: robot.href,
        part: part?.kind === "component" ? part.name : e.from === "robot" ? "the whole robot" : undefined,
        category: e.relation === "supplies" ? "other" : groupOf(part),
        role,
        says: e.says,
        grade: gradeOf(e.source),
        scope: scopeText(e),
        period: e.period,
        quote: e.quote,
        source: { title: src?.title ?? e.source, href: src?.page ?? src?.url ?? "#" },
        at: `${robot.href}#${part?.kind === "component" ? `part-${part.id}` : e.relation === "supplies" ? "also-supplying" : "supply-chain"}`,
      },
    });
  }

  // the on-board parts the components name (a Jetson under Computers): their makers, from the
  // part records, as the figure draws them. A generic part ("CPU") names no product, so no maker.
  const onBoard = (["chips", "sensors", "models", "software"] as const).flatMap((k) => rec[k] ?? []);
  for (const n of g.nodes.filter((x) => x.kind === "component")) {
    for (const id of n.parts ?? []) {
      const p = partById.get(id);
      if (!p || p.generic || !p.maker || isSelf(p.maker)) continue;
      for (const x of onBoard.filter((o: RobotPart) => o.part === id)) {
        const src = rec.sources[x.source];
        out.push({
          keys: keysOf(p.maker),
          name: p.maker,
          supply: {
            robot: rec.id,
            robotName: robot.name,
            robotHref: robot.href,
            part: p.name,
            partHref: partHref(id),
            category: groupOf(n),
            role: "makes",
            says: x.where ? `${n.name}: ${x.where}` : n.name,
            grade: src?.type === "vendor" ? "stated" : "reported",
            quote: x.quote,
            source: { title: src ? new URL(src.url).hostname.replace(/^www\./, "") : x.source, href: src?.url ?? "#" },
            at: `${robot.href}#part-${n.id}`,
          },
        });
      }
    }
  }

  // the joint actuators on the robot record: each actuator's vendor
  for (const x of rec.actuators ?? []) {
    const a = x.actuator ? actuatorRecords.find((r) => r.id === x.actuator) : undefined;
    if (!a) continue;
    const slug = vendorSlug(a);
    if (isSelf(a.vendor, slug)) continue;
    const src = rec.sources[x.source];
    out.push({
      keys: keysOf(a.vendor, undefined, slug),
      name: a.vendor,
      vendor: slug,
      supply: {
        robot: rec.id,
        robotName: robot.name,
        robotHref: robot.href,
        part: x.label,
        partHref: actuatorHref(a.id),
        category: "joints",
        role: "makes",
        says: x.where ? `joint actuators: ${x.where}` : "joint actuators",
        grade: src?.type === "vendor" ? "stated" : "reported",
        quote: x.quote,
        source: { title: src ? new URL(src.url).hostname.replace(/^www\./, "") : x.source, href: src?.url ?? "#" },
        at: `${robot.href}#part-actuators`,
      },
    });
  }
  return out;
};

const build = (): Supplier[] => {
  const rank = new Map(robots.map((r, i) => [r.record!.id, i] as const));
  const recs = robotRecords.filter((r) => graphOf(r.id)).sort((a, b) => (rank.get(a.id) ?? 1e9) - (rank.get(b.id) ?? 1e9));
  const mentions = recs.flatMap(mentionsOf);

  // union-find over the keys: a mention joins every key it carries
  const parent = new Map<string, string>();
  const find = (k: string): string => {
    if (!parent.has(k)) parent.set(k, k);
    const p = parent.get(k)!;
    if (p === k) return k;
    const r = find(p);
    parent.set(k, r);
    return r;
  };
  const union = (a: string, b: string) => parent.set(find(a), find(b));
  for (const m of mentions) m.keys.forEach((k) => union(m.keys[0], k));
  // a vendor's name is its slug
  for (const v of vendors) union(`v:${v.slug}`, `n:${norm(v.name)}`);
  for (const names of ALIASES) names.forEach((n) => union(`n:${norm(names[0])}`, `n:${norm(n)}`));

  const groups = new Map<string, Mention[]>();
  for (const m of mentions) {
    const root = find(m.keys[0]);
    groups.set(root, [...(groups.get(root) ?? []), m]);
  }

  const list = [...groups.values()].map((ms): Supplier => {
    // a vendor page: a mention's slug, or a vendor whose key is in this group
    const vendor = ms.find((m) => m.vendor)?.vendor ?? vendors.find((v) => find(`v:${v.slug}`) === find(ms[0].keys[0]))?.slug;
    const vendorName = vendor ? vendors.find((v) => v.slug === vendor)?.name : undefined;
    const names = [...new Set(ms.map((m) => m.name))];
    const nativeM = ms.find((m) => isNative(m.name));
    const latin = vendorName ?? names.find((n) => !isNative(n)) ?? nativeM?.gloss ?? names[0];
    const supplies = ms.map((m) => m.supply);
    const ids = new Set(supplies.map((s) => s.robot));
    return {
      slug: vendor ?? slugify(latin),
      name: latin,
      native: nativeM?.name,
      gloss: nativeM?.gloss,
      aka: names.filter((n) => n !== latin && n !== nativeM?.name),
      vendor,
      place: ms.find((m) => m.place)?.place,
      robots: recs.map((r) => r.id).filter((id) => ids.has(id)),
      categories: CATEGORIES.map((c) => c.key).filter((k) => supplies.some((s) => s.category === k)),
      supplies: supplies.sort((a, b) => recs.findIndex((r) => r.id === a.robot) - recs.findIndex((r) => r.id === b.robot) || GRADE_ORDER.indexOf(a.grade) - GRADE_ORDER.indexOf(b.grade)),
    };
  });

  // a page each: a slug can't be empty or shared
  const seen = new Set<string>();
  for (const s of list) {
    if (!s.slug) throw new Error(`suppliers: no slug for ${s.native ?? s.name}`);
    if (seen.has(s.slug)) throw new Error(`suppliers: two suppliers share the slug ${s.slug}`);
    seen.add(s.slug);
  }
  return list.sort((a, b) => b.robots.length - a.robots.length || b.supplies.length - a.supplies.length || a.name.localeCompare(b.name));
};

let memo: Supplier[] | null = null;
/** every supplier across the graphs, most robots reached first */
export const suppliers = () => (memo ??= build());
export const supplierBySlug = (slug: string) => suppliers().find((s) => s.slug === slug);
/** the supplier a vendor is, if its products reach other makers' robots on file */
export const supplierOfVendor = (vendor: string) => suppliers().find((s) => s.vendor === vendor);
/** the supplier a robot's graph names this way (a name, gloss or figure label), for linking it on the robot's page */
export const supplierNamed = (robotId: string, name: string) => {
  const k = norm(name);
  return suppliers().find((s) => s.supplies.some((x) => x.robot === robotId) && [s.name, s.native, s.gloss, ...s.aka].some((n) => n && norm(n) === k));
};
/** how many robots have a graph on file, and how many of those name a supplier */
export const graphCounts = () => {
  const withGraph = robotRecords.filter((r) => graphOf(r.id));
  const reached = new Set(suppliers().flatMap((s) => s.robots));
  return { graphs: withGraph.length, named: withGraph.filter((r) => reached.has(r.id)).length };
};
/** the best grade among lines */
export const bestGrade = (xs: { grade: Grade }[]): Grade => GRADE_ORDER.find((g) => xs.some((x) => x.grade === g)) ?? "reported";
