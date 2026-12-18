import { parse as parseYaml } from "yaml";
import { pageUrls } from "./pages";

const parse = (raw: string) => parseYaml(pageUrls(raw));

export type Source = { url: string; type: "vendor" | "reseller" | "independent"; retrieved: string; extraction?: "text" | "image" };
export type Conditions = { voltage_v?: number; current_a?: number; speed_rpm?: number; duration_s?: number; temperature_c?: number; side?: "output" | "motor" };
export type Claim = {
  value: number;
  kind: "claimed" | "measured" | "derived";
  source: string;
  vendor_term?: string;
  stated_unit?: string;
  quote?: string;
  tolerance?: string;
  conditions?: Conditions;
  note?: string;
};
export type TextClaim = { value: string; kind: string; source: string; quote?: string; note?: string };
export type Price = {
  amount: number;
  currency: string;
  source: string;
  seller?: string;
  availability?: "in_stock" | "out_of_stock" | "backorder" | "preorder" | "discontinued" | "unknown";
  includes?: string;
  /** which configuration this listing is, when the product is sold in several */
  config?: string;
  quote?: string;
  note?: string;
};
export type Cad = {
  url: string;
  format: string;
  publisher: "vendor" | "third_party";
  page?: string;
  container?: "zip" | "rar" | "page";
  size?: string;
  login_required?: boolean;
  license?: string;
  license_url?: string;
  retrieved: string;
  note?: string;
};
export type UsedIn = {
  robot: string;
  maker?: string;
  kind?: "commercial" | "open_source" | "research";
  where?: string;
  /** how many the whole robot uses, when the quote states the number */
  count?: number;
  url: string;
  source_type: "maker" | "vendor" | "third_party" | "community";
  quote: string;
  retrieved: string;
  note?: string;
};
export type Actuator = {
  id: string;
  vendor: string;
  model: string;
  variant: string | null;
  class: string;
  transmission?: { type: string; source?: string; quote?: string };
  /** the motor driver a source names: built in, a driver record, or both */
  driver?: { integrated: boolean; id?: string; source: string; quote: string; note?: string };
  interfaces?: string[];
  sources: Record<string, Source>;
  specs: Record<string, Claim[]>;
  attributes?: Record<string, TextClaim[]>;
  prices?: Price[];
  cad?: Cad[];
  used_in?: UsedIn[];
};

const files = import.meta.glob("../../data/actuators/**/*.yaml", { query: "?raw", import: "default", eager: true }) as Record<string, string>;

export const actuators: Actuator[] = Object.values(files)
  .map((raw) => parse(raw) as Actuator)
  .sort((a, b) => a.id.localeCompare(b.id));

export const vendorSlug = (a: Actuator) => a.id.split("/")[0];
// the vendor's name for tight places like tables: "Westwood Robotics" → "Westwood", "HEBI Robotics" → "HEBI"
// Long names (universities, institutes) have the short form they go by; it is only for display,
// and the full name is on the vendor's page and in tooltips.
const SHORT: Record<string, string> = {
  "CSIR-Central Mechanical Engineering Research Institute": "CSIR-CMERI",
  "Carnegie Mellon University": "CMU",
  "DFKI GmbH": "DFKI",
  "Duke University": "Duke",
  "Nanyang Technological University": "NTU",
  "Nepali student team": "Nepali team",
  "Northern Arizona University": "NAU",
  "Ruhr West University of Applied Sciences": "Ruhr West",
  "Stanford University": "Stanford",
  "Stellenbosch University": "Stellenbosch",
  "Suzhou University of Technology": "Suzhou UT",
  "The Robot Learning Company": "TRLC",
  "The University of Tokyo": "UTokyo",
  "University of Bonn": "Bonn",
  "University of California, Berkeley": "UC Berkeley",
  "University of California, San Diego": "UC San Diego",
  "University of Cape Town": "UCT",
  "University of Massachusetts Amherst": "UMass Amherst",
  "University of Michigan": "Michigan",
  "University of Minnesota": "Minnesota",
};
// a name in the vendor's own script, given after the English one in brackets, is left to the
// vendor's page: "Damiao (达妙科技)" is "Damiao"
export const shortVendor = (name: string) =>
  SHORT[name] ?? name.replace(/\s*[(（][^)）]*[)）]$/, "").replace(/\s+Robotics$/i, "");
/** vendors that make actuators in the database */
export const actuatorVendors = [...new Map(actuators.map((a) => [vendorSlug(a), a.vendor])).entries()].map(([slug, name]) => ({ slug, name }));

// robots with records of their own (data/robots/<vendor>/<model>.yaml), as robot.schema.json
export type RobotRecord = {
  id: string;
  vendor: string;
  model: string;
  variant?: string | null;
  type: "humanoid" | "quadruped" | "arm" | "exoskeleton" | "mobile_manipulator" | "other";
  availability: { status: "on_sale" | "preorder" | "announced" | "discontinued" | "open_source" | "research"; source: string; quote: string };
  sources: Record<string, Source>;
  specs?: Record<string, Claim[]>;
  prices?: Price[];
  actuators?: { actuator?: string; label: string; where?: string; count?: number; source: string; quote: string }[];
  chips?: RobotPart[];
  sensors?: RobotPart[];
  models?: RobotPart[];
  software?: RobotPart[];
  documents?: RobotDocument[];
  /** hands and grippers it comes with or can be ordered with, each with its own page and quote */
  hands?: RobotHand[];
  aliases?: string[];
  notes?: string;
};
export type RobotHand = {
  hand?: string;
  label: string;
  fit: "standard" | "option";
  url: string;
  quote: string;
  retrieved: string;
  price?: { amount: number; currency: string; basis?: "robot_with_hand" | "add_on"; url: string; quote: string; note?: string };
  note?: string;
};
/** a chip, sensor, AI model or piece of software a robot carries, as its source names it */
/** an on-board entry: one part, or a choice between parts the buyer makes (options) */
export type RobotPart = { part?: string; options?: { part: string; label: string }[]; label: string; maker?: string; where?: string; source: string; quote: string };
export type RobotDocument = {
  kind: "datasheet" | "manual" | "paper" | "repository" | "model";
  title: string;
  url: string;
  format: "pdf" | "html" | "repository" | "urdf" | "mjcf" | "step" | "other";
  publisher: "vendor" | "third_party";
  page?: string;
  login_required?: boolean;
  retrieved: string;
  note?: string;
};
const robotFiles = import.meta.glob("../../data/robots/**/*.yaml", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
export const robotRecords: RobotRecord[] = Object.values(robotFiles)
  .map((raw) => parse(raw) as RobotRecord)
  .sort((a, b) => a.id.localeCompare(b.id));

/** a robot hand or gripper (data/hands/<vendor>/<model>.yaml), as hand.schema.json */
export type HandRecord = {
  id: string;
  vendor: string;
  model: string;
  variant?: string | null;
  kind: "dexterous_hand" | "parallel_gripper" | "adaptive_gripper" | "suction" | "tool_changer";
  availability: RobotRecord["availability"];
  drive?: { type: string; source: string; quote: string; note?: string };
  interfaces?: string[];
  sources: Record<string, Source>;
  specs?: Record<string, Claim[]>;
  attributes?: Record<string, TextClaim[]>;
  prices?: Price[];
  actuators?: RobotRecord["actuators"];
  sensors?: (RobotPart & { kind?: string })[];
  documents?: RobotDocument[];
  aliases?: string[];
  notes?: string;
};
const handFiles = import.meta.glob("../../data/hands/**/*.yaml", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
export const handRecords: HandRecord[] = Object.values(handFiles)
  .map((raw) => parse(raw) as HandRecord)
  .sort((a, b) => a.id.localeCompare(b.id));

/** one quoted list on a driver record: its buses, control modes, feedback or motor types */
export type QuotedList = { list: string[]; source: string; quote: string; note?: string };
/** a standalone motor driver (data/drivers/<vendor>/<model>.yaml), as driver.schema.json */
export type DriverRecord = {
  id: string;
  vendor: string;
  model: string;
  variant?: string | null;
  kind: "servo_drive" | "bldc_controller" | "stepper_driver" | "dc_driver";
  availability: RobotRecord["availability"];
  interfaces?: QuotedList;
  control?: QuotedList;
  feedback?: QuotedList;
  motors?: QuotedList;
  sources: Record<string, Source>;
  specs?: Record<string, Claim[]>;
  attributes?: Record<string, TextClaim[]>;
  prices?: Price[];
  /** actuators, robots and hands a source documents running on it */
  drives?: { actuator?: string; robot?: string; hand?: string; label: string; source: string; quote: string; note?: string }[];
  documents?: RobotDocument[];
  aliases?: string[];
  notes?: string;
};
const driverFiles = import.meta.glob("../../data/drivers/**/*.yaml", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
export const driverRecords: DriverRecord[] = Object.values(driverFiles)
  .map((raw) => parse(raw) as DriverRecord)
  .sort((a, b) => a.id.localeCompare(b.id));

// teleop records' makers (data/teleop, read in full by lib/teleop): only the id and vendor here,
// so this file needn't import lib/teleop, which imports it
const teleopFiles = import.meta.glob("../../data/teleop/**/*.yaml", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const teleopMakers = Object.values(teleopFiles).map((raw) => parse(raw) as { id: string; vendor: string });

/** every vendor: makers of actuators, of robots, of hands, of motor drivers, of teleop gear, or several (Unitree sells robots, actuators and hands) */
export const vendors = [
  ...new Map([
    ...actuators.map((a) => [vendorSlug(a), a.vendor] as const),
    ...robotRecords.map((r) => [r.id.split("/")[0], r.vendor] as const),
    ...handRecords.map((h) => [h.id.split("/")[0], h.vendor] as const),
    ...driverRecords.map((d) => [d.id.split("/")[0], d.vendor] as const),
    ...teleopMakers.map((t) => [t.id.split("/")[0], t.vendor] as const),
  ]).entries(),
].map(([slug, name]) => ({ slug, name }));

export type VendorClaim = { value: string; url: string; source_type: "vendor" | "third_party"; quote: string; retrieved: string; note?: string };
export type Vendor = {
  slug: string;
  name: string;
  summary?: string;
  facts?: Partial<Record<"name_zh" | "legal_name" | "parent" | "headquarters" | "founded" | "product_lines", VendorClaim[]>>;
  links?: { kind: "website" | "docs" | "github" | "gitee" | "store"; label?: string; url: string }[];
};

const vendorFiles = import.meta.glob("../../data/vendors/*.yaml", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
export const vendorRecords: Record<string, Vendor> = Object.fromEntries(
  Object.values(vendorFiles).map((raw) => {
    const v = parse(raw) as Vendor;
    return [v.slug, v];
  }),
);


/** a chip, sensor, AI model or piece of software, named once; robots point at it from their own lists */
export type PartKind = "chips" | "sensors" | "models" | "software";
/** a part's one picture: the product, a project's logo, or a typical example of a generic kind */
export type PartPhoto = { src: string; page: string; kind?: "photo" | "logo" | "example"; credit?: string; licence?: string };
export type Part = { id: string; kind: PartKind; name: string; maker?: string; about?: string; generic?: true; guide?: string; includes?: string[]; links?: { kind: "buy" | "page" | "repo" | "docs" | "download"; label: string; url: string; reseller?: true }[]; photo?: PartPhoto; aliases: string[]; sources?: Record<string, Source>; prices?: Price[] };
const partFiles = import.meta.glob("../../data/parts/**/*.yaml", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
export const parts: Part[] = Object.values(partFiles)
  .map((raw) => parse(raw) as Part)
  .sort((a, b) => a.id.localeCompare(b.id));
