// What the front page lists below the hero, worked out from the records at build time: ready-made
// comparisons, the actuator lists worth starting from, the robots and actuators tables' first
// rows, and the actuator makers. Nothing here is picked by hand; each list says its rule.
import { actuators, shortVendor, vendorSlug, actuatorVendors, type Actuator } from "./data";
import { robots, AVAILABILITY_WORD } from "./robots";
import { headline, topTorque, torqueDensity } from "./headline";
import { lowestPrice, lowestUsd, money } from "./price";
import { roundText } from "./round";
import { TOPICS, published } from "./topics";
import { actuatorHref, robotHref, compareHref, topicHref, vendorHref } from "./routes";
import type { Column, Row } from "./kit";

/** the compare page's limit */
const MAX = 4;
const n = (v: number | undefined | null) => (v === undefined || v === null ? null : roundText(v));
const peakOf = (a: Actuator) => topTorque(a)?.value;
const massOf = (a: Actuator) => headline(a, "mass_g")?.value;
const usdOf = (a: Actuator) => lowestUsd(a.prices);
const top3 = (xs: Actuator[], score: (a: Actuator) => number | undefined, dir: 1 | -1) =>
  xs.filter((a) => score(a) !== undefined).sort((x, y) => dir * (score(x)! - score(y)!)).slice(0, 3);

export type Link = { title: string; href: string; count?: number };

// Ready-made comparisons: the same rules the compare page offers when nothing is picked (kept in
// step with MATCHUPS in pages/compare/index.astro). Four are the top three by a stated measure;
// the fifth is the actuators (up to four) sourced to the first robot, in lib/robots order, with
// two or more actuators on record. One with fewer than two matches is left out.
const inRobot = robots
  .map((r) => ({ r, ids: [...new Set((r.record?.actuators ?? []).flatMap((x) => (x.actuator && actuators.some((a) => a.id === x.actuator) ? [x.actuator] : [])))] }))
  .find((x) => x.ids.length >= 2);
export const comparisons: Link[] = [
  { title: "Most torque per kilogram", items: top3(actuators, (a) => torqueDensity(a)?.value, -1) },
  { title: "Most torque under $300", items: top3(actuators.filter((a) => (usdOf(a) ?? Infinity) < 300), peakOf, -1) },
  { title: "Lightest with 30 to 50 N·m peak", items: top3(actuators.filter((a) => (peakOf(a) ?? 0) >= 30 && (peakOf(a) ?? 0) <= 50), massOf, 1) },
  { title: "Most peak torque", items: top3(actuators, peakOf, -1) },
  ...(inRobot ? [{ title: `In the ${shortVendor(inRobot.r.record!.vendor)} ${inRobot.r.name}`, items: inRobot.ids.slice(0, MAX).map((id) => actuators.find((a) => a.id === id)!) }] : []),
]
  .filter((m) => m.items.length >= 2)
  .map((m) => ({ title: m.title, href: compareHref(m.items.map((a) => a.id)) }));

// Lists to start from: among the published topic pages, the three drive topics (QDD and the
// gearbox types) and the two voltage topics with the most actuators.
const DRIVES = ["qdd", "planetary", "harmonic", "cycloidal", "spur"];
const VOLTS = ["12v", "24v", "48v"];
const sized = (slugs: string[]) =>
  published
    .filter((t) => slugs.includes(t.slug))
    .map((t) => ({ title: t.title, href: topicHref(t.slug), count: actuators.filter(t.match).length }))
    .sort((x, y) => y.count - x.count);
export const lists: Link[] = [...sized(DRIVES).slice(0, 3), ...sized(VOLTS).slice(0, 2)];
// TOPICS is imported so a renamed slug fails loudly here rather than silently dropping a list
if (![...DRIVES, ...VOLTS].every((s) => TOPICS.some((t) => t.slug === s))) throw new Error("home: unknown topic slug");

/** sort by a number, empties last */
const by = <T>(xs: T[], v: (x: T) => number | undefined, dir: 1 | -1) =>
  [...xs].sort((x, y) => {
    const [a, b] = [v(x), v(y)];
    if (a === undefined || b === undefined) return a === b ? 0 : a === undefined ? 1 : -1;
    return dir * (a - b);
  });

// Robots, cheapest first (lowest USD price on record)
export const robotColumns: Column[] = [
  { key: "vendor", label: "Vendor", role: "vendor" },
  { key: "name", label: "Robot", align: "text", role: "name" },
  { key: "price", label: "Price", unit: "from", align: "text" },
  { key: "status", label: "Status", align: "text" },
  { key: "height", label: "Height", unit: "cm" },
  { key: "mass", label: "Mass", unit: "kg" },
  { key: "dof", label: "DOF", unit: "joints", title: "Degrees of freedom" },
];
const withRecord = robots.filter((r) => r.record);
export const robotCount = withRecord.length;
export const robotRows = (limit: number): Row[] =>
  by(withRecord, (r) => lowestUsd(r.record!.prices), 1)
    .slice(0, limit)
    .map((r) => {
      const rec = r.record!;
      const spec = (k: string) => (rec.specs ? headline(rec, k)?.value : undefined);
      const height = spec("height_mm");
      const price = lowestPrice(rec.prices);
      const status = rec.availability.status;
      const word = AVAILABILITY_WORD[status] ?? status;
      return {
        id: r.slug,
        name: r.name,
        cells: {
          vendor: shortVendor(rec.vendor),
          name: { text: r.name, href: robotHref(r.slug) },
          price: price ? money(price.amount, price.currency) : null,
          status: word ? { chips: [word], live: status === "on_sale" ? [word] : [] } : null,
          height: n(height === undefined ? undefined : height / 10),
          mass: n(spec("mass_kg")),
          dof: n(spec("dof")),
        },
        // the explorer lights a row's vendor and point (vendor slug, robot slug)
        data: { vendor: r.vendor ?? "", point: r.slug },
      };
    });

// Actuators, most torque per kilogram first
export const actuatorColumns: Column[] = [
  { key: "vendor", label: "Vendor", role: "vendor" },
  { key: "name", label: "Actuator", align: "text", role: "name" },
  { key: "price", label: "Price", unit: "from", align: "text" },
  { key: "density", label: "Density", unit: "N·m/kg", align: "text" },
  { key: "peak", label: "Peak", unit: "N·m" },
  { key: "mass", label: "Mass", unit: "g" },
];
const topDensity = Math.max(...actuators.map((a) => torqueDensity(a)?.value ?? 0));
export const actuatorRows = (limit: number): Row[] =>
  by(actuators, (a) => torqueDensity(a)?.value, -1)
    .slice(0, limit)
    .map((a) => {
      const d = torqueDensity(a);
      const price = lowestPrice(a.prices);
      const model = `${a.model}${a.variant ? ` ${a.variant}` : ""}`;
      return {
        id: a.id,
        name: model,
        cells: {
          vendor: shortVendor(a.vendor),
          name: { text: model, href: actuatorHref(a.id), card: a.id },
          price: price ? money(price.amount, price.currency) : null,
          density: d ? { bar: d.value / topDensity, text: roundText(d.value).replace("~", "") } : null,
          peak: n(peakOf(a)),
          mass: n(massOf(a)),
        },
        data: { vendor: vendorSlug(a) },
      };
    });

// Actuator makers: every vendor with an actuator on record, by name, with how many and the
// lowest USD price among them
export const makers = actuatorVendors
  .map((v) => {
    const theirs = actuators.filter((a) => vendorSlug(a) === v.slug);
    const prices = theirs.map(usdOf).filter((p): p is number => p !== undefined);
    return { name: shortVendor(v.name), href: vendorHref(v.slug), count: theirs.length, from: prices.length ? money(Math.min(...prices), "USD") : null };
  })
  .sort((x, y) => x.name.localeCompare(y.name));
