// Comparison pages ("Unitree G1 vs Unitree H1"): which pairs get a page, and what each page says.
// A page is static and indexable at /compare/<a>-vs-<b>/ (routes.vsHref); the interactive sheets at
// /compare/… take any picks, these are for the pairs people search.
//
// Which pairs. Same kind and same sub-type only (a humanoid with a humanoid, a dexterous hand with a
// dexterous hand, a BLDC controller with a BLDC controller), and both records must share at least
// MIN_SHARED spec rows, so the table has something to compare. Within that, a record is paired with:
//   1. its siblings by the same maker (the G1 with the H1): every one when the maker has FAMILY or
//      fewer of that sub-type, else the SIBLINGS nearest by size;
//   2. its RIVALS nearest rivals by another maker, nearest by size;
//   3. for hands, every other hand named as an option on the same robot (sources name them together).
// "Size" is a few specs per kind (SIZE), compared on a log scale over the ones both records have. It
// is built from specs, never prices, so a price update doesn't add or remove pages (and break links).
// A pair is unordered: its address puts the two names in alphabetical order, so there is one page.
//
// What each page says comes from the same places as every other page: values from lib/ai's records()
// (each spec's headline value by lib/headline's rule, as the tables and the MCP compare tool use it,
// with its source), labels and units from the kind's spec table, prices from lib/price.
import { records, type RecordDoc, type HeadlineValue, type Ref } from "./ai";
import { robots } from "./robots";
import { actuators, type Actuator, type Price } from "./data";
import { hands, HAND_SPECS, HAND_SPEC_GROUPS, HAND_KIND_LABEL } from "./hands";
import { drivers, DRIVER_SPECS, DRIVER_SPEC_GROUPS, DRIVER_KIND_LABEL } from "./drivers";
import { topTorque, torqueDensity, fmt } from "./headline";
import { SPECS, SPEC_GROUPS } from "./specs";
import { ROBOT_SPECS, ROBOT_SPEC_GROUPS, type SpecLabel } from "./kit";
import { TYPE_LABEL } from "./robots";
import { lowestPrice, money } from "./price";
import { robotPic, actuatorPic, handPic, driverPic, type Pic } from "./pics";
import { slugify, compareHref, compareRobotsHref, compareHandsHref, compareDriversHref, COMPARE } from "./routes";
import { SITE } from "./site";

export type VsKind = "robot" | "actuator" | "hand" | "driver";

/** spec rows two records must both have for a pair to get a page */
export const MIN_SHARED = 3;
/** a maker's line-up this small (of one sub-type) is compared all against all */
export const FAMILY = 8;
/** same-maker partners per record in a bigger line-up */
export const SIBLINGS = 2;
/** other-maker partners per record */
export const RIVALS = 1;

/** the specs that say how big or strong a thing is, for "nearest" */
const SIZE: Record<VsKind, string[]> = {
  robot: ["mass_kg", "height_mm"],
  actuator: ["top_torque", "mass_g"],
  hand: ["actuated_dof", "dof", "mass_g", "fingertip_force_n", "grip_force_n", "stroke_mm"],
  driver: ["continuous_current_a", "peak_current_a", "voltage_max_v"],
};

const TABLES: Record<VsKind, { specs: Record<string, SpecLabel>; groups: { title: string; keys: string[] }[] }> = {
  robot: { specs: ROBOT_SPECS, groups: ROBOT_SPEC_GROUPS },
  actuator: { specs: SPECS, groups: SPEC_GROUPS },
  hand: { specs: HAND_SPECS, groups: HAND_SPEC_GROUPS },
  driver: { specs: DRIVER_SPECS, groups: DRIVER_SPEC_GROUPS },
};

/** what a record links to, shown side by side, in this order; the relation names are lib/ai's */
const RELATED: Record<VsKind, { key: string; label: string; both?: string }[]> = {
  robot: [
    { key: "actuators", label: "Actuators" },
    { key: "hands", label: "Hands" },
    { key: "chips", label: "Chips" },
    { key: "sensors", label: "Sensors" },
    { key: "drivers", label: "Motor drivers" },
  ],
  actuator: [
    { key: "used_in_robots", label: "Used in robots", both: "are used in" },
    { key: "used_in_hands", label: "Used in hands", both: "are used in" },
    { key: "drivers", label: "Motor drivers" },
  ],
  hand: [
    { key: "fits_robots", label: "Fits robots", both: "fit the" },
    { key: "actuators", label: "Actuators" },
    { key: "sensors", label: "Sensors" },
    { key: "drivers", label: "Motor drivers" },
  ],
  driver: [
    { key: "drives_actuators", label: "Drives actuators", both: "drive" },
    { key: "drives_robots", label: "Drives robots", both: "drive" },
    { key: "drives_hands", label: "Drives hands", both: "drive" },
  ],
};

export type VsItem = {
  kind: VsKind;
  /** record id ("unitree/g1") */
  id: string;
  /** the sub-type: robot type, actuator class, hand or driver kind */
  sub: string;
  maker: string;
  /** the maker's slug, for "same maker" */
  vendor: string;
  /** "Unitree G1", as the MCP tools and the pages name it */
  name: string;
  /** the page path ("/robots/unitree-g1/") */
  href: string;
  doc: RecordDoc;
  prices: Price[];
  pic: Pic | null;
  /** the interactive compare sheet's id for it: a robot's slug, else its record id */
  pick: string;
  /** headline value by spec key, plus derived keys (top_torque, torque_density) */
  values: Record<string, HeadlineValue>;
};

const path = (url: string) => url.slice(SITE.url.length);

// ---------- the records ----------

const derivedFor = (a: Actuator): Record<string, HeadlineValue> => {
  const out: Record<string, HeadlineValue> = {};
  const top = topTorque(a);
  const src = (h: { claim: { source: string } }) => (a.sources[h.claim.source] as { url: string; page?: string } | undefined);
  if (top) {
    const s = src(top);
    out.top_torque = { value: top.value, kind: top.claim.kind, voltage_v: top.voltage, disputed: top.disputed || undefined, claims: top.total, source: top.claim.source, source_url: s?.page ?? s?.url, quote: top.claim.quote, note: top.basis === "stall" ? "stall torque: no peak figure published" : undefined };
  }
  const d = torqueDensity(a);
  if (d) out.torque_density = { value: Number(d.value.toPrecision(3)), kind: "derived", claims: 0, source: "", note: "worked out here: top torque over mass" };
  return out;
};

let memoItems: VsItem[] | null = null;
export const vsItems = (): VsItem[] =>
  (memoItems ??= (() => {
    const docs = new Map(records().map((d) => [`${d.kind}:${d.id}`, d]));
    const out: VsItem[] = [];
    for (const r of robots) {
      const doc = docs.get(`robot:${r.record!.id}`);
      if (doc) out.push({ kind: "robot", id: doc.id, sub: r.record!.type, maker: r.record!.vendor, vendor: r.vendor!, name: doc.name, href: path(doc.url), doc, prices: r.record!.prices ?? [], pic: robotPic(r.slug), pick: r.slug, values: { ...doc.headline } });
    }
    for (const a of actuators) {
      const doc = docs.get(`actuator:${a.id}`);
      if (doc) out.push({ kind: "actuator", id: a.id, sub: a.class ?? "other", maker: a.vendor, vendor: a.id.split("/")[0], name: doc.name, href: path(doc.url), doc, prices: a.prices ?? [], pic: actuatorPic(a.id), pick: a.id, values: { ...doc.headline, ...derivedFor(a) } });
    }
    for (const h of hands) {
      const doc = docs.get(`hand:${h.id}`);
      if (doc) out.push({ kind: "hand", id: h.id, sub: h.kind, maker: h.vendor, vendor: h.id.split("/")[0], name: doc.name, href: path(doc.url), doc, prices: h.prices ?? [], pic: handPic(h.id), pick: h.id, values: { ...doc.headline } });
    }
    for (const d of drivers) {
      const doc = docs.get(`driver:${d.id}`);
      if (doc) out.push({ kind: "driver", id: d.id, sub: d.kind, maker: d.vendor, vendor: d.id.split("/")[0], name: doc.name, href: path(doc.url), doc, prices: d.prices ?? [], pic: driverPic(d.id), pick: d.id, values: { ...doc.headline } });
    }
    return out;
  })());

// ---------- the rows ----------

export type VsCell = { text: string; value: number; href?: string; quote?: string; disputed: boolean; derived: boolean; note?: string; voltage?: number };
export type VsRow = { key: string; label: string; unit: string; a: VsCell | null; b: VsCell | null };
export type VsGroup = { title: string; rows: VsRow[] };

const cell = (v: HeadlineValue | undefined, scale = 1, unit = ""): VsCell | null =>
  v
    ? {
        text: `${fmt(v.value * scale)}${unit ? ` ${unit}` : ""}`,
        value: v.value * scale,
        href: v.source_url,
        quote: v.quote,
        disputed: !!v.disputed,
        derived: v.kind === "derived",
        note: v.note,
        voltage: v.voltage_v,
      }
    : null;

/** an actuator's two worked-out figures, ahead of its spec groups, as the compare sheet has them */
const HEAD: Record<VsKind, { key: string; label: string; unit: string }[]> = {
  robot: [],
  actuator: [
    { key: "top_torque", label: "Peak torque", unit: "N·m" },
    { key: "torque_density", label: "Torque density", unit: "N·m/kg" },
  ],
  hand: [],
  driver: [],
};

/** the side-by-side table: every spec either record has, in the kind's groups and order */
export const vsGroups = (a: VsItem, b: VsItem): VsGroup[] => {
  const { specs, groups } = TABLES[a.kind];
  const head: VsGroup = { title: "Headline", rows: HEAD[a.kind].map((h) => ({ key: h.key, label: h.label, unit: h.unit, a: cell(a.values[h.key], 1, h.unit), b: cell(b.values[h.key], 1, h.unit) })) };
  // peak torque is already the headline row on an actuator's sheet
  const skip = new Set(a.kind === "actuator" ? ["peak_torque_nm"] : []);
  const rest = groups.map((g) => ({
    title: g.title,
    rows: g.keys
      .filter((k) => !skip.has(k))
      .map((k) => {
        const s = specs[k] ?? { label: k, unit: "" };
        return { key: k, label: s.label, unit: s.unit, a: cell(a.values[k], s.scale, s.unit), b: cell(b.values[k], s.scale, s.unit) };
      }),
  }));
  return [head, ...rest].map((g) => ({ ...g, rows: g.rows.filter((r) => r.a || r.b) })).filter((g) => g.rows.length);
};

const shared = (a: VsItem, b: VsItem) => vsGroups(a, b).flatMap((g) => g.rows).filter((r) => r.a && r.b);

// ---------- the pairs ----------

const sizeOf = (x: VsItem) => Object.fromEntries(SIZE[x.kind].flatMap((k) => (x.values[k] && x.values[k].value > 0 ? [[k, Math.log(x.values[k].value)]] : [])));
/** mean distance on a log scale over the size specs both have; Infinity when they share none */
const distance = (a: VsItem, b: VsItem) => {
  const [sa, sb] = [sizeOf(a), sizeOf(b)];
  const keys = Object.keys(sa).filter((k) => k in sb);
  return keys.length ? keys.reduce((s, k) => s + Math.abs(sa[k] - sb[k]), 0) / keys.length : Infinity;
};

export type VsPair = { slug: string; a: VsItem; b: VsItem; why: ("same maker" | "nearest rival" | "named together")[] };

// "G1+" is not the G1: a plus is spelled out, as the MCP search reads it
const slugOf = (x: VsItem) => slugify(x.name.replace(/\+/g, " plus "));

let memoPairs: VsPair[] | null = null;
export const vsPairs = (): VsPair[] =>
  (memoPairs ??= (() => {
    const items = vsItems();
    const pairs = new Map<string, VsPair>();
    const add = (x: VsItem, y: VsItem, why: VsPair["why"][number]) => {
      if (x === y || x.kind !== y.kind || x.sub !== y.sub) return;
      if (slugOf(x) === slugOf(y)) return;
      if (shared(x, y).length < MIN_SHARED) return;
      const [a, b] = slugOf(x) < slugOf(y) ? [x, y] : [y, x];
      const slug = `${slugOf(a)}-vs-${slugOf(b)}`;
      const p = pairs.get(slug) ?? { slug, a, b, why: [] };
      if (p.a !== a || p.b !== b) throw new Error(`vs: two pairs would share /compare/${slug}/`);
      if (!p.why.includes(why)) p.why.push(why);
      pairs.set(slug, p);
    };
    const nearest = (x: VsItem, pool: VsItem[], n: number) =>
      pool
        .filter((y) => y !== x && y.kind === x.kind && y.sub === x.sub && shared(x, y).length >= MIN_SHARED)
        .map((y) => ({ y, d: distance(x, y) }))
        .filter((e) => Number.isFinite(e.d))
        .sort((p, q) => p.d - q.d || p.y.name.localeCompare(q.y.name))
        .slice(0, n)
        .map((e) => e.y);
    for (const x of items) {
      const family = items.filter((y) => y.vendor === x.vendor && y.kind === x.kind && y.sub === x.sub);
      for (const y of nearest(x, family, family.length <= FAMILY ? FAMILY : SIBLINGS)) add(x, y, "same maker");
      for (const y of nearest(x, items.filter((y) => y.vendor !== x.vendor), RIVALS)) add(x, y, "nearest rival");
    }
    // hands a robot's record offers side by side (its standard hand and its options)
    const handItem = new Map(items.filter((x) => x.kind === "hand").map((x) => [x.id, x]));
    for (const r of robots) {
      const hs = (r.record!.hands ?? []).flatMap((h) => (h.hand && handItem.get(h.hand) ? [handItem.get(h.hand)!] : []));
      for (let i = 0; i < hs.length; i++) for (let j = i + 1; j < hs.length; j++) add(hs[i], hs[j], "named together");
    }
    // no two pages may share an address, across kinds too
    const seen = new Set<string>();
    for (const p of pairs.values()) {
      if (seen.has(p.slug)) throw new Error(`vs: duplicate /compare/${p.slug}/`);
      seen.add(p.slug);
    }
    return [...pairs.values()].sort((p, q) => p.slug.localeCompare(q.slug));
  })());

/** a record's comparison pages, nearest first: for "Compare with …" on its own page */
export const vsOf = (kind: VsKind, id: string): { href: string; other: VsItem; pair: VsPair }[] => {
  const me = vsItems().find((x) => x.kind === kind && x.id === id);
  if (!me) return [];
  return vsPairs()
    .filter((p) => p.a === me || p.b === me)
    .map((p) => ({ href: vsHref(p.slug), other: p.a === me ? p.b : p.a, pair: p }))
    .sort((p, q) => distance(me, p.other) - distance(me, q.other) || p.other.name.localeCompare(q.other.name));
};

export const vsHref = (slug: string) => `${COMPARE}${slug}/`;

/** the interactive sheet with both picked */
export const vsSheetHref = (p: VsPair) => {
  const ids = [p.a.pick, p.b.pick];
  return { robot: compareRobotsHref, actuator: compareHref, hand: compareHandsHref, driver: compareDriversHref }[p.a.kind](ids);
};

// ---------- the words ----------

/** "humanoid", "integrated rotary actuator", "dexterous hand", "BLDC controller" */
export const subLabel = (x: VsItem): string => {
  if (x.kind === "robot") return TYPE_LABEL[x.sub] ?? x.sub;
  if (x.kind === "hand") return (HAND_KIND_LABEL[x.sub] ?? x.sub).toLowerCase();
  if (x.kind === "driver") return DRIVER_KIND_LABEL[x.sub] ?? x.sub;
  return x.sub === "smart_servo" ? "smart servo" : "actuator";
};
const plural = (s: string) => (/(x|s|ch)$/.test(s) ? `${s}es` : `${s}s`);

/** the second name without the maker when both share it: "Unitree G1 vs H1" */
export const shortPair = (p: VsPair) => {
  const m = p.a.name.split(" ")[0];
  return p.a.vendor === p.b.vendor && p.b.name.startsWith(`${m} `) ? `${p.a.name} vs ${p.b.name.slice(m.length + 1)}` : `${p.a.name} vs ${p.b.name}`;
};
/** a name without its maker, where the other record shares the maker */
const bare = (x: VsItem, same: boolean) => {
  const m = x.name.split(" ")[0];
  return same && x.name.startsWith(`${m} `) ? x.name.slice(m.length + 1) : x.name;
};

export type VsPrice = { text: string; amount: number; currency: string; seller?: string; href?: string; quote?: string };
export const priceOf = (x: VsItem): VsPrice | null => {
  const p = lowestPrice(x.prices);
  if (!p) return null;
  const s = x.doc.record && (x.doc.record as { sources?: Record<string, { url: string; page?: string }> }).sources?.[p.source];
  return { text: money(p.amount, p.currency), amount: p.amount, currency: p.currency, seller: p.seller, href: s?.page ?? s?.url, quote: p.quote };
};

export type VsRelated = { label: string; a: Ref[]; b: Ref[]; both: Set<string>; both_say?: string };
export const vsRelated = (p: VsPair): VsRelated[] =>
  RELATED[p.a.kind]
    .map(({ key, label, both: both_say }) => {
      const a = p.a.doc.related[key] ?? [];
      const b = p.b.doc.related[key] ?? [];
      const ids = new Set(a.map((r) => `${r.kind}:${r.id}`));
      return { label, a, b, both_say, both: new Set(b.map((r) => `${r.kind}:${r.id}`).filter((k) => ids.has(k))) };
    })
    .filter((r) => r.a.length || r.b.length);

/** how to say which is more, for specs where "more" reads plainly; the rest state both figures only */
const HOW: Record<string, "more" | "higher" | string> = {
  height_mm: "is taller",
  mass_kg: "is heavier",
  mass_g: "is heavier",
  length_mm: "is longer",
  width_mm: "is wider",
  outer_diameter_mm: "is wider",
  dof: "more",
  actuated_dof: "more",
  fingers: "more",
  axes: "more",
  tactile_sensors: "more",
  payload_kg: "higher",
  reach_mm: "has the longer reach",
  runtime_h: "has the longer run time",
  battery_wh: "has the bigger battery",
  walking_speed_m_s: "higher",
  peak_joint_torque_nm: "higher",
  top_torque: "higher",
  torque_density: "higher",
  rated_torque_nm: "higher",
  stall_torque_nm: "higher",
  no_load_speed_rpm: "higher",
  rated_speed_rpm: "higher",
  rated_power_w: "higher",
  fingertip_force_n: "higher",
  grip_force_n: "higher",
  stroke_mm: "has the longer stroke",
  continuous_current_a: "higher",
  peak_current_a: "higher",
  continuous_power_w: "higher",
  peak_power_w: "higher",
  current_loop_khz: "has the faster current loop",
  velocity_loop_khz: "has the faster velocity loop",
  position_loop_khz: "has the faster position loop",
};

// "PWM frequency" keeps its capitals
const lower = (s: string) => (/^[A-Z]{2}/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));
const listOf = (xs: string[]) => (xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

/**
 * "What's different", from the values on file and nothing else: each sentence states the figures it
 * compares (both of them), says which is higher, and notes a figure its sources disagree on. Prices
 * are compared only in the same currency. Only rows where both records have a value are compared.
 */
export const vsSummary = (p: VsPair): string[] => {
  const same = p.a.vendor === p.b.vendor;
  const [na, nb] = [bare(p.a, same), bare(p.b, same)];
  const out: string[] = [];
  const word = plural(subLabel(p.a));
  out.push(same ? `Both are ${word} made by ${p.a.maker}.` : `Both are ${word}: the ${na} is made by ${p.a.maker}, the ${nb} by ${p.b.maker}.`);

  const [pa, pb] = [priceOf(p.a), priceOf(p.b)];
  if (pa && pb && pa.currency === pb.currency) {
    if (pa.amount === pb.amount) out.push(`Both list from ${pa.text}.`);
    else {
      const [lo, hi] = pa.amount < pb.amount ? [[na, pa], [nb, pb]] as const : [[nb, pb], [na, pa]] as const;
      out.push(`The ${lo[0]} lists from ${lo[1].text}, the ${hi[0]} from ${hi[1].text}.`);
    }
  } else if (pa || pb) {
    const parts = [pa && `the ${na} lists from ${pa.text}`, pb && `the ${nb} from ${pb.text}`].filter(Boolean) as string[];
    out.push(`${parts.join(", ")}${pa && pb ? "" : `; no price is on record for the ${pa ? nb : na}`}.`.replace(/^./, (c) => c.toUpperCase()));
  }

  const rows = vsGroups(p.a, p.b).flatMap((g) => g.rows);
  const both = rows.filter((r) => r.a && r.b);
  const alike = both.filter((r) => r.a!.value === r.b!.value);
  const differ = both.filter((r) => r.a!.value !== r.b!.value);
  const flag = (r: VsRow) => {
    const d = [r.a!.disputed && na, r.b!.disputed && nb].filter(Boolean) as string[];
    return d.length ? ` (sources disagree on the ${listOf(d)}'s figure)` : "";
  };
  for (const r of differ.slice(0, 6)) {
    const [hi, lo] = r.a!.value > r.b!.value ? ([[na, r.a!], [nb, r.b!]] as const) : ([[nb, r.b!], [na, r.a!]] as const);
    const ratio = lo[1].value > 0 ? hi[1].value / lo[1].value : 0;
    const times = ratio >= 1.5 ? `, ${fmt(Number(ratio.toPrecision(2)))} times as much` : "";
    const how = HOW[r.key];
    out.push(
      how
        ? `The ${hi[0]} ${how === "more" ? `has more ${lower(r.label)}` : how === "higher" ? `has the higher ${lower(r.label)}` : how}: ${hi[1].text} against ${lo[1].text}${times}${flag(r)}.`
        : // no word for which way is more (repeatability, a minimum voltage): both figures, nothing else
          `${r.label}: ${r.a!.text} for the ${na}, ${r.b!.text} for the ${nb}${flag(r)}.`,
    );
  }
  if (alike.length) out.push(`They share the same ${listOf(alike.slice(0, 4).map((r) => `${lower(r.label)} (${r.a!.text})`))}.`);

  const onlyA = rows.filter((r) => r.a && !r.b).map((r) => lower(r.label));
  const onlyB = rows.filter((r) => r.b && !r.a).map((r) => lower(r.label));
  if (onlyA.length) out.push(`Only the ${na} has ${onlyA.length === 1 ? "a figure" : "figures"} on record for ${listOf(onlyA.slice(0, 4))}${onlyA.length > 4 ? ` and ${onlyA.length - 4} more` : ""}.`);
  if (onlyB.length) out.push(`Only the ${nb} has ${onlyB.length === 1 ? "a figure" : "figures"} on record for ${listOf(onlyB.slice(0, 4))}${onlyB.length > 4 ? ` and ${onlyB.length - 4} more` : ""}.`);

  for (const rel of vsRelated(p)) {
    const names = [...new Set(rel.a.filter((r) => rel.both.has(`${r.kind}:${r.id}`)).map((r) => r.name))];
    if (!names.length) continue;
    const list = `${listOf(names.slice(0, 3))}${names.length > 3 ? ` and ${names.length - 3} more` : ""}`;
    out.push(rel.both_say ? `Both ${rel.both_say} ${list}.` : `Both have ${list} among their ${lower(rel.label)}.`);
  }
  return out;
};

/** the page's one-line description, for search results and the card */
export const vsDescription = (p: VsPair) => {
  const rows = shared(p.a, p.b).slice(0, 4).map((r) => lower(r.label));
  const price = priceOf(p.a) || priceOf(p.b) ? ["price"] : [];
  return `${p.a.name} vs ${p.b.name}, side by side: ${listOf([...price, ...rows])}, and what each is built from or used in, every value linked to its source.`;
};
