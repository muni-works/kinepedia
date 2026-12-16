// Kinepedia for machines: every record as JSON, with its sources resolved, its canonical address,
// the licence, and the records it links to both ways. src/pages/[...record].json.ts writes one
// file per record beside its page (/robots/unitree-g1/ → /robots/unitree-g1.json),
// src/pages/records.json.ts the index, src/pages/llms*.txt.ts the text guides, and the MCP server
// (worker/mcp.ts) reads those files back. Built from the same records the pages are.
import { actuators, parts, vendors, vendorRecords, vendorSlug, shortVendor, type Part, type RobotPart } from "./data";
import { robots, robotsOf as robotsOfVendor, type Robot } from "./robots";
import { hands, handModel, handSummary, handsWithActuator, handsWithPart, robotsWithHand } from "./hands";
import { drivers, driverModel, driverSummary, driversForActuator, driversForRobot, driversForHand, actuatorsWithDriver } from "./drivers";
import { teleop, nameOf as teleopName, teleopSummary, teleopDriving, teleopDrivingHand } from "./teleop";
import { robotsOf as robotsOfPart, kindsOf } from "./parts";
import { graphOf } from "./graph";
import { actuatorSummary, partSummary, robotSummary, vendorSummary } from "./summary";
import { actuatorHref, driverHref, handHref, partHref, robotHref, teleopHref, vendorHref } from "./routes";
import { SITE } from "./site";
import { headline, type Sourced } from "./headline";

export const LICENSE = {
  data: "CC-BY-SA-4.0",
  url: "https://creativecommons.org/licenses/by-sa/4.0/",
  credit: "Data from Kinepedia (CC BY-SA 4.0)",
  credit_url: SITE.url,
  terms: `${SITE.url}/about/ai/#license`,
  not_covered: "Quoted text belongs to its authors and is included only to show where a value came from. Photos and 3D models are their owners' work. Neither is covered by the licence.",
} as const;

export const CITE = "Cite the record's `url` (its page on kinepedia.com) and, for a single value, the source its claim names (`source_url`). Credit line: \"Data from Kinepedia (CC BY-SA 4.0)\".";

export type Kind = "robot" | "actuator" | "hand" | "driver" | "teleop" | "part" | "vendor";
/** one record another points to */
export type Ref = { kind: Kind; id: string; name: string; url: string; json: string; via?: string; count?: number };
/** one line of the index: enough to find a record and decide whether to fetch it */
export type IndexEntry = { kind: Kind; sub?: string; id: string; name: string; vendor?: string; aliases?: string[]; summary: string; url: string; json: string; terms?: string };
export type RecordDoc = IndexEntry & {
  license: typeof LICENSE;
  cite: string;
  /** the record as it is in data/, with each claim's source URL added beside its source key */
  record: unknown;
  /** records this one links to, and records that link to it, by relation */
  related: Record<string, Ref[]>;
  /** one value per spec, by the same rule as the tables (lib/headline, docs/fields.md): the key
   * carries the unit (mass_g, peak_torque_nm); every claim is in record.specs */
  headline?: Record<string, HeadlineValue>;
  /** a robot's supply-chain graph (data/graph), when there is one, its sources resolved */
  supply_chain?: unknown;
};
export type HeadlineValue = { value: number; kind: string; voltage_v?: number; disputed?: true; claims: number; source: string; source_url?: string; quote?: string; note?: string };

/** each spec's headline value, as the site's tables and pages show it */
const headlines = (rec: Sourced): Record<string, HeadlineValue> | undefined => {
  if (!rec.specs || !Object.keys(rec.specs).length) return undefined;
  return Object.fromEntries(
    Object.keys(rec.specs).flatMap((k) => {
      const h = headline(rec, k);
      if (!h) return [];
      const src = rec.sources[h.claim.source] as { url: string; page?: string } | undefined;
      const v: HeadlineValue = { value: h.value, kind: h.claim.kind, voltage_v: h.voltage, disputed: h.disputed || undefined, claims: h.total, source: h.claim.source, source_url: src?.page ?? src?.url, quote: h.claim.quote, note: h.claim.conditions?.note ?? h.claim.note };
      return [[k, v]];
    }),
  );
};

const abs = (path: string) => `${SITE.url}${path}`;
/** "/robots/unitree-g1/" → "/robots/unitree-g1.json" */
export const jsonPath = (pagePath: string) => `${pagePath.replace(/\/$/, "")}.json`;
const at = (path: string) => ({ url: abs(path), json: abs(jsonPath(path)) });

// ---------- resolving sources ----------

type Srcs = Record<string, { url: string; page?: string }>;
/** every object with a `source` key naming one of the record's sources gets `source_url` beside it */
const resolve = (v: unknown, srcs: Srcs): unknown => {
  if (Array.isArray(v)) return v.map((x) => resolve(x, srcs));
  if (!v || typeof v !== "object") return v;
  const o = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, resolve(x, srcs)]));
  if (typeof o.source === "string" && srcs[o.source]) o.source_url = srcs[o.source].page ?? srcs[o.source].url;
  return o;
};
const withSources = (rec: { sources?: Srcs }) => resolve(rec, rec.sources ?? {});

// ---------- refs ----------

const robotBySlug = new Map(robots.map((r) => [r.slug, r]));
const robotById = new Map(robots.filter((r) => r.record).map((r) => [r.record!.id, r]));
const actuatorById = new Map(actuators.map((a) => [a.id, a]));
const handById = new Map(hands.map((h) => [h.id, h]));
const driverById = new Map(drivers.map((d) => [d.id, d]));
const partById = new Map(parts.map((p) => [p.id, p]));
const vendorName = new Map(vendors.map((v) => [v.slug, v.name]));

const actuatorName = (a: (typeof actuators)[number]) => `${shortVendor(a.vendor)} ${a.model}${a.variant ? ` ${a.variant}` : ""}`;
const robotName = (r: Robot) => (r.record ? `${shortVendor(r.record.vendor)} ${r.name}` : r.name);

const ref = {
  robot: (r: Robot, via?: string, count?: number): Ref => ({ kind: "robot", id: r.record?.id ?? r.slug, name: robotName(r), ...at(robotHref(r.slug)), via, count }),
  actuator: (a: (typeof actuators)[number], via?: string, count?: number): Ref => ({ kind: "actuator", id: a.id, name: actuatorName(a), ...at(actuatorHref(a.id)), via, count }),
  hand: (h: (typeof hands)[number], via?: string): Ref => ({ kind: "hand", id: h.id, name: `${shortVendor(h.vendor)} ${handModel(h)}`, ...at(handHref(h.id)), via }),
  driver: (d: (typeof drivers)[number], via?: string): Ref => ({ kind: "driver", id: d.id, name: `${shortVendor(d.vendor)} ${driverModel(d)}`, ...at(driverHref(d.id)), via }),
  teleop: (t: (typeof teleop)[number], via?: string): Ref => ({ kind: "teleop", id: t.id, name: `${shortVendor(t.vendor)} ${teleopName(t)}`, ...at(teleopHref(t.id)), via }),
  part: (p: Part, via?: string): Ref => ({ kind: "part", id: p.id, name: p.name, ...at(partHref(p.id)), via }),
  vendor: (slug: string): Ref => ({ kind: "vendor", id: slug, name: vendorName.get(slug) ?? slug, ...at(vendorHref(slug)) }),
};
const via = (...xs: (string | undefined)[]) => xs.filter(Boolean).join(", ") || undefined;
const some = <T>(xs: (T | undefined | null | false)[]) => xs.filter((x): x is T => !!x);
/** drop empty lists so a file says only what it has */
const rel = (o: Record<string, Ref[]>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v.length));
const PART_LISTS = ["chips", "sensors", "models", "software"] as const;

// ---------- per kind ----------

const robotDoc = (r: Robot): RecordDoc => {
  const rec = r.record!;
  const onBoard = Object.fromEntries(
    PART_LISTS.map((k) => [
      k,
      some(((rec[k] ?? []) as RobotPart[]).flatMap((e) => [e.part, ...(e.options ?? []).map((o) => o.part)].map((id) => id && partById.get(id) && ref.part(partById.get(id)!, via(e.label, e.where))))),
    ]),
  );
  const listed = some((rec.actuators ?? []).map((x) => x.actuator && actuatorById.get(x.actuator) && ref.actuator(actuatorById.get(x.actuator)!, via(x.label, x.where), x.count)));
  // actuator records' used_in that name this robot, when its own record doesn't list them
  const named = r.uses.filter((u) => !listed.some((x) => x.id === u.id)).map((u) => ref.actuator(actuatorById.get(u.id)!, u.where, u.count));
  const graph = graphOf(rec.id);
  return {
    kind: "robot",
    sub: rec.type,
    id: rec.id,
    name: robotName(r),
    vendor: rec.vendor,
    aliases: rec.aliases,
    summary: robotSummary(rec, r.name, listed.length + named.length),
    ...at(robotHref(r.slug)),
    license: LICENSE,
    cite: CITE,
    record: withSources(rec),
    headline: headlines(rec),
    related: rel({
      vendor: [ref.vendor(rec.id.split("/")[0])],
      actuators: [...listed, ...named],
      hands: some((rec.hands ?? []).map((x) => x.hand && handById.get(x.hand) && ref.hand(handById.get(x.hand)!, via(x.fit, x.label)))),
      ...onBoard,
      drivers: driversForRobot(r.slug).map((d) => ref.driver(d)),
      teleop: teleopDriving(r.slug).map((t) => ref.teleop(t)),
    }),
    ...(graph ? { supply_chain: resolve(graph, graph.sources) } : {}),
  };
};

const actuatorDoc = (a: (typeof actuators)[number]): RecordDoc => {
  const users = robots.filter((r) => r.uses.some((u) => u.id === a.id) || r.record?.actuators?.some((x) => x.actuator === a.id));
  return {
    kind: "actuator",
    sub: a.class,
    id: a.id,
    name: actuatorName(a),
    vendor: a.vendor,
    summary: actuatorSummary(a, users.map((r) => r.name)),
    ...at(actuatorHref(a.id)),
    license: LICENSE,
    cite: CITE,
    record: withSources(a),
    headline: headlines(a),
    related: rel({
      vendor: [ref.vendor(vendorSlug(a))],
      used_in_robots: users.map((r) => {
        const u = r.uses.find((x) => x.id === a.id);
        const l = r.record?.actuators?.find((x) => x.actuator === a.id);
        return ref.robot(r, via(l?.label, u?.where ?? l?.where), l?.count ?? u?.count);
      }),
      used_in_hands: handsWithActuator(a.id).map((h) => ref.hand(h)),
      drivers: [...new Set([...(a.driver?.id ? [a.driver.id] : []), ...driversForActuator(a.id).map((d) => d.id)])].filter((id) => driverById.has(id)).map((id) => ref.driver(driverById.get(id)!)),
    }),
  };
};

const handDoc = (h: (typeof hands)[number]): RecordDoc => ({
  kind: "hand",
  sub: h.kind,
  id: h.id,
  name: `${shortVendor(h.vendor)} ${handModel(h)}`,
  vendor: h.vendor,
  aliases: h.aliases,
  summary: handSummary(h),
  ...at(handHref(h.id)),
  license: LICENSE,
  cite: CITE,
  record: withSources(h),
  headline: headlines(h),
  related: rel({
    vendor: [ref.vendor(h.id.split("/")[0])],
    fits_robots: some(robotsWithHand(h.id).map((x) => robotBySlug.get(x.slug) && ref.robot(robotBySlug.get(x.slug)!, via(x.fit, x.label)))),
    actuators: some((h.actuators ?? []).map((x) => x.actuator && actuatorById.get(x.actuator) && ref.actuator(actuatorById.get(x.actuator)!, via(x.label, x.where), x.count))),
    sensors: some((h.sensors ?? []).map((x) => x.part && partById.get(x.part) && ref.part(partById.get(x.part)!, via(x.label, x.where)))),
    drivers: driversForHand(h.id).map((d) => ref.driver(d)),
    teleop: teleopDrivingHand(h.id).map((t) => ref.teleop(t)),
  }),
});

const driverDoc = (d: (typeof drivers)[number]): RecordDoc => ({
  kind: "driver",
  sub: d.kind,
  id: d.id,
  name: `${shortVendor(d.vendor)} ${driverModel(d)}`,
  vendor: d.vendor,
  aliases: d.aliases,
  summary: driverSummary(d),
  ...at(driverHref(d.id)),
  license: LICENSE,
  cite: CITE,
  record: withSources(d),
  headline: headlines(d),
  related: rel({
    vendor: [ref.vendor(d.id.split("/")[0])],
    drives_actuators: [
      ...new Map(
        [...some((d.drives ?? []).map((x) => x.actuator && actuatorById.get(x.actuator) && ref.actuator(actuatorById.get(x.actuator)!, x.label))), ...actuatorsWithDriver(d.id).map((a) => ref.actuator(a, "named by the actuator's record"))].map((x) => [x.id, x]),
      ).values(),
    ],
    drives_robots: some((d.drives ?? []).map((x) => x.robot && robotBySlug.get(x.robot) && ref.robot(robotBySlug.get(x.robot)!, x.label))),
    drives_hands: some((d.drives ?? []).map((x) => x.hand && handById.get(x.hand) && ref.hand(handById.get(x.hand)!, x.label))),
  }),
});

const teleopDoc = (t: (typeof teleop)[number]): RecordDoc => ({
  kind: "teleop",
  sub: t.type,
  id: t.id,
  name: `${shortVendor(t.vendor)} ${teleopName(t)}`,
  vendor: t.vendor,
  aliases: t.aliases,
  summary: teleopSummary(t),
  ...at(teleopHref(t.id)),
  license: LICENSE,
  cite: CITE,
  record: withSources(t),
  headline: headlines(t),
  related: rel({
    vendor: [ref.vendor(t.id.split("/")[0])],
    drives_robots: some((t.drives ?? []).map((x) => x.robot && robotBySlug.get(x.robot) && ref.robot(robotBySlug.get(x.robot)!, x.label))),
    drives_hands: some((t.drives ?? []).map((x) => x.hand && handById.get(x.hand) && ref.hand(handById.get(x.hand)!, x.label))),
  }),
});

const partDoc = (p: Part): RecordDoc => {
  const rs = robotsOfPart(p);
  return {
    kind: "part",
    sub: p.kind,
    id: p.id,
    name: p.name,
    vendor: p.maker,
    aliases: p.aliases,
    summary: partSummary(p, rs.map((r) => robotName(r))),
    ...at(partHref(p.id)),
    license: LICENSE,
    cite: CITE,
    record: withSources(p as { sources?: Srcs }),
    related: rel({
      used_in_robots: rs.map((r) => {
        const e = PART_LISTS.flatMap((k) => (r.record?.[k] ?? []) as RobotPart[]).find((x) => x.part === p.id || x.options?.some((o) => o.part === p.id));
        return ref.robot(r, via(e?.label, e?.where));
      }),
      used_in_hands: handsWithPart(p.id).map((h) => ref.hand(h)),
      kind_of: kindsOf(p).map((g) => ref.part(g)),
      includes: some((p.includes ?? []).map((id) => partById.get(id) && ref.part(partById.get(id)!))),
    }),
  };
};

const vendorDoc = (v: { slug: string; name: string }): RecordDoc => {
  const own = {
    actuators: actuators.filter((a) => vendorSlug(a) === v.slug).map((a) => ref.actuator(a)),
    robots: robotsOfVendor(v.slug).map((r) => ref.robot(r)),
    hands: hands.filter((h) => h.id.split("/")[0] === v.slug).map((h) => ref.hand(h)),
    drivers: drivers.filter((d) => d.id.split("/")[0] === v.slug).map((d) => ref.driver(d)),
    teleop: teleop.filter((t) => t.id.split("/")[0] === v.slug).map((t) => ref.teleop(t)),
  };
  const record = vendorRecords[v.slug];
  return {
    kind: "vendor",
    id: v.slug,
    name: v.name,
    summary: record?.summary ?? vendorSummary(v.name, own.actuators.length, own.robots.length, own.teleop.length, own.hands.length, own.drivers.length),
    ...at(vendorHref(v.slug)),
    license: LICENSE,
    cite: CITE,
    record: record ?? { slug: v.slug, name: v.name },
    related: rel(own),
  };
};

let memo: RecordDoc[] | null = null;
/** every record with a page, as JSON: robots, actuators, hands, drivers, teleop gear, parts, vendors */
export const records = (): RecordDoc[] =>
  (memo ??= [
    ...robots.filter((r) => r.record).map(robotDoc),
    ...actuators.map(actuatorDoc),
    ...hands.map(handDoc),
    ...drivers.map(driverDoc),
    ...teleop.map(teleopDoc),
    ...parts.map(partDoc),
    ...vendors.map(vendorDoc),
  ]);

// search-only words from a record's own fields (MCP search): the kinds and labels of its sensors and parts, and its
// spec names without the unit ("tactile_sensors" -> tactile sensors), so "tactile hand" finds hands with tactile sensing
const UNIT = /^(mm|cm|m|g|kg|n|nm|w|v|a|deg|s|rpm|hz|mah|wh|usd|pct|ms|kgcm|mps|gbps|tops|nm_per_a|deg_s|rad_s)$/;
const termsOf = (record: Record<string, unknown>): string | undefined => {
  const out = new Set<string>();
  const add = (s: unknown) => typeof s === "string" && s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !UNIT.test(w)).forEach((w) => out.add(w));
  for (const k of ["sensors", "chips", "parts", "models", "software"]) {
    const v = record[k];
    if (Array.isArray(v)) for (const x of v) if (x && typeof x === "object") { add((x as Record<string, unknown>).kind); add((x as Record<string, unknown>).label); }
  }
  const specs = record.specs;
  if (specs && typeof specs === "object") for (const k of Object.keys(specs)) add(k.replace(/_/g, " "));
  return out.size ? [...out].sort().join(" ") : undefined;
};
export const indexEntry = ({ kind, sub, id, name, vendor, aliases, summary, url, json, record }: RecordDoc): IndexEntry => ({ kind, sub, id, name, vendor, aliases: aliases?.length ? aliases : undefined, summary, url, json, terms: termsOf(record as Record<string, unknown>) });

/** the index's own address and the guides' */
export const RECORDS_JSON = "/records.json";
export const LLMS_TXT = "/llms.txt";
export const LLMS_FULL_TXT = "/llms-full.txt";
export const MCP_PATH = "/mcp";
export const AI_PAGE = "/about/ai/";

let pages: Map<string, string> | null = null;
/** a page's JSON twin, for its <link rel="alternate">: "/robots/unitree-g1/" → "/robots/unitree-g1.json", or null */
export const jsonTwin = (pagePath: string) => (pages ??= new Map(records().map((r) => [r.url.slice(SITE.url.length), jsonPath(r.url.slice(SITE.url.length))]))).get(pagePath) ?? null;
