// The Learn section's guides, in reading order. The actuator guides are listed here; the other
// categories each keep theirs in src/lib/guides/<category>.ts. Guides explain concepts in general terms
// (editorial, written with care); any figure about actual actuators is computed from the
// records at build time and says so. Each guide lives at src/pages/learn/<slug>.astro.
import { actuators, shortVendor, type Actuator } from "./data";
import { isQdd, topTorque, torqueDensity } from "./headline";
import { actuatorHref } from "./routes";
import { short } from "./glossary";
import type { Guide } from "./guides/types";
import { ROBOT_GUIDES } from "./guides/robots";
import { ON_BOARD_GUIDES } from "./guides/on-board";
import { SOFTWARE_GUIDES } from "./guides/software";
import { SYSTEMS_GUIDES } from "./guides/systems";
import { GUIDES_ZH } from "./guides/zh";
import { isZh, t } from "./i18n";
export { GUIDE_CATEGORIES, type Guide, type GuideCategory } from "./guides/types";

const ACTUATOR_GUIDES: Guide[] = [
  {
    category: "actuators",
    slug: "choosing-an-actuator",
    title: "How to choose an actuator for a robot joint",
    description: "Work out the torque, speed and weight a joint needs, then narrow the field by voltage, bus and gearing, with a calculator that searches the database.",
    topics: ["24v", "48v", "under-200", "qdd"],
    about: ["/actuators/"],
  },
  {
    category: "actuators",
    slug: "torque-ratings",
    title: "Peak, rated and stall torque: what datasheets mean",
    description: "Why one actuator has three torque figures, what limits each, and why two vendors' numbers rarely compare directly.",
    topics: ["high-torque-density"],
    about: ["/actuators/"],
  },
  {
    category: "actuators",
    slug: "quasi-direct-drive",
    title: "What is a quasi-direct drive (QDD) actuator?",
    description: "Low gear ratios, back-drivability and force control: what QDD means, what it trades away, and which actuators qualify.",
    topics: ["qdd", "planetary"],
    about: ["/actuators/"],
  },
  {
    category: "actuators",
    slug: "gear-types",
    title: "Planetary, harmonic, cycloidal and spur gearing compared",
    description: "How the common actuator gearboxes differ in ratio, backlash, back-drivability and size, with figures from the database.",
    topics: ["planetary", "harmonic", "spur", "cycloidal"],
    about: ["/actuators/"],
  },
  {
    category: "actuators",
    slug: "torque-density",
    title: "Torque density: comparing actuators per kilogram",
    description: "What torque density measures, how it's worked out here, its limits, and which actuators lead.",
    topics: ["high-torque-density", "under-500g"],
    about: ["/actuators/"],
  },
  {
    category: "actuators",
    slug: "communication-buses",
    title: "CAN, CAN FD, EtherCAT, RS-485 or TTL: choosing a bus",
    description: "The links actuators use to talk to a controller, how they differ in speed, wiring and tooling, and who uses which.",
    topics: ["can", "can-fd", "ethercat", "rs485", "ttl"],
    about: ["/actuators/"],
  },
  {
    category: "actuators",
    slug: "reading-datasheets",
    title: "How to read an actuator datasheet",
    description: "Every common datasheet field explained, with the different words vendors use for the same thing.",
    topics: [],
    about: ["/actuators/"],
  },
];

/** every guide, in reading order: by category as the Learn page lists them */
export const GUIDES: Guide[] = [...ROBOT_GUIDES, ...ON_BOARD_GUIDES, ...SOFTWARE_GUIDES, ...SYSTEMS_GUIDES, ...ACTUATOR_GUIDES];

/** a guide's title and description in the page's edition: the zh copy's where it has one */
export const localGuide = (g: Guide): Guide => (isZh() && GUIDES_ZH[g.slug] ? { ...g, ...GUIDES_ZH[g.slug] } : g);

// ---------- the leaders: a guide's rail, drawn from the records ----------

type Leaders = { title: string; unit: string; value: (a: Actuator) => number | undefined; pool?: (a: Actuator) => boolean };
const LEADERS: Record<string, Leaders> = {
  "torque-ratings": { title: "Most peak torque", unit: "N·m", value: (a) => (topTorque(a)?.basis === "peak" ? topTorque(a)!.value : undefined) },
  "quasi-direct-drive": { title: "QDD leaders", unit: "N·m/kg", value: (a) => torqueDensity(a)?.value, pool: isQdd },
  "torque-density": { title: "The leaders", unit: "N·m/kg", value: (a) => torqueDensity(a)?.value },
};

/** the top five actuators for a guide's own measure, or null when the guide has none */
export const leaders = (slug: string, n = 5) => {
  const l = LEADERS[slug];
  if (!l) return null;
  const rows = actuators
    .filter((a) => !l.pool || l.pool(a))
    .map((a) => ({ a, v: l.value(a) }))
    .filter((x): x is { a: Actuator; v: number } => x.v !== undefined)
    .sort((x, y) => y.v - x.v)
    .slice(0, n)
    .map(({ a, v }) => ({ pre: shortVendor(a.vendor), label: `${a.model}${a.variant ? ` ${a.variant}` : ""}`, value: short(v), href: actuatorHref(a.id), card: a.id }));
  return rows.length ? { title: t(l.title), unit: l.unit, rows } : null;
};

/** Where a newcomer starts: guides already written, in the order that builds up what a robot is
 * made of (its joints, what moves them, what thinks, what sees) before what one costs. */
export const START_HERE = ["degrees-of-freedom", "actuators-in-robots", "robot-computers", "how-robots-see", "humanoid-robot-cost"];
