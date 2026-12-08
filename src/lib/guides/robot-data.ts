// What the "Buying a robot" guides show, worked out from the robot records at build time. Nothing
// here is typed in: every count, range, price and example comes from data/robots and data/actuators.
import { robots, TYPE_LABEL, AVAILABILITY_LABEL, type Robot } from "../robots";
import { actuators, shortVendor, type Actuator, type Price, type RobotPart, type RobotRecord } from "../data";
import { headline } from "../headline";
import { ROBOT_SPECS } from "../kit";
import { lowestPrice, lowestUsd, money } from "../price";
import { median } from "../stats";
import { robotHref } from "../routes";
import { jointActuators } from "../product";

export const rec = (r: Robot) => r.record!;
export const robotPath = (slug: string) => robotHref(slug);
/** vendor and model, as the robots table names it: "Unitree G1" */
export const nameOf = (r: Robot) => {
  const v = shortVendor(rec(r).vendor);
  // "ROBOTIS OP3", "Berkeley Humanoid Lite": the name already starts with the maker
  return r.name.toLowerCase().startsWith(v.split(" ")[0].toLowerCase()) ? r.name : `${v} ${r.name}`;
};

/** a robot spec in the unit the site shows (height in cm), or undefined */
export const spec = (r: Robot, key: string): number | undefined => {
  const h = rec(r).specs ? headline(rec(r), key) : null;
  return h ? h.value * (ROBOT_SPECS[key]?.scale ?? 1) : undefined;
};
/** the note a spec's chosen claim carries ("peak; rated ~7 kg"), if any */
export const specNote = (r: Robot, key: string): string | undefined => {
  const h = rec(r).specs ? headline(rec(r), key) : null;
  return h?.claim.conditions?.note ?? h?.claim.note;
};

export const humanoids = robots.filter((r) => rec(r).type === "humanoid");
export const openRobots = robots.filter((r) => rec(r).availability.status === "open_source");
export const unitreeRobots = robots.filter((r) => r.vendor === "unitree");

/** a number as the tables print it: whole above 10, one decimal below */
export const n = (v: number | undefined) => (v === undefined ? "" : v >= 10 ? String(Math.round(v)) : String(Math.round(v * 10) / 10));

/** lowest, median and highest of a spec across a set of robots, with how many state it */
export const spread = (rs: Robot[], key: string) => {
  const vals = rs.map((r) => spec(r, key)).filter((v): v is number => v !== undefined);
  return vals.length ? { count: vals.length, min: Math.min(...vals), median: median(vals), max: Math.max(...vals) } : { count: 0, min: NaN, median: NaN, max: NaN };
};

// ---------- prices ----------

export const usd = (r: Robot) => lowestUsd(rec(r).prices);
export const lowest = (r: Robot) => lowestPrice(rec(r).prices);
export const priceText = (p: Pick<Price, "amount" | "currency"> | null | undefined) => (p ? money(p.amount, p.currency) : "");
export const isReseller = (rc: RobotRecord, p: Price) => rc.sources[p.source]?.type === "reseller";
/** a price's note up to its first clause: "Bumi EDU Max", "G1 base version" */
export const noteHead = (p: Price) => (p.note ?? "").split(/[;(]/)[0].trim();

// ---------- availability ----------

export const STATUSES = Object.keys(AVAILABILITY_LABEL) as RobotRecord["availability"]["status"][];
export const byStatus = (status: string) => robots.filter((r) => rec(r).availability.status === status);
export const TYPES = Object.keys(TYPE_LABEL) as RobotRecord["type"][];
/** the robots table, pre-filtered to a status: its filter matches the label ("on sale") */
export const statusHref = (status: string) => `/robots/?status=${encodeURIComponent(AVAILABILITY_LABEL[status] ?? status).replace(/%20/g, "+")}`;

// ---------- editions ----------

const KINDS = ["chips", "sensors", "models", "software"] as const;
export type Entry = { kind: (typeof KINDS)[number]; entry: RobotPart };
export const entries = (r: Robot): Entry[] => KINDS.flatMap((kind) => ((rec(r)[kind] ?? []) as RobotPart[]).map((entry) => ({ kind, entry })));
/** an on-board entry whose place names an edition: "EDU version only", "Pro only", "教育版" */
export const EDITION = /\bEDU\b|edition|\bPro\b only|教育版|专业版|旗舰版/i;
export const editionEntries = (r: Robot) => entries(r).filter((e) => e.entry.where && EDITION.test(e.entry.where));
/** the EDU entries: where says EDU */
export const eduEntries = (r: Robot) => entries(r).filter((e) => e.entry.where && /\bEDU\b|教育版/i.test(e.entry.where) && !/\band\b[^;]*\bEDU\b/i.test(e.entry.where));
/** entries that are a choice the buyer makes between parts */
export const optionEntries = (r: Robot) => entries(r).filter((e) => e.entry.options?.length);
/** prices whose note names an EDU edition */
export const eduPrices = (r: Robot) => (rec(r).prices ?? []).filter((p) => /\bEDU\b|教育版/i.test(noteHead(p)));
/** the maker lists the EDU edition as "contact sales": a price note says so */
export const eduContactSales = (r: Robot) => (rec(r).prices ?? []).some((p) => /\bEDU\b[^;]*contact sales/i.test(p.note ?? ""));

// ---------- open source ----------

/** the actuators a robot's sources name that have records, each once */
export const actuatorsOf = (r: Robot): Actuator[] => jointActuators(r).flatMap((j) => (j.actuator ? [j.actuator] : []));
/** every actuator across a set of robots, each once, by id */
export const jointParts = (rs: Robot[]) => [...new Map(rs.flatMap(actuatorsOf).map((a) => [a.id, a])).values()].sort((a, b) => a.id.localeCompare(b.id));
export const actuatorName = (a: Actuator) => `${shortVendor(a.vendor)} ${a.model}${a.variant ? ` ${a.variant}` : ""}`;
export const actuatorPrice = (a: Actuator) => lowestPrice(a.prices);
export { actuators };

/** a one-link-per-target helper for a page's frontmatter: the href the first time, null after */
export const linker = () => {
  const seen = new Set<string>();
  return (href: string) => (seen.has(href) ? null : (seen.add(href), href));
};
