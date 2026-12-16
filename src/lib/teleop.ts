// Teleop gear (data/teleop/<vendor>/<model>.yaml, schema/teleop.schema.json): data and haptic
// gloves, leader arms, headsets and handheld grippers, the things robot training data is recorded
// with and robot hands are driven by from a distance. One kind with a `type`, not one kind per
// device: what they share (they turn a person's motion into a robot's) is why they sit together,
// and what a reader wants from each, the hands and robots it can drive, is the same.
//
// The pages lay out what this file works out: the photo, the specs, the "drives" links resolved
// to hand or robot pages, the table rows and the preview card.
import { parse as parseYaml } from "yaml";
import { pageUrls } from "./pages";

const parse = (raw: string) => parseYaml(pageUrls(raw));
import type { Claim, Price, RobotDocument, Source } from "./data";
import { shortVendor, vendors } from "./data";
import { robots } from "./robots";
import { headline, fmt } from "./headline";
import { lowestPrice, lowestUsd, money } from "./price";
import { roundText } from "./round";
import { robotHref, teleopHref, vendorHref } from "./routes";
import { robotPic } from "./pics";
import type { Column, Facet, Row, SortOption, SpecLabel } from "./kit";
import { isZh, list as listIn, t as tt } from "./i18n";

type Quoted = { label: string; source: string; quote: string; note?: string };
export type TeleopRecord = {
  id: string;
  vendor: string;
  model: string;
  variant?: string | null;
  type: "glove" | "leader_arm" | "headset" | "handheld_gripper" | "other";
  availability: { status: "on_sale" | "preorder" | "announced" | "discontinued" | "open_source" | "research"; source: string; quote: string };
  open_source?: { what?: string; source: string; quote: string };
  sources: Record<string, Source>;
  specs?: Record<string, Claim[]>;
  tracking?: (Quoted & { method: string })[];
  haptics?: (Quoted & { kind: string })[];
  sensors?: (Quoted & { where?: string; measures?: string; count?: number })[];
  software?: (Quoted & { kind: string })[];
  connectivity?: Quoted[];
  drives?: (Quoted & { hand?: string; robot?: string })[];
  prices?: Price[];
  documents?: RobotDocument[];
  notes?: string;
  aliases?: string[];
};

const files = import.meta.glob("../../data/teleop/**/*.yaml", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
export const teleop: TeleopRecord[] = Object.values(files)
  .map((raw) => parse(raw) as TeleopRecord)
  .sort((a, b) => a.id.localeCompare(b.id));
export const teleopById = (id: string) => teleop.find((t) => t.id === id);

export const nameOf = (t: TeleopRecord) => `${t.model}${t.variant ? ` ${t.variant}` : ""}`;
export const fullName = (t: TeleopRecord) => `${shortVendor(t.vendor)} ${nameOf(t)}`;

export const TELEOP_TYPE: Record<TeleopRecord["type"], string> = { glove: "glove", leader_arm: "leader arm", headset: "headset", handheld_gripper: "handheld gripper", other: "other" };
// a 16×16 line icon per type, drawn with currentColor, as lib/robots TYPE_ICON
export const TELEOP_ICON: Record<TeleopRecord["type"], string> = {
  glove: '<path d="M5 15V8.5L3.5 6.5M5 8.5V3M7.5 8V2M10 8V2.5M12.5 8.5V4M5 15h7.5V8.5" />',
  leader_arm: '<path d="M2.5 14.5h5M5 14.5V9.5l5.5-4 2.5 2" /><circle cx="5" cy="9.5" r="1" /><circle cx="10.5" cy="5.5" r="1" /><path d="M13 7.5l1.5 1.5" />',
  headset: '<path d="M2 6.5h12v4.5H9.5L8 9.5 6.5 11H2z" /><path d="M2 8.5H1M15 8.5h-1" />',
  handheld_gripper: '<path d="M7 15v-5h2v5M5.5 10h5V7.5M5.5 10V7.5M5.5 7.5 4 3M10.5 7.5 12 3" />',
  other: '<path d="M4.5 4.5h7v7h-7z" />',
};
export const TRACKING_LABEL: Record<string, string> = { imu: "IMU", emf: "electromagnetic field", optical: "optical markers", stretch: "stretch sensors", encoder: "joint encoders", flex: "flex sensors", camera: "cameras", inside_out: "inside-out cameras", other: "other" };
export const HAPTIC_LABEL: Record<string, string> = { vibrotactile: "vibration", force_feedback: "force feedback", other: "other" };
export const SOFTWARE_KIND: Record<string, string> = { sdk: "SDK", ros: "ROS", plugin: "plugin", framework: "framework", app: "app", other: "" };

/** the teleop record's photos sit in the robot photo map under "teleop-<vendor>-<model>" (research/teleop-images.mjs) */
export const photoSlug = (t: TeleopRecord) => `teleop-${t.id.replace("/", "-")}`;
export const teleopPic = (t: TeleopRecord) => robotPic(photoSlug(t));

/** the vendor's page (every maker of a teleop record has one, lib/data vendors) */
export const vendorPage = (t: TeleopRecord) => {
  const slug = t.id.split("/")[0];
  return vendors.some((v) => v.slug === slug) ? vendorHref(slug) : undefined;
};
/** the teleop gear a vendor makes */
export const teleopOf = (vendorSlug: string) => teleop.filter((t) => t.id.split("/")[0] === vendorSlug);

// ---------- specs ----------

export const TELEOP_SPECS: Record<string, SpecLabel> = {
  tracked_dof: { label: "Tracked degrees of freedom", unit: "" },
  sensors_per_finger: { label: "Sensors per finger", unit: "" },
  sensor_count: { label: "Sensors", unit: "" },
  resolution_deg: { label: "Resolution", unit: "°" },
  haptic_actuators: { label: "Haptic actuators", unit: "" },
  update_rate_hz: { label: "Update rate", unit: "Hz" },
  latency_ms: { label: "Latency", unit: "ms" },
  range_m: { label: "Wireless range", unit: "m" },
  mass_g: { label: "Mass", unit: "g" },
  battery_mah: { label: "Battery", unit: "mAh" },
  runtime_h: { label: "Run time", unit: "h" },
};
export const TELEOP_SPEC_GROUPS: { title: string; keys: string[] }[] = [
  { title: "Tracking", keys: ["tracked_dof", "sensors_per_finger", "sensor_count", "resolution_deg", "update_rate_hz", "latency_ms"] },
  { title: "Feedback", keys: ["haptic_actuators"] },
  { title: "Body and power", keys: ["mass_g", "battery_mah", "runtime_h", "range_m"] },
];
const spec = (t: TeleopRecord, key: string) => headline(t, key);
export const specText = (t: TeleopRecord, key: string) => {
  const h = spec(t, key);
  return h ? fmt(h.value) : null;
};

/** the one-word tracking summary: "EMF", "IMU", "joint encoders" */
export const trackingWords = (t: TeleopRecord) => [...new Set((t.tracking ?? []).map((x) => TRACKING_LABEL[x.method] ?? x.method))];
export const hapticWords = (t: TeleopRecord) => [...new Set((t.haptics ?? []).map((x) => HAPTIC_LABEL[x.kind] ?? x.kind))];

// ---------- drives: hands and robots it controls ----------

// hand records (data/hands/<vendor>/<model>.yaml, pages at /hands/<id>/); a drive naming a hand
// with no record links to the robot, or to nothing
const handFiles = import.meta.glob("../../data/hands/**/*.yaml", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const handIds = new Set(Object.values(handFiles).map((raw) => (parse(raw) as { id: string }).id));
export const handHref = (id: string) => `/hands/${id}/`;
const robotSlugs = new Set(robots.map((r) => r.slug));

export type Drive = { label: string; href?: string; what: "hand" | "robot" | null; source: string; quote: string; note?: string };
export const drivesOf = (t: TeleopRecord): Drive[] =>
  (t.drives ?? []).map((d) => {
    const hand = d.hand && handIds.has(d.hand) ? handHref(d.hand) : undefined;
    const robot = d.robot && robotSlugs.has(d.robot) ? robotHref(d.robot) : undefined;
    return { label: d.label, href: hand ?? robot, what: hand ? "hand" : robot ? "robot" : null, source: d.source, quote: d.quote, note: d.note };
  });

/** the teleop gear documented to drive a robot, for its page */
export const teleopDriving = (robotSlug: string) => teleop.filter((t) => t.drives?.some((d) => d.robot === robotSlug));
/** the teleop gear documented to drive a hand, for the hands section's pages */
export const teleopDrivingHand = (handId: string) => teleop.filter((t) => t.drives?.some((d) => d.hand === handId));

// ---------- a sentence ----------

export const teleopSummary = (t: TeleopRecord) => {
  if (isZh()) return teleopSummaryZh(t);
  const what = TELEOP_TYPE[t.type];
  // "other" is a bucket, not a way of tracking or feeling: it reads as nonsense in a sentence
  const how = trackingWords(t).filter((w) => w !== "other");
  const feel = hapticWords(t).filter((w) => w !== "other");
  const drives = (t.drives ?? []).map((d) => d.label);
  const parts = [
    `The ${fullName(t)} is a ${t.open_source ? "open-source " : ""}${what} for robot teleoperation${how.length ? ` that tracks with ${how.join(" and ")}` : ""}${feel.length ? `, with ${feel.join(" and ")}` : ""}.`,
    drives.length ? `Its sources show it driving ${drives.slice(0, 3).join(", ")}${drives.length > 3 ? ` and ${drives.length - 3} more` : ""}.` : "",
  ];
  return parts.filter(Boolean).join(" ").replace(/ a ([aeiou])/i, " an $1");
};

// the same sentences in Chinese, written whole (lib/summary.ts says why), with every figure the
// English carries (scripts/check-zh.ts)
const teleopSummaryZh = (t: TeleopRecord) => {
  const how = trackingWords(t).filter((w) => w !== "other").map((w) => tt(w));
  const feel = hapticWords(t).filter((w) => w !== "other").map((w) => tt(w));
  const drives = (t.drives ?? []).map((d) => d.label);
  return [
    `${fullName(t)} 是一款用于机器人遥操作的${t.open_source ? "开源" : ""}${tt(TELEOP_TYPE[t.type])}${how.length ? `，通过${listIn(how)}追踪动作` : ""}${feel.length ? `，提供${listIn(feel)}` : ""}。`,
    drives.length ? `其来源显示它可操控 ${drives.slice(0, 3).join("、")}${drives.length > 3 ? ` 等，另有 ${drives.length - 3} 款` : ""}。` : "",
  ].join("");
};

// ---------- the table ----------

export const TELEOP_COLUMNS: Column[] = [
  { key: "vendor", label: "Vendor", role: "vendor", align: "text", sort: "asc" },
  { key: "name", label: "Device", align: "text", role: "name" },
  { key: "price", label: "Price", unit: "from", sort: "desc" },
  { key: "type", label: "Type", align: "text", sort: "asc", filter: true },
  { key: "status", label: "Status", align: "text", sort: "asc", filter: true },
  { key: "tracking", label: "Tracking", align: "text", sort: "asc", filter: true },
  { key: "haptics", label: "Haptics", align: "text", sort: "asc", filter: true },
  { key: "dof", label: "DOF", unit: "tracked", sort: "desc", title: "Degrees of freedom tracked" },
  { key: "mass", label: "Mass", unit: "g", sort: "asc" },
  { key: "drives", label: "Drives", unit: "hands, robots", sort: "desc", title: "How many hands and robots its sources show it driving" },
];
export const TELEOP_FACETS: Facet[] = [
  { key: "type", label: "Type", kind: "set" },
  { key: "status", label: "Status", kind: "set" },
  { key: "tracking", label: "Tracking", kind: "set" },
  { key: "haptics", label: "Haptics", kind: "set" },
  { key: "price", label: "Price", kind: "range", unit: "$" },
];
export const TELEOP_SORTS: SortOption[] = [
  { key: "price", label: "Price", first: "asc" },
  { key: "dof", label: "DOF", first: "desc" },
  { key: "mass", label: "Mass", first: "asc" },
  { key: "drives", label: "Drives", first: "desc" },
];
export const TELEOP_SORT = { key: "type", dir: "asc" } as const;

const STATUS_WORD: Record<string, string> = { on_sale: "sale", preorder: "preorder", announced: "announced", discontinued: "ended", open_source: "open", research: "research" };
export const STATUS_LABEL: Record<string, string> = { on_sale: "on sale", preorder: "preorder", announced: "announced", discontinued: "discontinued", open_source: "open source", research: "research" };

export const teleopRows = (): Row[] =>
  teleop.map((t) => {
    const price = lowestPrice(t.prices);
    const dof = spec(t, "tracked_dof");
    const mass = spec(t, "mass_g");
    const status = t.availability.status;
    const word = STATUS_WORD[status] ?? status;
    const vendor = shortVendor(t.vendor);
    const type = TELEOP_TYPE[t.type];
    const how = trackingWords(t);
    const feel = hapticWords(t);
    const vhref = vendorPage(t);
    return {
      id: t.id,
      name: fullName(t),
      cells: {
        vendor: vhref ? { text: vendor, href: vhref } : vendor,
        name: { text: nameOf(t), href: teleopHref(t.id), thumb: teleopPic(t) },
        price: price ? money(price.amount, price.currency) : null,
        type: { icon: TELEOP_ICON[t.type], text: type },
        status: { chips: [word], live: status === "on_sale" ? [word] : [], good: status === "open_source" ? [word] : [] },
        tracking: how.length ? { chips: how } : null,
        haptics: feel.length ? { chips: feel } : null,
        dof: dof ? roundText(dof.value) : null,
        mass: mass ? roundText(mass.value) : null,
        drives: t.drives?.length ? String(t.drives.length) : null,
      },
      data: {
        name: `${t.vendor} ${nameOf(t)} ${(t.aliases ?? []).join(" ")}`.toLowerCase(),
        vendor: vendor.toLowerCase(),
        price: lowestUsd(t.prices),
        type,
        status: STATUS_LABEL[status] ?? word,
        tracking: how.join("|"),
        haptics: feel.length ? feel.join("|") : "none stated",
        dof: dof?.value,
        mass: mass?.value,
        drives: t.drives?.length ?? 0,
      },
    };
  });
