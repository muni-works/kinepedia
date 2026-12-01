import { actuatorHref, robotHref } from "./routes";
// What the explorer chart plots: points with values per metric, the metrics themselves, and
// the vendors in its key. One builder for actuators, one for robots; the chart doesn't care
// which it is given.
import { actuators, actuatorVendors, vendors, vendorSlug, shortVendor, type Actuator } from "./data";
import { topTorque, headline, torqueDensity, nominalVoltages } from "./headline";
import { robots } from "./robots";
import { lowestUsd } from "./price";

export type Metric = { label: string; unit: string };
export type Point = {
  id: string;
  /** where the point links */
  href: string;
  /** the actuator hover card, when the point is an actuator */
  card: boolean;
  vendor: string;
  name: string;
  v: Record<string, number>;
};
export type ExploreData = {
  points: Point[];
  metrics: Record<string, Metric>;
  vendors: { slug: string; name: string }[];
  /** what the points are, for the chart's label */
  noun: string;
  x: string;
  y: string;
  /** draw lines of constant torque density (actuators: mass against torque) */
  densityGuides?: { x: string; y: string[] };
};

const values = (defs: Record<string, { get: () => number | undefined }>) =>
  Object.fromEntries(
    Object.entries(defs)
      .map(([k, d]) => [k, d.get()])
      .filter(([, v]) => typeof v === "number" && (v as number) > 0),
  ) as Record<string, number>;

// actuators: the same short names as the table headings
const ACTUATOR_METRICS: Record<string, Metric & { get: (a: Actuator) => number | undefined }> = {
  mass: { label: "Mass", unit: "g", get: (a) => headline(a, "mass_g")?.value },
  torque: { label: "Peak", unit: "N·m", get: (a) => topTorque(a)?.value },
  rated: { label: "Rated", unit: "N·m", get: (a) => headline(a, "rated_torque_nm")?.value },
  speed: { label: "Speed", unit: "rpm", get: (a) => headline(a, "no_load_speed_rpm")?.value },
  density: { label: "Density", unit: "N·m/kg", get: (a) => torqueDensity(a)?.value },
  price: { label: "Price", unit: "USD", get: (a) => lowestUsd(a.prices) },
  ratio: { label: "Ratio", unit: ": 1", get: (a) => headline(a, "gear_ratio")?.value },
  voltage: { label: "Voltage", unit: "V", get: (a) => nominalVoltages(a).at(-1) },
  current: { label: "Current", unit: "A", get: (a) => headline(a, "peak_current_a")?.value },
};

export const actuatorExplore = (): ExploreData => ({
  points: actuators.map((a) => ({
    id: a.id,
    href: actuatorHref(a.id),
    card: true,
    vendor: vendorSlug(a),
    name: `${shortVendor(a.vendor)} ${a.model}${a.variant ? ` ${a.variant}` : ""}`,
    v: values(Object.fromEntries(Object.entries(ACTUATOR_METRICS).map(([k, m]) => [k, { get: () => m.get(a) }]))),
  })),
  metrics: Object.fromEntries(Object.entries(ACTUATOR_METRICS).map(([k, m]) => [k, { label: m.label, unit: m.unit }])),
  vendors: actuatorVendors,
  noun: "actuators",
  x: "mass",
  y: "torque",
  densityGuides: { x: "mass", y: ["torque", "rated"] },
});

// robots: their record's specs, read with the same headline rule
const ROBOT_METRICS: Record<string, Metric & { key?: string; scale?: number; price?: true }> = {
  mass: { label: "Mass", unit: "kg", key: "mass_kg" },
  height: { label: "Height", unit: "cm", key: "height_mm", scale: 0.1 },
  dof: { label: "DOF", unit: "joints", key: "dof" },
  payload: { label: "Payload", unit: "kg", key: "payload_kg" },
  price: { label: "Price", unit: "USD", price: true },
  speed: { label: "Speed", unit: "m/s", key: "walking_speed_m_s" },
  battery: { label: "Battery", unit: "Wh", key: "battery_wh" },
  runtime: { label: "Run time", unit: "h", key: "runtime_h" },
  torque: { label: "Joint torque", unit: "N·m", key: "peak_joint_torque_nm" },
};

export const robotExplore = (): ExploreData => {
  const withRecord = robots.filter((r) => r.record);
  // the key lists vendors worth picking out: those with more than one robot, or one you can buy
  // or order. A lab with a single research build still has its mark, just not a key entry.
  const buyable = (r: (typeof withRecord)[number]) => ["on_sale", "preorder"].includes(r.record!.availability.status);
  const robotVendors = vendors.filter((v) => {
    const theirs = withRecord.filter((r) => r.vendor === v.slug);
    return theirs.length > 1 || theirs.some(buyable);
  });
  return {
    points: withRecord.map((r) => {
      const rec = r.record!;
      return {
        id: r.slug,
        href: robotHref(r.slug),
        card: false,
        vendor: r.vendor!,
        name: `${shortVendor(rec.vendor)} ${r.name}`,
        v: values(
          Object.fromEntries(
            Object.entries(ROBOT_METRICS).map(([k, m]) => [k, { get: () => (m.price ? lowestUsd(rec.prices) : rec.specs && m.key ? (headline(rec, m.key)?.value ?? NaN) * (m.scale ?? 1) : undefined) }]),
          ),
        ),
      };
    }),
    metrics: Object.fromEntries(Object.entries(ROBOT_METRICS).map(([k, m]) => [k, { label: m.label, unit: m.unit }])),
    vendors: robotVendors.map((v) => ({ slug: v.slug, name: v.name })),
    noun: "robots",
    x: "mass",
    y: "price",
  };
};
