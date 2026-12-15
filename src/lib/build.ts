// The build-a-robot parts bill (/build/): what the page's island needs from the records, made slim
// at build time so the client never loads a record. Each priced item carries one listing, the one
// the product pages headline (lib/price lowestPrice), with its seller, store link and the date it
// was read. Nothing is converted, estimated or filled in: an item without a listing has no price,
// and the page shows a dot for it. Presets are made from robot records, and say where their
// counts come from.
import { actuators, parts, robotRecords, shortVendor, type Actuator, type Price, type Source } from "./data";
import { hands, handModel } from "./hands";
import { drivers, driverModel } from "./drivers";
import { headline, topTorque } from "./headline";
import { lowestPrice } from "./price";
import { listings } from "./product";
import { robots } from "./robots";
import { BUILD, robotHref } from "./routes";

/** the one listing a line is priced from: amount, currency, seller, store link, date read, what it
 *  includes; q: the same seller's volume prices, per unit, from n units up */
export type BuildPrice = { a: number; c: string; s: string; u: string; sp?: 1; r: string; x?: string; nd?: 1; q?: { n: number; a: number }[] };
/** a pickable item: id, name, short vendor, price, mass in g, top torque in N·m (and whether that is stall torque), axes for drivers */
export type BuildItem = { i: string; n: string; v: string; p?: BuildPrice; m?: number; t?: number; ts?: 1; ax?: number; b?: { l: string; u: string } };

/** a listing sold without its driver board: the store's own words in `includes`. Matched tightly,
 *  so "NOT Include" (a USB-CAN adapter) and "No brake" don't count */
const NO_DRIVER = /driver board:\s*no\b|w\/o driver|without driver/i;

type Listing = Price & { quantity?: number };
type Priced = { id: string; sources: Record<string, Source>; prices?: Listing[] };
const priceOf = (rec: Priced): BuildPrice | undefined => {
  // a volume price (quantity 10, 100) is per unit only from that many up, so the line's price is
  // a single-unit listing; the same seller's volume tiers ride along and apply when the count reaches them
  const all = rec.prices ?? [];
  const units = all.filter((x) => !x.quantity || x.quantity === 1);
  const p = lowestPrice(units.length ? units : all);
  if (!p) return undefined;
  const l = listings(rec).find((x) => x.source === p.source && x.amount === p.amount && x.currency === p.currency);
  const s = rec.sources[p.source];
  const q = all
    .filter((x) => x.quantity && x.quantity > 1 && x.currency === p.currency && x.source === p.source && x.amount < p.amount)
    .map((x) => ({ n: x.quantity!, a: x.amount }))
    .sort((x, y) => x.n - y.n);
  return {
    a: p.amount,
    c: p.currency,
    s: l?.seller ?? p.seller ?? "",
    u: l?.url ?? s.url,
    ...(l?.sponsored ? { sp: 1 as const } : {}),
    r: s.retrieved,
    ...(p.includes ? { x: p.includes } : {}),
    ...(p.includes && NO_DRIVER.test(p.includes) ? { nd: 1 as const } : {}),
    ...(q.length ? { q } : {}),
  };
};
const num = (h: { value: number } | null | undefined) => (h ? Number(h.value.toPrecision(6)) : undefined);
const clean = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

const actuatorName = (a: Actuator) => `${a.model}${a.variant ? ` ${a.variant}` : ""}`;
export const buildActuators: BuildItem[] = actuators.map((a) => {
  const top = topTorque(a);
  return clean({ i: a.id, n: actuatorName(a), v: shortVendor(a.vendor), p: priceOf(a), m: num(headline(a, "mass_g")), t: num(top), ts: top?.basis === "stall" ? (1 as const) : undefined });
});
export const buildDrivers: BuildItem[] = drivers.map((d) =>
  clean({ i: d.id, n: driverModel(d), v: shortVendor(d.vendor), p: priceOf(d), m: d.specs ? num(headline(d, "mass_g")) : undefined, ax: d.specs ? num(headline(d, "axes")) : undefined }),
);
export const buildHands: BuildItem[] = hands.map((h) => clean({ i: h.id, n: handModel(h), v: shortVendor(h.vendor), p: priceOf(h), m: h.specs ? num(headline(h, "mass_g")) : undefined }));

// chips and sensors: only parts a source names by make or model (a generic "IMU" can't be bought).
// Part records carry no prices today, so these lines show a dot and the part's buy link when it
// has one; a `prices` list on a part record would be picked up here.
const partItems = (kind: "chips" | "sensors"): BuildItem[] =>
  parts
    .filter((p) => p.kind === kind && !p.generic)
    .map((p) => {
      const buy = p.links?.find((l) => l.kind === "buy");
      const priced = p as typeof p & { sources?: Record<string, Source>; prices?: Price[] };
      return clean({
        i: p.id,
        n: p.name,
        v: p.maker ?? "",
        p: priced.prices && priced.sources ? priceOf({ id: p.id, sources: priced.sources, prices: priced.prices }) : undefined,
        b: buy ? { l: buy.label, u: buy.url } : undefined,
      });
    })
    .sort((a, b) => `${a.v} ${a.n}`.localeCompare(`${b.v} ${b.n}`));
export const buildChips = partItems("chips");
export const buildSensors = partItems("sensors");

// ---------- the build's state, as the page's address holds it ----------
// g=<count>~<actuator>~<driver>~<label>  one per joint group
// h=<count>~<hand>                       c=<chip>         s=<count>~<sensor>  one per sensor
// Ids keep their slashes, so a shared link reads as what it is.
export type Group = { n: number; a: string; d: string; l: string };
export type BuildState = { g: Group[]; h: { n: number; i: string }; c: string; s: { n: number; i: string }[] };

const enc = (s: string) => encodeURIComponent(s).replace(/%2F/g, "/").replace(/%20/g, "+");
export const buildQuery = (st: BuildState) =>
  [
    ...st.g.map((g) => `g=${[g.n, g.a, g.d, g.l].map((x) => enc(String(x))).join("~")}`),
    ...(st.h.i && st.h.n ? [`h=${st.h.n}~${enc(st.h.i)}`] : []),
    ...(st.c ? [`c=${enc(st.c)}`] : []),
    ...st.s.filter((s) => s.i).map((s) => `s=${s.n}~${enc(s.i)}`),
  ].join("&");

// ---------- presets ----------

export type Preset = { key: string; title: string; note: string; robot: { name: string; href: string }; href: string };

const robotOf = (id: string) => robots.find((r) => r.record?.id === id);
const named = (kind: "chips" | "sensors", id?: string) => (id && parts.some((p) => p.id === id && p.kind === kind && !p.generic) ? id : "");

// The G1's record names its joint actuators from Unitree's 23-DoF simulation config, by joint-name
// pattern, not by count. The counts here expand those patterns on a two-legged, two-armed robot:
// hip pitch and hip yaw on each side and the waist (5); hip roll and knee on each side (4); three
// shoulder joints, the elbow and wrist roll on each arm (10); ankle pitch and roll on each side (4).
const G1_COUNTS: Record<string, number> = { "N7520-14.3": 5, "N7520-22.5": 4, "N5020-16": 10, "N5020-16-parallel": 4 };
const G1_PLACES: Record<string, string> = { "N7520-14.3": "hip pitch, hip yaw, waist", "N7520-22.5": "hip roll, knee", "N5020-16": "shoulder, elbow, wrist roll", "N5020-16-parallel": "ankle" };

const fromRecord = (
  key: string,
  id: string,
  title: string,
  note: string,
  count: (label: string, c?: number) => number,
  place: (label: string, where?: string) => string,
  /** parts the record lists that are alternatives to another on the list, left out */
  skip: string[] = [],
): Preset | null => {
  const rec = robotRecords.find((r) => r.id === id);
  const r = robotOf(id);
  if (!rec?.actuators?.length || !r) return null;
  const known = new Set(actuators.map((a) => a.id));
  const st: BuildState = {
    g: rec.actuators.map((x) => ({ n: count(x.label, x.count), a: x.actuator && known.has(x.actuator) ? x.actuator : "", d: "", l: place(x.label, x.where) })).filter((g) => g.n > 0),
    h: { n: 0, i: "" },
    c: named("chips", rec.chips?.flatMap((c) => [c.part, ...(c.options?.map((o) => o.part) ?? [])]).find((p) => named("chips", p))),
    s: [...new Set((rec.sensors ?? []).map((s) => s.part).filter((p): p is string => !!named("sensors", p) && !skip.includes(p!)))].map((i) => ({ n: 1, i })),
  };
  return { key, title, note, robot: { name: r.name.toLowerCase().startsWith(shortVendor(rec.vendor).toLowerCase()) ? r.name : `${shortVendor(rec.vendor)} ${r.name}`, href: robotHref(r.slug) }, href: `${BUILD}?${buildQuery(st)}` };
};

export const PRESETS: Preset[] = [
  fromRecord(
    "g1",
    "unitree/g1",
    "A G1-like humanoid",
    "23 joints, with the actuators the G1's record names. Counts expand the joint names in Unitree's simulation config; prices are a reseller's G1 spare-part listings by joint, masses a third-party teardown; the arms' N5020-16 has no price. The computer is the EDU version's Jetson Orin NX.",
    (label) => G1_COUNTS[label] ?? 0,
    (label, where) => G1_PLACES[label] ?? where ?? label,
    // the Mid-360S replaces the Mid-360 on units made after April 2026
    ["sensors/livox-mid-360s"],
  ),
  fromRecord(
    "arm",
    "the-robot-studio/so-101",
    "A 6-DoF arm",
    "Six servos, as the SO-101's bill of materials lists them. The arm's driver board, power supply and printed parts aren't in the database.",
    (_, c) => c ?? 0,
    () => "base to gripper",
  ),
  fromRecord(
    "asimov",
    "menlo-research/asimov-1",
    "An Asimov-like humanoid",
    "The actuators and counts the Asimov 1's record gives, each from its source.",
    (_, c) => c ?? 0,
    (label, where) => where ?? label,
  ),
].filter((p): p is Preset => !!p);
