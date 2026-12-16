// Hands and grippers (data/hands/), and what the pages work out from them: labels, the datasheet's
// rows, the two plain ratios the table shows (force per kilogram, actuated joints per $1,000), and
// the links to robots, actuators and sensor parts. Nothing here scores a hand: each number is a
// sourced value or one division of two, shown as such.
import { handRecords, shortVendor, type HandRecord } from "./data";
import { robots } from "./robots";
import { headline, type Headline } from "./headline";
import { lowestUsd } from "./price";
import { INTERFACES } from "./specs";
import type { SpecLabel } from "./kit";
import { isZh } from "./i18n";
import { vendorLocal } from "./names";

export type Hand = HandRecord;
export const hands: Hand[] = handRecords;
export const handById = (id: string) => hands.find((h) => h.id === id);

export const handModel = (h: Hand) => `${h.model}${h.variant ? ` ${h.variant}` : ""}`;
/** "Inspire RH56DFX": the short vendor and the model, for tables and cards */
export const handName = (h: Hand) => `${shortVendor(h.vendor)} ${handModel(h)}`;

export const HAND_KIND_LABEL: Record<string, string> = {
  dexterous_hand: "dexterous hand",
  parallel_gripper: "parallel gripper",
  adaptive_gripper: "adaptive gripper",
  suction: "suction",
  tool_changer: "tool changer",
};
/** one word for a table cell */
export const HAND_KIND_WORD: Record<string, string> = { dexterous_hand: "hand", parallel_gripper: "parallel", adaptive_gripper: "adaptive", suction: "suction", tool_changer: "changer" };
export const isGripper = (h: Hand) => h.kind !== "dexterous_hand";

// a 16×16 line icon per kind, drawn with currentColor
export const HAND_KIND_ICON: Record<string, string> = {
  dexterous_hand: '<path d="M5 14.5V8M5 8V3.5M7.5 8V2.5M10 8V3M12.5 8.5V5M5 8l-2.5-2M5 14.5h6l1.5-6" />',
  parallel_gripper: '<path d="M8 1.5v4M3 5.5h10M4 5.5v8M12 5.5v8M4 13.5h2M10 13.5h2" />',
  adaptive_gripper: '<path d="M8 1.5v4M4 5.5h8M5 5.5l-2 4 2 4M11 5.5l2 4-2 4" />',
  suction: '<path d="M8 1.5v7M4.5 12.5L6 8.5h4l1.5 4z" />',
  tool_changer: '<path d="M4 4h8v3H4zM6 7v3h4V7M5 12.5h6" />',
};

export const DRIVE_LABEL: Record<string, string> = { linkage: "linkage", tendon: "tendon", direct: "direct", geared: "geared", screw: "screw", belt: "belt", pneumatic: "pneumatic", hydraulic: "hydraulic", other: "other" };

/** bus labels: the actuators' (lib/specs), and the field buses grippers add */
export const HAND_INTERFACES: Record<string, string> = {
  ...INTERFACES,
  rs232: "RS-232",
  modbus_rtu: "Modbus RTU",
  modbus_tcp: "Modbus TCP",
  ethernet: "Ethernet",
  ethernet_ip: "EtherNet/IP",
  profinet: "PROFINET",
  io: "Digital I/O",
};
export const busLabels = (h: Hand) => (h.interfaces ?? []).map((i) => HAND_INTERFACES[i] ?? i);

/** hand record specs, labelled as on the hand pages */
export const HAND_SPECS: Record<string, SpecLabel> = {
  fingers: { label: "Fingers", unit: "" },
  dof: { label: "Total joints", unit: "" },
  actuated_dof: { label: "Actuated joints", unit: "" },
  fingertip_force_n: { label: "Fingertip force", unit: "N" },
  grip_force_n: { label: "Grip force", unit: "N" },
  payload_kg: { label: "Payload", unit: "kg" },
  closing_time_s: { label: "Closing time", unit: "s" },
  closing_speed_mm_s: { label: "Closing speed", unit: "mm/s" },
  joint_speed_deg_s: { label: "Joint speed", unit: "°/s" },
  stroke_mm: { label: "Stroke", unit: "mm" },
  repeatability_mm: { label: "Repeatability", unit: "mm" },
  mass_g: { label: "Mass", unit: "g" },
  length_mm: { label: "Length", unit: "mm" },
  width_mm: { label: "Width", unit: "mm" },
  height_mm: { label: "Height", unit: "mm" },
  nominal_voltage_v: { label: "Nominal voltage", unit: "V" },
  voltage_min_v: { label: "Minimum voltage", unit: "V" },
  voltage_max_v: { label: "Maximum voltage", unit: "V" },
  rated_current_a: { label: "Rated current", unit: "A" },
  peak_current_a: { label: "Peak current", unit: "A" },
  tactile_sensors: { label: "Tactile sensors", unit: "" },
};
export const HAND_SPEC_GROUPS: { title: string; keys: string[] }[] = [
  { title: "Joints", keys: ["fingers", "dof", "actuated_dof"] },
  { title: "Force and speed", keys: ["fingertip_force_n", "grip_force_n", "payload_kg", "stroke_mm", "closing_time_s", "closing_speed_mm_s", "joint_speed_deg_s", "repeatability_mm"] },
  { title: "Size and mass", keys: ["mass_g", "length_mm", "width_mm", "height_mm"] },
  { title: "Electrical", keys: ["nominal_voltage_v", "voltage_min_v", "voltage_max_v", "rated_current_a", "peak_current_a"] },
  { title: "Sensing", keys: ["tactile_sensors"] },
];

export const spec = (h: Hand, key: string): Headline | null => (h.specs ? headline(h, key) : null);

/** fingertip force per kilogram of hand, where the maker publishes both */
export const forcePerKg = (h: Hand): number | null => {
  const mass = spec(h, "mass_g");
  const tip = spec(h, "fingertip_force_n");
  return mass && mass.value > 0 && tip ? tip.value / (mass.value / 1000) : null;
};
/** grip force per kilogram of hand or gripper: a different quantity, kept in its own column */
export const gripPerKg = (h: Hand): number | null => {
  const mass = spec(h, "mass_g");
  const grip = spec(h, "grip_force_n");
  return mass && mass.value > 0 && grip ? grip.value / (mass.value / 1000) : null;
};

/** actuated joints per $1,000 of the lowest dollar listing; only from an actuated-joint count, never
 *  from a total that may count coupled joints */
export const dofPerKusd = (h: Hand): number | null => {
  const n = spec(h, "actuated_dof");
  const usd = lowestUsd(h.prices);
  return n && usd ? n.value / (usd / 1000) : null;
};

/** what a robot's record says of a hand: standard or an option, and the option's price */
export type HandOnRobot = { slug: string; name: string; vendor: string; fit: "standard" | "option"; label: string; price?: { amount: number; currency: string; basis?: string } };
/** the robots whose records list this hand */
export const robotsWithHand = (id: string): HandOnRobot[] =>
  robots.flatMap((r) =>
    (r.record?.hands ?? [])
      .filter((x) => x.hand === id)
      .map((x) => ({ slug: r.slug, name: r.name, vendor: shortVendor(r.record!.vendor), fit: x.fit, label: x.label, price: x.price })),
  );

/** the hands an actuator is inside */
export const handsWithActuator = (actuatorId: string) => hands.filter((h) => (h.actuators ?? []).some((x) => x.actuator === actuatorId));
/** the hands that carry a sensor part */
export const handsWithPart = (partId: string) => hands.filter((h) => (h.sensors ?? []).some((x) => x.part === partId));
/** hands a vendor makes */
export const handsOf = (vendorSlug: string) => hands.filter((h) => h.id.split("/")[0] === vendorSlug);

/** a sentence or two saying what the hand is, from its record: kind, joints, force, mass, the robots it fits */
export const handSummary = (h: Hand) => {
  const n = (k: string) => spec(h, k)?.value;
  const kind = HAND_KIND_LABEL[h.kind] ?? h.kind;
  const fingers = n("fingers");
  const act = n("actuated_dof");
  const dof = n("dof");
  const joints = act && dof && act !== dof ? `${dof} joints, ${act} of them actuated` : act ? `${act} actuated joints` : dof ? `${dof} joints` : null;
  const force = n("fingertip_force_n") ? `${n("fingertip_force_n")} N at a fingertip` : n("grip_force_n") ? `${n("grip_force_n")} N of grip force` : null;
  const mass = n("mass_g");
  if (isZh()) return handSummaryZh(h, { kind: h.kind, fingers, act, dof, tip: n("fingertip_force_n"), grip: n("grip_force_n"), mass });
  const first = [`The ${shortVendor(h.vendor)} ${handModel(h)} is a ${h.availability.status === "open_source" ? "open-source " : ""}${kind}`, fingers && `with ${fingers} ${isGripper(h) ? (fingers === 1 ? "jaw" : "jaws") : "fingers"}`].filter(Boolean).join(" ");
  const facts = [joints, force, mass && `${mass} g`].filter(Boolean);
  const fits = robotsWithHand(h.id);
  return [
    `${first}${facts.length ? `: ${facts.join(", ")}` : ""}.`,
    fits.length ? `It fits the ${fits.map((r) => `${r.vendor} ${r.name}`).join(", ")}.` : "",
  ]
    .filter(Boolean)
    .join(" ");
};

/** a ratio as text: whole above ten, one decimal below ("1.2", "19") */
export const ratioText = (v: number) => (v >= 10 ? String(Math.round(v)) : v.toFixed(1).replace(/\.0$/, ""));

// ---------- zh ----------
// handSummary in Chinese, written whole; the same figures as the English sentence (scripts/check-zh.ts)
const KIND_ZH: Record<string, string> = { dexterous_hand: "灵巧手", parallel_gripper: "平行夹爪", adaptive_gripper: "自适应夹爪", suction: "吸盘", tool_changer: "快换装置" };
const handSummaryZh = (h: Hand, x: { kind: string; fingers?: number; act?: number; dof?: number; tip?: number; grip?: number; mass?: number }) => {
  const name = `${vendorLocal(h.id.split("/")[0], shortVendor(h.vendor))} ${handModel(h)}`;
  const kind = `${h.availability.status === "open_source" ? "开源" : ""}${KIND_ZH[x.kind] ?? x.kind}`;
  const fingers = x.fingers ? `，有 ${x.fingers} ${isGripper(h) ? "个夹爪" : "根手指"}` : "";
  const joints = x.act && x.dof && x.act !== x.dof ? `${x.dof} 个关节，其中 ${x.act} 个为主动关节` : x.act ? `${x.act} 个主动关节` : x.dof ? `${x.dof} 个关节` : null;
  const force = x.tip ? `指尖力 ${x.tip} N` : x.grip ? `夹持力 ${x.grip} N` : null;
  const facts = [joints, force, x.mass && `${x.mass} g`].filter(Boolean);
  const fits = robotsWithHand(h.id);
  return [`${name} 是一款${kind}${fingers}${facts.length ? `：${facts.join("，")}` : ""}。`, fits.length ? `它适配 ${fits.map((r) => `${r.vendor} ${r.name}`).join("、")}。` : ""].join("");
};
