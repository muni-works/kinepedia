// The figures behind the "How it fits together" guides (src/pages/learn/<slug>.astro, registered
// in lib/guides/systems.ts): robots joined to their joint counts, actuators, hands, batteries and
// payloads, every row read from the records at build time. Nothing here is typed in: a value is a
// claim's value in the unit lib/kit's ROBOT_SPECS gives, and wording is the maker's own
// (vendor_term, quote) or the record's note on the claim.
import { actuators, shortVendor, type Actuator, type Claim, type RobotRecord } from "./data";
import { robots, type Robot } from "./robots";
import { headline, topTorque } from "./headline";
import { jointActuators, usedIn } from "./product";
import { partById } from "./parts";
import { actuatorHref, partHref, robotHref, vendorHref } from "./routes";
import { median } from "./stats";

// ---------- naming and linking ----------

export const robotName = (r: Robot) => `${shortVendor(r.record!.vendor)} ${r.name}`;
export const actuatorName = (a: Actuator) => `${shortVendor(a.vendor)} ${a.model}${a.variant ? ` ${a.variant}` : ""}`;
export const robotPath = (r: Robot) => robotHref(r.slug);
export const vendorPath = (r: Robot) => vendorHref(r.vendor!);

/** one link per target per article: the first call for an address returns it, later calls undefined */
export const linker = () => {
  const seen = new Set<string>();
  return (href: string | undefined) => {
    if (!href || seen.has(href)) return undefined;
    seen.add(href);
    return href;
  };
};

/** a number as the guides print it: no trailing zeros, at most two decimals */
export const num = (n: number) => String(Math.round(n * 100) / 100);

// ---------- claims ----------

export type SpecRow = { robot: Robot; claim: Claim; wording: string; note?: string; quote?: string };
const notesOf = (c: Claim) => c.note ?? c.conditions?.note;

/** every claim for a robot spec, one row per claim, in robot order */
export const claimRows = (key: string, pool: Robot[] = robots): SpecRow[] =>
  pool.flatMap((robot) =>
    (robot.record!.specs?.[key] ?? []).map((claim) => ({ robot, claim, wording: claim.vendor_term ?? "", note: notesOf(claim), quote: claim.quote })),
  );

/** one value per robot, the site's headline rule (lib/headline) */
export const headlineRows = (key: string, pool: Robot[] = robots) =>
  pool.flatMap((robot) => {
    const h = robot.record!.specs ? headline(robot.record as RobotRecord, key) : null;
    return h ? [{ robot, value: h.value, claim: h.claim, wording: h.claim.vendor_term ?? "", note: notesOf(h.claim), quote: h.claim.quote }] : [];
  });

export const ofType = (type: RobotRecord["type"]) => robots.filter((r) => r.record!.type === type);

export const spread = (xs: number[]) => (xs.length ? { n: xs.length, min: Math.min(...xs), max: Math.max(...xs), median: median(xs) } : null);

// ---------- degrees of freedom ----------

export const dofRows = (type: RobotRecord["type"]) => headlineRows("dof", ofType(type)).sort((a, b) => b.value - a.value || robotName(a.robot).localeCompare(robotName(b.robot)));

/** humanoid DOF claims whose maker's quote breaks the count down by body part */
const PART_WORDS = /\b(legs?|arms?|head|neck|waist|torso|spine|hands?)\b/gi;
export const dofSplits = () =>
  claimRows("dof", ofType("humanoid")).filter((r) => new Set((r.quote ?? "").toLowerCase().match(PART_WORDS)?.map((w) => w.replace(/s$/, ""))).size >= 3);

// ---------- hands and grippers ----------

const HAND = /\b(hands?|grippers?|end[- ]effectors?|fingers?|fingertips?|末端执行器)\b|末端执行器/i;
const NOT_HAND = /\bhead\b/i;
export const mentionsHand = (s: string | undefined) => !!s && HAND.test(s);

/** DOF claims whose wording or note says whether hands or grippers are counted */
export const dofHandRows = () => claimRows("dof").filter((r) => mentionsHand(`${r.wording} ${r.note ?? ""}`));

/** what a DOF claim says about hands: counted, left out, or grippers counted */
export const HAND_BASES = ["hands counted", "gripper counted", "hands left out", "hands in other versions"] as const;
export const handBasis = (r: SpecRow): (typeof HAND_BASES)[number] => {
  const s = `${r.wording} ${r.note ?? ""}`.toLowerCase();
  if (/gripper/.test(s)) return "gripper counted";
  if (/includes hands|including hands|\bsum\b/.test(s)) return "hands counted";
  if (/exclud|不含|without/.test(s)) return "hands left out";
  return "hands in other versions";
};

export type JointRow = { robot?: Robot; robotLabel: string; actuator?: Actuator; label: string; where?: string; type?: string };

/** every robot–actuator pairing the sources make: robot records' actuators and actuator records' used_in */
export const pairings = (): JointRow[] => {
  const rows: JointRow[] = [];
  for (const robot of robots)
    for (const j of jointActuators(robot)) rows.push({ robot, robotLabel: robotName(robot), actuator: j.actuator, label: j.actuator ? actuatorName(j.actuator) : j.label, where: j.where, type: robot.record!.type });
  // robots named in an actuator's used_in that have no record (and so no page)
  for (const a of actuators)
    for (const u of usedIn(a))
      if (!u.href && !rows.some((r) => r.actuator?.id === a.id && r.robotLabel === u.robot)) rows.push({ robotLabel: u.robot, actuator: a, label: actuatorName(a), where: u.where });
  return rows;
};

/** actuators placed at a hand or gripper by their sources */
export const handActuators = () => pairings().filter((r) => groupsOf(r.where, r.type).some((g) => g.key === "hand"));

/** on-board sensors their robot's sources place at a hand, gripper or end effector */
export const handSensors = () =>
  robots.flatMap((robot) =>
    (robot.record!.sensors ?? []).flatMap((s) => {
      const said = `${s.where ?? ""} ${s.label}`;
      if (!mentionsHand(said) && !/tool flange/i.test(said)) return [];
      if (NOT_HAND.test(s.where ?? "") && !mentionsHand(s.where)) return [];
      if (/\bexcept\b/i.test(s.where ?? "")) return [];
      const part = s.part ? partById.get(s.part) : undefined;
      return [{ robot, label: s.label, where: s.where, part }];
    }),
  );

// ---------- where actuators sit ----------

export type JointGroup = { key: string; title: string; test: RegExp };
/** body regions, from the hand inwards; an entry can name several ("shoulder, elbow and wrist roll") */
export const JOINT_GROUPS: JointGroup[] = [
  { key: "hand", title: "Grippers and hands", test: /\b(gripper|hand|end-effector|fingers?)\b/i },
  { key: "wrist", title: "Wrists", test: /\bwrist|\bforearm|\bJ[5-7]\b|joints? [4-7]-[5-7]\b/i },
  { key: "head", title: "Neck and head", test: /\b(neck|head)\b/i },
  { key: "leg", title: "Hips, knees and ankles", test: /\b(hip|knee|ankle|legs?|collar)\b/i },
  { key: "waist", title: "Waist and torso", test: /\b(waist|torso|spine)\b/i },
  { key: "arm", title: "Shoulders and elbows", test: /\b(shoulder|elbow|upper arm|J4|joints? 1-[34]|arm joints)\b/i },
];
/** the regions a source's "where" names. A clause that names another actuator ("wrist_rotate and
 * gripper use XL430-W250") is dropped, and an arm's "waist" is its base turn, not a torso. */
export const groupsOf = (where?: string, type?: string) => {
  if (!where) return [];
  const said = where.replace(/;[^;]*\buses?\b[^;]*/gi, "");
  return JOINT_GROUPS.filter((g) => g.test.test(said) && !(g.key === "waist" && type === "arm"));
};

/** for each body region, the actuators placed there (linked records only) and their top torque */
export const jointGroups = () =>
  JOINT_GROUPS.map((g) => {
    const byId = new Map<string, Actuator>();
    for (const p of pairings()) if (p.actuator && groupsOf(p.where, p.type).some((x) => x.key === g.key)) byId.set(p.actuator.id, p.actuator);
    const list = [...byId.values()];
    const torques = list.flatMap((a) => {
      const t = topTorque(a);
      return t ? [t.value] : [];
    });
    return { ...g, actuators: list, torque: spread(torques) };
  }).filter((g) => g.actuators.length > 0);

/** robots whose sources name at least one actuator */
export const robotsWithActuators = () => robots.filter((r) => jointActuators(r).length > 0);
/** actuators tied to at least one robot */
export const actuatorsInRobots = () => actuators.filter((a) => usedIn(a).length > 0);

// ---------- batteries ----------

export const batteryRows = () => {
  const pool = robots.filter((r) => r.record!.specs?.battery_wh?.length || r.record!.specs?.runtime_h?.length);
  return pool
    .map((robot) => {
      const wh = headlineRows("battery_wh", [robot])[0];
      const h = headlineRows("runtime_h", [robot])[0];
      return { robot, wh, h, watts: wh && h ? wh.value / h.value : undefined };
    })
    .sort((a, b) => (b.h?.value ?? -1) - (a.h?.value ?? -1) || robotName(a.robot).localeCompare(robotName(b.robot)));
};
/** runtime claims whose wording or note names what the robot was doing */
const ACTIVITY = /walk|stand|static|load|idle|stand-by|active|normal use|continuous/i;
export const runtimeConditionsStated = () => claimRows("runtime_h").filter((r) => ACTIVITY.test(`${r.wording} ${r.note ?? ""} ${r.quote ?? ""}`));

// ---------- payload ----------

export type PayloadBasis = { key: string; title: string; test: RegExp };
export const PAYLOAD_BASES: PayloadBasis[] = [
  { key: "per-arm", title: "per arm", test: /per arm|single arm|单臂|한팔|arm payload|arm load|arm maximum/i },
  { key: "dual", title: "both arms together", test: /dual|both arms|合计/i },
  { key: "peak", title: "peak or maximum", test: /peak|maximum|max\b|max |up to/i },
  { key: "rated", title: "rated, nominal or continuous", test: /rated|nominal|continuous/i },
  { key: "pose", title: "at a stated reach or pose", test: /extend|stretch|reach|90 degrees|flexed|wrist cent|腕部|full range|specific poses/i },
];
export const payloadBases = (r: SpecRow) => {
  const hits = PAYLOAD_BASES.filter((b) => b.test.test(`${r.wording} ${r.note ?? ""}`));
  return hits.some((b) => b.key === "dual") ? hits.filter((b) => b.key !== "per-arm") : hits;
};
export const payloadRows = () =>
  claimRows("payload_kg").sort(
    (a, b) => a.robot.record!.type.localeCompare(b.robot.record!.type) || b.claim.value - a.claim.value || robotName(a.robot).localeCompare(robotName(b.robot)),
  );
/** payload claims whose maker's quote also states a reach */
export const reachQuotes = () => claimRows("payload_kg").filter((r) => /mm\s+(arm\s+)?reach|reach\s+\d|%\s*reach/i.test(r.quote ?? ""));

// ---------- the pages each guide explains ----------

const uniq = (xs: (string | undefined)[]) => [...new Set(xs.filter((x): x is string => !!x))];
export const ABOUT = {
  dof: () => uniq(["/robots/", ...claimRows("dof").map((r) => robotPath(r.robot))]),
  actuators: () =>
    uniq([
      "/robots/",
      "/actuators/",
      ...pairings().flatMap((p) => [p.robot && robotPath(p.robot), p.actuator && actuatorHref(p.actuator.id)]),
    ]),
  hands: () =>
    uniq([
      "/robots/",
      "/sensors/",
      ...dofHandRows().map((r) => robotPath(r.robot)),
      ...handActuators().flatMap((p) => [p.robot && robotPath(p.robot), p.actuator && actuatorHref(p.actuator.id)]),
      ...handSensors().flatMap((s) => [robotPath(s.robot), s.part && partHref(s.part.id)]),
    ]),
  battery: () => uniq(["/robots/", ...batteryRows().map((r) => robotPath(r.robot))]),
  payload: () => uniq(["/robots/", ...claimRows("payload_kg").map((r) => robotPath(r.robot))]),
};

// ---------- figure helpers ----------

/** a log10 scale from [lo, hi] onto [a, b] */
export const logScale = (lo: number, hi: number, a: number, b: number) => (v: number) => a + ((Math.log10(v) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo))) * (b - a);
/** a linear scale from [lo, hi] onto [a, b] */
export const linScale = (lo: number, hi: number, a: number, b: number) => (v: number) => a + ((v - lo) / (hi - lo)) * (b - a);
/** dots at x positions, stacked into levels where they would overlap (gap in px) */
export const stack = <T>(items: T[], x: (t: T) => number, gap = 11) => {
  const placed: { x: number; level: number }[] = [];
  return items.map((t) => {
    const at = x(t);
    let level = 0;
    while (placed.some((q) => Math.abs(q.x - at) < gap && q.level === level)) level++;
    placed.push({ x: at, level });
    return { item: t, x: at, level };
  });
};
/** round tick values for a log axis between lo and hi: 1, 2, 5 × powers of ten */
export const logTicks = (lo: number, hi: number) => {
  const out: number[] = [];
  for (let e = Math.floor(Math.log10(lo)); e <= Math.ceil(Math.log10(hi)); e++) for (const m of [1, 2, 5]) out.push(m * 10 ** e);
  return out.filter((v) => v >= lo * 0.999 && v <= hi * 1.001);
};
/** the nearest 1, 2, 5 × 10^n at or below lo and at or above hi, for a log axis */
export const logBounds = (lo: number, hi: number) => {
  const steps = (e: number) => [1, 2, 5].map((m) => m * 10 ** e);
  const cands = Array.from({ length: 12 }, (_, i) => steps(i - 4)).flat();
  return { lo: Math.max(...cands.filter((v) => v <= lo)), hi: Math.min(...cands.filter((v) => v >= hi)) };
};
