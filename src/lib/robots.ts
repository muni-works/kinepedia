// Robots, from two places:
//   - robot records (data/robots/), with sourced specs, prices and availability;
//   - actuator records' used_in lists, which say a robot uses that actuator.
// A robot named in used_in with the same name as a record is the same robot, and gets both.
// Nothing is inferred: a robot known only from used_in has just its name, builder, kind and
// the actuator links, each with its own source and quote.
import { actuators, robotRecords, shortVendor, type RobotRecord, type UsedIn } from "./data";

export type RobotUse = { id: string; actuator: string; where?: string; count?: number; url: string; quote: string; source_type: string; note?: string };
export type Robot = {
  slug: string;
  name: string;
  /** who built or sells it, as its sources state */
  maker?: string;
  /** the vendor's slug, when the robot has a record (its vendor page lists it) */
  vendor?: string;
  kind?: string;
  record?: RobotRecord;
  uses: RobotUse[];
};

export const KIND_LABEL: Record<string, string> = { commercial: "commercial", open_source: "open source", research: "research" };
export const TYPE_LABEL: Record<string, string> = { humanoid: "humanoid", quadruped: "quadruped", arm: "arm", exoskeleton: "exoskeleton", mobile_manipulator: "mobile manipulator", other: "other" };
/** one word for a table cell; AVAILABILITY_LABEL has the full wording */
export const AVAILABILITY_WORD: Record<string, string> = { on_sale: "sale", preorder: "preorder", announced: "announced", discontinued: "ended", open_source: "open", research: "research" };
// a 16×16 line icon per type, drawn with currentColor
export const TYPE_ICON: Record<string, string> = {
  humanoid: '<circle cx="8" cy="3" r="1.8" /><path d="M8 5v5M4 7.5h8M8 10l-2.5 5M8 10l2.5 5" />',
  quadruped: '<path d="M2.5 7h10.5l1.5-2.5M3.5 7v6.5M6.5 7v6.5M10 7v6.5M13 7v6.5" />',
  arm: '<path d="M3 14.5h5M5.5 14.5V9.5l5-4 3 2.5v2" /><circle cx="5.5" cy="9.5" r="1" /><circle cx="10.5" cy="5.5" r="1" />',
  exoskeleton: '<path d="M6 2v5.5l-1 3.5v4M10 2v5.5l1 3.5v4M6 7.5h4M5 11h6" />',
  mobile_manipulator: '<path d="M2 10.5h9v2.5H2zM8 10.5V6.5l4.5-3" /><circle cx="4" cy="14" r="1" /><circle cx="9" cy="14" r="1" />',
  other: '<path d="M4.5 4.5h7v7h-7z" />',
};
export const AVAILABILITY_LABEL: Record<string, string> = { on_sale: "on sale", preorder: "preorder", announced: "announced", discontinued: "discontinued", open_source: "open source", research: "research" };

const slugify = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\+/g, "-plus")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60)
    .replace(/-$/, "");
const norm = (s: string) => s.toLowerCase().replace(/\+/g, "plus").replace(/[^a-z0-9]/g, "");
const recordName = (r: RobotRecord) => `${r.model}${r.variant ? ` ${r.variant}` : ""}`;

const byKey = new Map<string, Robot>();
// a record is keyed by its id; its names (with and without the vendor in front) point to it,
// and a name that two records share points to neither, so "G1" can't join Unitree's and Galbot's
const names = new Map<string, string | null>();
const point = (name: string, id: string) => names.set(name, names.has(name) && names.get(name) !== id ? null : id);
for (const r of robotRecords) {
  point(norm(recordName(r)), r.id);
  point(norm(`${r.vendor} ${recordName(r)}`), r.id);
  point(norm(`${shortVendor(r.vendor)} ${recordName(r)}`), r.id);
  for (const a of r.aliases ?? []) point(norm(a), r.id);
  byKey.set(r.id, {
    slug: r.id.replace("/", "-"),
    name: recordName(r),
    maker: r.vendor,
    vendor: r.id.split("/")[0],
    kind: r.availability.status === "open_source" ? "open_source" : r.availability.status === "research" ? "research" : "commercial",
    record: r,
    uses: [],
  });
}
// then every used_in mention, joined to the record its name points to, if any
const short = (n: string) => slugify(n.split("(")[0]) || slugify(n);
for (const a of actuators)
  for (const u of (a.used_in ?? []) as UsedIn[]) {
    const key = names.get(norm(u.robot)) ?? names.get(norm(u.robot.split("(")[0])) ?? `used:${u.robot}`;
    const r = byKey.get(key) ?? { slug: "", name: u.robot, maker: u.maker, kind: u.kind, uses: [] };
    r.maker ??= u.maker;
    r.kind ??= u.kind;
    r.uses.push({
      id: a.id,
      actuator: `${shortVendor(a.vendor)} ${a.model}${a.variant ? ` ${a.variant}` : ""}`,
      where: u.where,
      count: u.count,
      url: u.url,
      quote: u.quote,
      source_type: u.source_type,
      note: u.note,
    });
    byKey.set(key, r);
  }
// used_in-only robots: slug from the name before any parenthesis, the full name on collision
const loose = [...byKey.values()].filter((r) => !r.record);
const counts = new Map<string, number>();
for (const r of loose) counts.set(short(r.name), (counts.get(short(r.name)) ?? 0) + 1);
for (const r of loose) r.slug = counts.get(short(r.name))! > 1 ? slugify(r.name) : short(r.name);

/** every robot has a record: one named only in an actuator's used_in, with no record yet, is
 * left out of the robots pages (the actuator page names it, unlinked) */
export const robots: Robot[] = [...byKey.values()].filter((r) => r.record).sort((x, y) => y.uses.length - x.uses.length || x.name.localeCompare(y.name));
export const robotBySlug = (slug: string) => robots.find((r) => r.slug === slug);
/** the robots an actuator is used in */
export const robotsUsing = (id: string) => robots.filter((r) => r.uses.some((u) => u.id === id));
/** robots a vendor sells (those with records under that vendor) */
export const robotsOf = (vendorSlug: string) => robots.filter((r) => r.vendor === vendorSlug);
