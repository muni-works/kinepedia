// The glossary: every term the site uses, one short entry each, one page each at
// /learn/glossary/<slug>/ (slug = slugify(term), so termHref(slugify(label)) from any page
// resolves). Spec entries take their words from lib/specs (the same words as the actuator
// pages) and robot spec labels from lib/kit; concept entries are the wording the glossary has
// always had. Every figure a term page shows is worked out here from the records.
import { slugify, actuatorHref, robotHref } from "./routes";
import { actuators, shortVendor, type Actuator } from "./data";
import { robots } from "./robots";
import { headline, torqueDensity, QDD_NOTE } from "./headline";
import { SPECS, SPEC_GROUPS, ATTRIBUTES, INTERFACES } from "./specs";
import { ROBOT_SPECS } from "./kit";
import { median } from "./stats";
import { ROBOT_TERMS } from "./terms/robots";
import { ON_BOARD_TERMS } from "./terms/on-board";
import { SOFTWARE_TERMS } from "./terms/software";
import { SYSTEMS_TERMS } from "./terms/systems";
import { TERMS_ZH } from "./terms/zh";
import { isZh } from "./i18n";

export type TopicKey = "basics" | "robots" | "onboard" | "software" | "drives" | "torque" | "control" | "specs";
export const TERM_TOPICS: { key: TopicKey; title: string }[] = [
  { key: "basics", title: "Basics" },
  { key: "robots", title: "Robots" },
  { key: "onboard", title: "Chips and sensors" },
  { key: "software", title: "Software and models" },
  { key: "drives", title: "Drives and gearing" },
  { key: "torque", title: "Torque" },
  { key: "control", title: "Control and sensing" },
  { key: "specs", title: "Specs" },
];

/** what the database holds for a term: an actuator spec, torque density, a text attribute, or a robot spec */
export type Stat =
  | { kind: "spec"; key: string }
  | { kind: "density" }
  | { kind: "attribute"; key: string }
  | { kind: "interface"; key: string }
  | { kind: "robot"; key: string };

export type Term = {
  term: string;
  slug: string;
  topic: TopicKey;
  text: string;
  unit?: string;
  /** the formula, where the site states one */
  formula?: string;
  /** a line under the formula, in the guide's own words */
  formulaNote?: string;
  /** the guide that covers it */
  guide?: string;
  /** the actuator list that goes with it (lib/topics slug) */
  list?: string;
  /** the spec group it belongs to, for related terms */
  group?: string;
  stat?: Stat;
  /** the cheapest/smallest end is the interesting one: the top five are the lowest */
  low?: boolean;
  /** robot datasheets also label a spec with this term (Mass, Height) */
  robot?: boolean;
};

const sentence = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`);

// Concepts: the glossary's own wording, unchanged.
const CONCEPTS: Omit<Term, "slug">[] = [
  { term: "Actuator", topic: "basics", text: "A motor, gearbox, position sensor and driver in one unit, commanded over a bus. Also called an integrated joint module.", guide: "choosing-an-actuator" },
  { term: "Quasi-direct drive (QDD)", topic: "drives", text: `A large motor with a low-ratio gearbox, back-drivable and suited to force control. ${QDD_NOTE}, as this site marks it.`, guide: "quasi-direct-drive", list: "qdd" },
  { term: "Back-drivability", topic: "drives", text: "How easily the output can be turned by an outside force, which turns the motor back. Low gear ratios back-drive easily; high-ratio harmonic, cycloidal and spur drives resist it.", guide: "quasi-direct-drive" },
  { term: "Planetary gearbox", topic: "drives", text: "A sun gear, planet gears and a ring gear. Compact and efficient; one stage gives about 3:1 to 10:1.", guide: "gear-types", list: "planetary" },
  { term: "Harmonic drive", topic: "drives", text: "Also strain wave gearing. A flexing toothed cup gives very high ratios with almost no backlash.", guide: "gear-types", list: "harmonic" },
  { term: "Cycloidal drive", topic: "drives", text: "A lobed disc rolling around pins. High ratio, low backlash, good shock tolerance.", guide: "gear-types", list: "cycloidal" },
  {
    term: "Torque density",
    topic: "torque",
    text: "Top torque divided by mass, in N·m/kg. The headline comparison for legged robots.",
    unit: "N·m/kg",
    formula: "torque density (N·m/kg) = top torque (N·m) ÷ mass (kg)",
    formulaNote: "Top torque is the vendor's peak torque, or stall torque when no peak is published.",
    guide: "torque-density",
    list: "high-torque-density",
    group: "Torque",
    stat: { kind: "density" },
  },
  { term: "Stall", topic: "torque", text: "The motor held at zero speed under power. Stall torque is the torque it makes there; sustained stall overheats a motor.", guide: "torque-ratings", group: "Torque" },
  { term: "Proprioceptive actuation", topic: "control", text: "Estimating output torque from motor current instead of a torque sensor, which works when the gearbox loses little.", guide: "quasi-direct-drive" },
  { term: "Field-oriented control (FOC)", topic: "control", text: "The usual way an actuator's driver runs a brushless motor: controlling the current vector to the rotor's position for smooth torque." },
  { term: "Dual encoder", topic: "control", text: "Position sensors on both the motor and the output, so the output position is known exactly at power-up and through backlash.", group: "Feedback" },
];

// Bus descriptions: the wording of the buses guide's table (it reads them from here).
export const BUS_TEXT: Record<string, string> = {
  can: "Two-wire differential bus, robust to noise, many devices on one pair. Classic CAN tops out at 1 Mbit/s with 8-byte frames, enough for a handful of joints at a few hundred hertz.",
  can_fd: "CAN with a faster data phase (commonly 5 Mbit/s or more) and frames up to 64 bytes. Same wiring, more joints or faster control loops per bus.",
  ethercat: "Industrial Ethernet with fixed, very short cycle times and precise synchronisation across many devices. Needs a master that supports it; common in commercial humanoids and industrial arms.",
  rs485: "Differential serial, multi-drop, simple and cheap. Speed depends on the device, from hundreds of kbit/s to several Mbit/s. The protocol on top is usually the vendor's own.",
  ttl: "Single-wire, half-duplex logic-level serial, the hobby and educational servo standard. Easy to drive from a microcontroller; less tolerant of long cables and noise.",
  uart: "Point-to-point serial, often for setup or debugging rather than control of many joints.",
  pwm: "A pulse width sets the target position. No feedback, one wire per servo; the old RC standard.",
  // written for the glossary: the only interface the guide's table does not describe
  usb: "A communication interface, usually for setup and configuration from a computer.",
};

// Robot spec labels with no actuator spec of the same name: written for the glossary so each
// robot datasheet label has a page.
const ROBOT_TEXT: Record<string, string> = {
  dof: "How many independent joints the robot has",
  payload_kg: "Load the robot can carry, as the vendor states it",
  walking_speed_m_s: "How fast the robot walks",
  battery_wh: "Energy the battery stores",
  runtime_h: "How long the robot runs on one charge",
  peak_joint_torque_nm: "Most torque any one of the robot's joints gives, as the vendor states it",
  repeatability_mm: "How closely an arm returns to the same pose, given as a ± figure. Vendors test it different ways, and some call it accuracy",
};

// lowest first: for these, the small end is the one people look for
const LOW = new Set(["mass_g", "backlash_arcmin", "backdrive_torque_nm", "no_load_current_a", "standby_current_a", "inertia_kg_m2", "operating_temp_min_c", "length_mm", "outer_diameter_mm", "width_mm", "height_mm"]);
const GUIDE_OF: Record<string, string> = {
  peak_torque_nm: "torque-ratings",
  rated_torque_nm: "torque-ratings",
  stall_torque_nm: "torque-ratings",
  gear_ratio: "gear-types",
  backlash_arcmin: "gear-types",
  no_load_speed_rpm: "choosing-an-actuator",
  mass_g: "torque-density",
};
const groupOf = (key: string) => SPEC_GROUPS.find((g) => g.keys.includes(key))?.title;

const specTerms: Omit<Term, "slug">[] = Object.entries(SPECS).map(([key, s]) => ({
  term: s.label,
  topic: "specs",
  text: sentence(s.desc),
  unit: s.unit.trim() || undefined,
  guide: GUIDE_OF[key] ?? "reading-datasheets",
  group: groupOf(key),
  stat: { kind: "spec", key },
  low: LOW.has(key),
  robot: Object.values(ROBOT_SPECS).some((r) => slugify(r.label) === slugify(s.label)),
}));
const attributeTerms: Omit<Term, "slug">[] = Object.entries(ATTRIBUTES).map(([key, s]) => ({
  term: s.label,
  topic: "specs",
  text: sentence(s.desc),
  guide: "reading-datasheets",
  group: "Attributes",
  stat: { kind: "attribute", key },
}));
const busTerms: Omit<Term, "slug">[] = Object.entries(INTERFACES).map(([key, label]) => ({
  term: label,
  topic: "control",
  text: BUS_TEXT[key],
  guide: "communication-buses",
  list: key.replace("_", "-"),
  group: "Buses",
  stat: { kind: "interface", key },
}));
const robotTerms: Omit<Term, "slug">[] = Object.entries(ROBOT_SPECS)
  // a label with an actuator spec or a written term of the same name (Reach) links to that page
  .filter(([, s]) => !Object.values(SPECS).some((a) => slugify(a.label) === slugify(s.label)))
  .filter(([, s]) => ![...CONCEPTS, ...ROBOT_TERMS, ...ON_BOARD_TERMS, ...SOFTWARE_TERMS, ...SYSTEMS_TERMS].some((t) => slugify(t.term) === slugify(s.label)))
  .map(([key, s]) => ({
    term: s.label,
    topic: "specs",
    text: sentence(ROBOT_TEXT[key] ?? s.label),
    unit: s.unit || undefined,
    group: "Robots",
    stat: { kind: "robot", key },
  }));

const ALL = [...CONCEPTS, ...ROBOT_TERMS, ...ON_BOARD_TERMS, ...SOFTWARE_TERMS, ...SYSTEMS_TERMS, ...specTerms, ...attributeTerms, ...busTerms, ...robotTerms].map((t) => ({ ...t, slug: slugify(t.term) }));
const order = TERM_TOPICS.map((t) => t.key);
/** every term, in glossary order: by topic, concepts before specs */
export const TERMS: Term[] = ALL.sort((a, b) => order.indexOf(a.topic) - order.indexOf(b.topic));

{
  const seen = new Set<string>();
  for (const t of TERMS) {
    if (seen.has(t.slug)) throw new Error(`glossary: two terms share the slug "${t.slug}"`);
    seen.add(t.slug);
  }
}

export const termBySlug = (slug: string) => TERMS.find((t) => t.slug === slug);
/** a term's words in the page's edition: its name, definition and formula from terms/zh.ts on a zh page */
export const localTerm = (t: Term): Term => (isZh() && TERMS_ZH[t.slug] ? { ...t, ...TERMS_ZH[t.slug] } : t);
/** a term by its name or any spelling that slugifies the same; throws so a guide can't link a missing term */
export const term = (name: string): Term => {
  const t = termBySlug(slugify(name));
  if (!t) throw new Error(`glossary: no term "${name}" (slug "${slugify(name)}")`);
  return t;
};

/** terms that go with this one: same spec group, or same guide, in glossary order */
const groups = (t: Term) => [t.group, ...(t.robot ? ["Robots"] : [])].filter(Boolean);
/** terms that go with this one: those its formula names, then its nearest neighbours in the same
 * spec group (or concepts under the same guide), in glossary order */
export const related = (t: Term, n = 6) => {
  const named = TERMS.filter((o) => o !== t && t.formula && new RegExp(`\\b${o.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(`${t.formula} ${t.formulaNote ?? ""}`));
  const at = TERMS.indexOf(t);
  const near = TERMS.filter(
    (o) =>
      o !== t &&
      (groups(t).some((g) => groups(o).includes(g)) || (t.guide && o.guide === t.guide && o.topic !== "specs" && t.topic !== "specs")),
  ).sort((x, y) => Math.abs(TERMS.indexOf(x) - at) - Math.abs(TERMS.indexOf(y) - at));
  return [...new Set([...named, ...near])].slice(0, n).sort((x, y) => TERMS.indexOf(x) - TERMS.indexOf(y));
};

// ---------- what the database holds ----------

export type Point = { id: string; name: string; vendor: string; href: string; card?: string; value: number };
export type Distribution = {
  noun: "actuators" | "robots";
  /** records with a value, highest first (lowest first when the term is `low`) */
  points: Point[];
  total: number;
  min: number;
  max: number;
  median: number;
  /** spread is wide enough that a log axis reads better */
  log: boolean;
  /** 0..1 position on the strip */
  at: (v: number) => number;
};

const actuatorPoint = (a: Actuator, value: number): Point => ({
  id: a.id,
  name: `${a.model}${a.variant ? ` ${a.variant}` : ""}`,
  vendor: shortVendor(a.vendor),
  href: actuatorHref(a.id),
  card: a.id,
  value,
});

const build = (t: Term, noun: Distribution["noun"], total: number, pts: Point[]): Distribution | null => {
  if (!pts.length) return null;
  const vals = pts.map((p) => p.value);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const log = min > 0 && max / min >= 30;
  const at = (v: number) => {
    if (max === min) return 0.5;
    return log ? (Math.log(v) - Math.log(min)) / (Math.log(max) - Math.log(min)) : (v - min) / (max - min);
  };
  const points = [...pts].sort((x, y) => (t.low ? x.value - y.value : y.value - x.value));
  return { noun, points, total, min, max, median: median(vals), log, at };
};

/** the numbers behind a term with a numeric stat, from the records; null for anything else */
export const distribution = (t: Term): Distribution | null => {
  const s = t.stat;
  if (!s) return null;
  if (s.kind === "spec") {
    const pts = actuators.flatMap((a) => {
      const h = headline(a, s.key);
      return h ? [actuatorPoint(a, h.value)] : [];
    });
    return build(t, "actuators", actuators.length, pts);
  }
  if (s.kind === "density") {
    const pts = actuators.flatMap((a) => {
      const d = torqueDensity(a);
      return d ? [actuatorPoint(a, d.value)] : [];
    });
    return build(t, "actuators", actuators.length, pts);
  }
  if (s.kind === "robot") {
    const scale = ROBOT_SPECS[s.key].scale ?? 1;
    const withRecord = robots.filter((r) => r.record);
    const pts = withRecord.flatMap((r) => {
      const h = headline(r.record!, s.key);
      return h ? [{ id: r.slug, name: r.name, vendor: "", href: robotHref(r.slug), value: h.value * scale }] : [];
    });
    return build(t, "robots", withRecord.length, pts);
  }
  return null;
};

/** how many records state a term: numeric specs, attributes and buses alike */
export const coverage = (t: Term): { n: number; total: number; noun: string } | null => {
  const s = t.stat;
  if (!s) return null;
  if (s.kind === "attribute") return { n: actuators.filter((a) => a.attributes?.[s.key]?.length).length, total: actuators.length, noun: "actuators" };
  if (s.kind === "interface") return { n: actuators.filter((a) => (a.interfaces ?? []).includes(s.key)).length, total: actuators.length, noun: "actuators" };
  const d = distribution(t);
  if (d) return { n: d.points.length, total: d.total, noun: d.noun };
  const total = s.kind === "robot" ? robots.filter((r) => r.record).length : actuators.length;
  return { n: 0, total, noun: s.kind === "robot" ? "robots" : "actuators" };
};

/** a figure short enough for an axis or a rail: whole above 10, two significant digits below */
export const short = (n: number): string => {
  const abs = Math.abs(n);
  if (abs >= 10) return String(Math.round(n));
  if (abs === 0) return "0";
  return String(Number(n.toPrecision(2)));
};
