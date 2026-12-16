// The part tables (/chips/, /sensors/, /models/, /software/): one row per part, with
// the robots whose own sources name it. Robots list these parts under the label their source
// uses; a part record gathers the labels that mean the same thing (scripts/link-parts.ts).
import { parts, robotRecords, type Part, type PartKind, type RobotPart } from "./data";
import { robots } from "./robots";
import { partHref, robotHref } from "./routes";
import type { Column, Facet, Row, SortOption } from "./kit";
import { partPic, type Pic } from "./pics";
import { t } from "./i18n";

export const PART_KINDS: { kind: PartKind; title: string; one: string; lede: string }[] = [
  { kind: "chips", title: "Chips", one: "chip", lede: "A robot's chips are its computers: the processors, GPU modules and microcontrollers that run its software and control its joints. Here's each one makers name, and the robots that carry it." },
  { kind: "sensors", title: "Sensors", one: "sensor", lede: "Sensors are how a robot perceives itself and the world: cameras, lidar, IMUs, microphones and force sensors. Here's each one makers name, and the robots that carry it." },
  { kind: "models", title: "Models", one: "model", lede: "AI models are the trained networks a robot runs to see, speak, plan and move. Here's each one makers name, and the robots that run it." },
  { kind: "software", title: "Software", one: "software", lede: "A robot's software is its operating system, middleware, SDKs and tools for control, simulation and training. Here's each piece makers name, and the robots that run it." },
];

export const PART_COLUMNS = (title: string): Column[] => [
  { key: "name", label: title.replace(/s$/, ""), align: "text", role: "name", sort: "asc" },
  { key: "maker", label: "Maker", align: "text", role: "vendor", sort: "asc" },
  { key: "named", label: "Named", align: "text" },
  { key: "robots", label: "Robots", sort: "desc" },
  { key: "used", label: "Used in", align: "text" },
];
// named: a source gives the make or model; generic: sources say only what kind of part it is
export const PART_FACETS: Facet[] = [
  { key: "named", label: "Named", kind: "set" },
  { key: "maker", label: "Maker", kind: "set" },
];
export const PART_SORTS: SortOption[] = [
  { key: "robots", label: "Robots", first: "desc" },
  { key: "name", label: "Name", first: "asc" },
];
export const PART_SORT = { key: "robots", dir: "desc" } as const;

const slugOf = new Map(robots.map((r) => [r.record!.id, r] as const));

/** every use of a part: the robot and the entry that names it, as the part itself or as one
 * of the options the buyer chooses between */
export const usesOf = (part: Part) =>
  robotRecords.flatMap((rec) => ((rec[part.kind] ?? []) as RobotPart[]).filter((e) => e.part === part.id || e.options?.some((o) => o.part === part.id)).map((entry) => ({ rec, entry })));

type Use = { rec: (typeof robotRecords)[number]; entry: RobotPart };

const rowOf = (id: string, name: string, maker: string | undefined, uses: Use[], generic = false, href?: string, thumb: Pic | null = null): Row => {
  // one link per robot, its tooltip the labels and places its sources give
  const byRobot = new Map<string, { text: string; href: string; title: string }>();
  for (const { rec, entry } of uses) {
    const r = slugOf.get(rec.id);
    if (!r) continue;
    const note = [entry.label, entry.where].filter(Boolean).join(" · ");
    const prev = byRobot.get(rec.id);
    byRobot.set(rec.id, { text: r.name, href: `${robotHref(r.slug)}#on-board`, title: prev ? `${prev.title}; ${note}` : note });
  }
  const links = [...byRobot.values()].sort((a, b) => a.text.localeCompare(b.text));
  // a part in many robots lists the first few; the rest are on its own page
  const MAX = 6;
  const shown = href && links.length > MAX ? [...links.slice(0, MAX), { text: t("{n} more", { n: links.length - MAX }), href: `${href}#used-in`, title: links.slice(MAX).map((l) => l.text).join(", ") }] : links;
  return {
    id,
    name,
    cells: { name: href ? { text: name, href, thumb } : { text: name, thumb }, maker: maker ?? null, named: generic ? { chips: ["generic"] } : null, robots: links.length || null, used: links.length ? { links: shown } : null },
    data: { name: [name, maker, ...links.map((l) => l.text)].filter(Boolean).join(" "), maker: maker ?? "", named: generic ? "generic" : "named", robots: links.length },
  };
};

/** One row per part record, then one per label no part record claims (grouped by the label as written). */
export const partRows = (kind: PartKind): Row[] => {
  const known = parts.filter((p) => p.kind === kind).map((p) => rowOf(p.id, p.name, p.maker, usesOf(p), p.generic === true, partHref(p.id), partPic(p)));
  const loose = new Map<string, Use[]>();
  for (const rec of robotRecords)
    for (const entry of (rec[kind] ?? []) as RobotPart[]) {
      if (entry.part || entry.options) continue;
      const key = entry.label.trim().toLowerCase();
      loose.set(key, [...(loose.get(key) ?? []), { rec, entry }]);
    }
  const rest = [...loose.entries()].map(([key, uses]) => {
    const makers = new Set(uses.map((u) => u.entry.maker).filter(Boolean));
    return rowOf(`label-${key.replace(/[^a-z0-9]+/g, "-")}`, uses[0].entry.label, makers.size === 1 ? [...makers][0] : undefined, uses);
  });
  return [...known, ...rest].filter((r) => r.cells.robots);
};

/** the robots that carry a part, each once, by name */
export const robotsOf = (part: Part) => {
  const seen = new Set<string>();
  return usesOf(part)
    .map((u) => slugOf.get(u.rec.id))
    .filter((r): r is NonNullable<typeof r> => !!r && !seen.has(r.slug) && !!seen.add(r.slug))
    .sort((a, b) => a.name.localeCompare(b.name));
};
/** a part's uses with the robot each is on, for the page's "as the makers name it" rows */
export const namedUses = (part: Part) =>
  usesOf(part)
    .map(({ rec, entry }) => ({ robot: slugOf.get(rec.id), entry, source: rec.sources[entry.source] }))
    .filter((u) => u.robot)
    .sort((a, b) => a.robot!.name.localeCompare(b.robot!.name));
export const partById = new Map(parts.map((p) => [p.id, p] as const));

/** a generic kind's named parts (its record's `includes`), as rows for the kind's own table look */
export const NAMED_COLUMNS = (title: string): Column[] => PART_COLUMNS(title).filter((c) => c.key !== "named").map(({ sort, ...c }) => c);
export const namedRows = (kind: Part): Row[] =>
  (kind.includes ?? [])
    .map((id) => partById.get(id))
    .filter((p): p is Part => !!p)
    .map((p) => rowOf(p.id, p.name, p.maker, usesOf(p), false, partHref(p.id)));
/** the generic kinds whose `includes` name this part, for its "A kind of" line */
export const kindsOf = (part: Part) => parts.filter((g) => g.generic && g.includes?.includes(part.id));
/** a guide's text without its [[Term|words]] markers, for meta descriptions */
export const guidePlain = (s: string) => s.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, t, w) => w ?? t);
