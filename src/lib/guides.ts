// The Learn section's guides, in reading order. Guides explain concepts in general terms
// (editorial, written with care); any figure about actual actuators is computed from the
// records at build time and says so. Each guide lives at src/pages/learn/<slug>.astro.
export type Guide = { slug: string; title: string; description: string; topics: string[] };

export const GUIDES: Guide[] = [
  {
    slug: "choosing-an-actuator",
    title: "How to choose an actuator for a robot joint",
    description: "Work out the torque, speed and weight a joint needs, then narrow the field by voltage, bus and gearing, with a calculator that searches the database.",
    topics: ["24v", "48v", "under-200", "qdd"],
  },
  {
    slug: "torque-ratings",
    title: "Peak, rated and stall torque: what datasheets mean",
    description: "Why one actuator has three torque figures, what limits each, and why two vendors' numbers rarely compare directly.",
    topics: ["high-torque-density"],
  },
  {
    slug: "quasi-direct-drive",
    title: "What is a quasi-direct drive (QDD) actuator?",
    description: "Low gear ratios, back-drivability and force control: what QDD means, what it trades away, and which actuators qualify.",
    topics: ["qdd", "planetary"],
  },
  {
    slug: "gear-types",
    title: "Planetary, harmonic, cycloidal and spur gearing compared",
    description: "How the common actuator gearboxes differ in ratio, backlash, back-drivability and size, with figures from the database.",
    topics: ["planetary", "harmonic", "spur", "cycloidal"],
  },
  {
    slug: "torque-density",
    title: "Torque density: comparing actuators per kilogram",
    description: "What torque density measures, how it is worked out here, its limits, and which actuators lead.",
    topics: ["high-torque-density", "under-500g"],
  },
  {
    slug: "communication-buses",
    title: "CAN, CAN FD, EtherCAT, RS-485 or TTL: choosing a bus",
    description: "The links actuators use to talk to a controller, how they differ in speed, wiring and tooling, and who uses which.",
    topics: ["can", "can-fd", "ethercat", "rs485", "ttl"],
  },
  {
    slug: "reading-datasheets",
    title: "How to read an actuator datasheet",
    description: "Every common datasheet field explained, with the different words vendors use for the same thing, taken from the records.",
    topics: [],
  },
];
