// Pages generated from the records, one per question people ask ("which actuators are QDD?",
// "48 V actuators", "EtherCAT actuators"). Each is a filter over the actuators plus a sentence
// worked out from the matches, so every word on the page is either fixed wording or data.
// A topic with fewer than three matches is not published.
import { actuators, type Actuator } from "./data";
import { isQdd, nominalVoltages, headline, topTorque, torqueDensity } from "./headline";
import { INTERFACES } from "./specs";

export type Topic = {
  slug: string;
  /** the page's heading and the link text elsewhere */
  title: string;
  /** what the page lists, for the intro sentence: "<count> <noun>" */
  noun: string;
  match: (a: Actuator) => boolean;
  /** a guide that explains the topic, if one exists */
  guide?: string;
};

const usd = (a: Actuator) =>
  (a.prices ?? []).filter((p) => p.currency === "USD").sort((x, y) => x.amount - y.amount)[0]?.amount;
const drive = (type: string) => (a: Actuator) => a.transmission?.type === type;
const bus = (key: string) => (a: Actuator) => (a.interfaces ?? []).includes(key);
const volts = (v: number) => (a: Actuator) => nominalVoltages(a).includes(v);

export const TOPICS: Topic[] = [
  { slug: "qdd", title: "Quasi-direct drive actuators", noun: "quasi-direct drive (QDD) actuators", match: isQdd, guide: "quasi-direct-drive" },
  { slug: "planetary", title: "Planetary actuators", noun: "actuators with a planetary gearbox", match: drive("planetary"), guide: "gear-types" },
  { slug: "harmonic", title: "Harmonic drive actuators", noun: "actuators with a harmonic (strain wave) gearbox", match: drive("harmonic"), guide: "gear-types" },
  { slug: "cycloidal", title: "Cycloidal actuators", noun: "actuators with a cycloidal gearbox", match: drive("cycloidal"), guide: "gear-types" },
  { slug: "spur", title: "Spur gear servos and actuators", noun: "actuators with a spur gear train", match: drive("spur"), guide: "gear-types" },
  { slug: "24v", title: "24 V actuators", noun: "actuators rated at 24 V", match: volts(24), guide: "choosing-an-actuator" },
  { slug: "48v", title: "48 V actuators", noun: "actuators rated at 48 V", match: volts(48), guide: "choosing-an-actuator" },
  { slug: "12v", title: "12 V actuators and servos", noun: "actuators rated at 12 V", match: volts(12), guide: "choosing-an-actuator" },
  ...["can", "can_fd", "ethercat", "rs485", "ttl"].map((k) => ({
    slug: k.replace("_", "-"),
    title: `${INTERFACES[k]} actuators`,
    noun: `actuators with a ${INTERFACES[k]} interface`,
    match: bus(k),
    guide: "communication-buses",
  })),
  { slug: "under-200", title: "Actuators under $200", noun: "actuators listed under $200", match: (a) => (usd(a) ?? Infinity) < 200, guide: "choosing-an-actuator" },
  { slug: "under-500g", title: "Actuators under 500 g", noun: "actuators weighing under 500 g", match: (a) => (headline(a, "mass_g")?.value ?? Infinity) < 500, guide: "torque-density" },
  {
    slug: "high-torque-density",
    title: "High torque density actuators",
    noun: "actuators with a torque density of 50 N·m/kg or more",
    match: (a) => (torqueDensity(a)?.value ?? 0) >= 50,
    guide: "torque-density",
  },
];

/** a sentence about the matches, from their records */
export const intro = (t: Topic, items: Actuator[]) => {
  const tops = items.map((a) => topTorque(a)?.value).filter((v): v is number => v !== undefined);
  const prices = items.map(usd).filter((v): v is number => v !== undefined);
  const vendors = new Set(items.map((a) => a.vendor)).size;
  const parts = [`${items.length} ${t.noun} from ${vendors} ${vendors === 1 ? "vendor" : "vendors"}`];
  if (tops.length) parts.push(`peak torque from ${Math.round(Math.min(...tops) * 10) / 10} to ${Math.round(Math.max(...tops))} N·m`);
  if (prices.length) parts.push(`prices from $${Math.round(Math.min(...prices))}`);
  return `${parts.join(", ")}.`;
};

/** a topic is published when at least three actuators match */
export const MIN_MATCHES = 3;
export const published = TOPICS.filter((t) => actuators.filter(t.match).length >= MIN_MATCHES);
/** the list page's address for a topic slug, or null when that list isn't published */
export const listHref = (slug: string) => (published.some((t) => t.slug === slug) ? `/actuators/${slug}/` : null);
