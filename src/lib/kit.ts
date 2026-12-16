// Data shapes for the kit components (src/components/kit/) and builders that fill them from
// records, so every value a kit component shows comes from data through src/lib. Pages may build
// these shapes by hand too; the components never compute or invent a value.
// See docs/design/KIT.md.
import type { Actuator, Source } from "./data";
import { shortVendor } from "./data";
import type { Robot } from "./robots";
import { headline, topTorque, torqueDensity, fmt, type Sourced } from "./headline";
import { lowestPrice, money } from "./price";
import { roundText } from "./round";
import { SPECS, SPEC_GROUPS } from "./specs";
import { actuatorHref, robotHref, slugify, termHref } from "./routes";
import { robotPhoto } from "./robot-photos";
import type { Pic } from "./pics";
import { t } from "./i18n";

// ---------- shared ----------

/** a label with a value; value null shows the muted dot */
export type Value = { label: string; value: string | null; unit?: string };

// ---------- KeySpecs ----------

export type KeySpec = Value & {
  /** a short line under the value, e.g. a rank worked out from the records */
  note?: string;
  /** how many of the 3 columns this cell spans (default 1) */
  span?: 1 | 2 | 3;
  /** makes the cell a link, e.g. to the glossary term */
  href?: string;
};

// ---------- Datasheet ----------

export type SheetRow = Value & {
  /** the number of the source this value comes from, as in the page's source list */
  source?: number;
  /** where that number links, e.g. "#source-2" */
  sourceHref?: string;
  /** a link on the label, normally termHref(slugify(label)) */
  term?: string;
  /** a link on the value, e.g. a driver's page */
  href?: string;
};
export type SheetGroup = { title: string; rows: SheetRow[] };

/** a record's sources, numbered 1… in file order: the numbers the Datasheet shows */
export const sourceNumbers = (sources: Record<string, Source>) => new Map(Object.keys(sources).map((key, i) => [key, i + 1]));

/** a spec's label and unit; scale converts the stored value (robot height in mm → cm) */
export type SpecLabel = { label: string; unit: string; scale?: number };

/** robot record specs, labelled as on the robot pages */
export const ROBOT_SPECS: Record<string, SpecLabel> = {
  height_mm: { label: "Height", unit: "cm", scale: 0.1 },
  mass_kg: { label: "Mass", unit: "kg" },
  dof: { label: "Degrees of freedom", unit: "" },
  payload_kg: { label: "Payload", unit: "kg" },
  reach_mm: { label: "Reach", unit: "mm" },
  repeatability_mm: { label: "Repeatability", unit: "mm" },
  walking_speed_m_s: { label: "Walking speed", unit: "m/s" },
  battery_wh: { label: "Battery", unit: "Wh" },
  runtime_h: { label: "Run time", unit: "h" },
  peak_joint_torque_nm: { label: "Peak joint torque", unit: "N·m" },
};
export const ROBOT_SPEC_GROUPS: { title: string; keys: string[] }[] = [
  { title: "Size and mass", keys: ["height_mm", "mass_kg", "dof", "payload_kg", "reach_mm", "repeatability_mm"] },
  { title: "Performance", keys: ["walking_speed_m_s", "peak_joint_torque_nm", "battery_wh", "runtime_h"] },
];

/**
 * A record's datasheet: one row per spec on record, in groups, each with its headline value
 * (lib/headline, full precision) and its source number. Groups with no values are left out.
 * Actuators by default (lib/specs SPECS and SPEC_GROUPS); robots with
 * { specs: ROBOT_SPECS, groups: ROBOT_SPEC_GROUPS }. terms: true links each label to its
 * glossary page (termHref(slugify(label))): turn it on once those pages exist.
 */
export const datasheet = (record: Sourced, opts: { groups?: { title: string; keys: string[] }[]; specs?: Record<string, SpecLabel>; terms?: boolean } = {}): SheetGroup[] => {
  const { groups = SPEC_GROUPS, specs = SPECS, terms = false } = opts;
  const numbers = sourceNumbers(record.sources);
  return groups
    .map((g) => ({
      title: g.title,
      rows: g.keys.flatMap((key): SheetRow[] => {
        const h = headline(record, key);
        if (!h) return [];
        const spec = specs[key];
        const label = spec?.label ?? key;
        const n = numbers.get(h.claim.source);
        return [{ label, value: fmt(h.value * (spec?.scale ?? 1)), unit: spec?.unit || undefined, source: n, sourceHref: n ? `#source-${n}` : undefined, term: terms ? termHref(slugify(label)) : undefined }];
      }),
    }))
    .filter((g) => g.rows.length);
};

// ---------- Cards ----------

export type ActuatorTile = {
  /** the bar's text: vendor and model */
  name: string;
  /** the product page; leave out for a part with no record yet */
  href?: string;
  /** two or four specs; null values show the muted dot */
  specs: Value[];
  /** a line under the specs: where it is used, or why there is no record */
  note?: string;
  /** "add one" link for a part with no record */
  addHref?: string;
};
export type RobotTile = {
  name: string;
  href: string;
  /** site-relative photo, or null for the empty frame */
  photo: string | null;
  price: string | null;
  /** "132 cm · 35 kg · 23 DOF": only the parts on record */
  meta: string;
};

type TileSpec = "torque" | "speed" | "mass" | "density" | "price";

/** an actuator record as a card tile, with the chosen specs (default: torque and speed) */
export const actuatorTile = (a: Actuator, opts: { specs?: TileSpec[]; note?: string; vendor?: boolean } = {}): ActuatorTile => {
  const { specs = ["torque", "speed"], note, vendor = true } = opts;
  const value = (k: TileSpec): Value => {
    if (k === "torque") {
      const t = topTorque(a);
      return { label: t?.basis === "stall" ? "Stall torque" : "Peak torque", value: t ? roundText(t.value) : null, unit: "N·m" };
    }
    if (k === "speed") {
      const s = headline(a, "no_load_speed_rpm");
      return { label: "Speed", value: s ? roundText(s.value) : null, unit: "rpm" };
    }
    if (k === "mass") {
      const m = headline(a, "mass_g");
      return { label: "Mass", value: m ? roundText(m.value) : null, unit: "g" };
    }
    if (k === "density") {
      const d = torqueDensity(a);
      return { label: "Density", value: d ? roundText(d.value).replace("~", "") : null, unit: "N·m/kg" };
    }
    const p = lowestPrice(a.prices);
    return { label: "Price", value: p ? money(p.amount, p.currency) : null };
  };
  const model = `${a.model}${a.variant ? ` ${a.variant}` : ""}`;
  return { name: vendor ? `${shortVendor(a.vendor)} ${model}` : model, href: actuatorHref(a.id), specs: specs.map(value), note };
};


/** a robot as a card tile: photo, price from, and height, mass and joints where on record */
export const robotTile = (r: Robot): RobotTile => {
  const rec = r.record;
  const spec = (k: string) => (rec?.specs ? headline(rec, k) : null);
  const height = spec("height_mm");
  const mass = spec("mass_kg");
  const dof = spec("dof");
  const price = lowestPrice(rec?.prices);
  const meta = [height && `${roundText(height.value / 10)} cm`, mass && `${roundText(mass.value)} kg`, dof && t("{n} DOF", { n: roundText(dof.value) })].filter(Boolean).join(" · ");
  return { name: r.name, href: robotHref(r.slug), photo: robotPhoto(r.slug)?.src ?? null, price: price ? money(price.amount, price.currency) : null, meta };
};

// ---------- DataTable ----------

/** one table column */
export type Column = {
  /** the cell key in each row's cells, and the sort key FilterBar uses (data-<key> on the row) */
  key: string;
  label: string;
  /** the small second header line: a unit or a word */
  unit?: string;
  /** "num" (default): right-aligned numbers. "text": left-aligned */
  align?: "num" | "text";
  /** cell style: "vendor" (plain, label colour) or "name" (the row's link) */
  role?: "vendor" | "name";
  /** a header tooltip */
  title?: string;
  /** chip and icon cells are buttons that filter the table to that row's value (needs a FilterBar set facet with this key) */
  filter?: boolean;
  /** header can be clicked to sort (needs a FilterBar on the same table): "asc" or "desc" first */
  sort?: "asc" | "desc";
};

/** a cell: text, a number, a link, chips (live: inked, good: green), an icon that stands for a word, a bar or a list of links; null or "" is the muted dot */
export type Cell = string | number | null | undefined | { text: string; href?: string; title?: string; card?: string; thumb?: Pic | null } | { chips: string[]; live?: string[]; good?: string[] } | { icon: string; text: string } | { bar: number; text: string } | { links: { text: string; href: string; title?: string }[] };

export type Row = {
  /** stable id: the compare tick's value and the FilterBar event's ids (a record id) */
  id: string;
  /** the name the compare tray lists */
  name?: string;
  cells: Record<string, Cell>;
  /**
   * values FilterBar filters and sorts on, written as data-<key> on the <tr>. Numbers as plain
   * numbers; several values (a facet with more than one) joined with "|"; missing as "" or left out.
   * "name" is the text the name box searches.
   */
  data?: Record<string, string | number | undefined | null>;
  /** starts ticked for compare */
  picked?: boolean;
};

// ---------- FilterBar ----------

/**
 * a filter button. "set": choices are the values in the rows' data-<key> (or `options`, to fix
 * their order and wording), each with its count. "range": a min and max box over a number.
 */
export type Facet =
  | { key: string; label: string; kind: "set"; options?: { value: string; label: string }[] }
  | { key: string; label: string; kind: "range"; unit?: string; step?: number };
/** a sort choice; `first` is the direction a fresh pick starts in (default "desc") */
export type SortOption = { key: string; label: string; first?: "asc" | "desc" };

/** PlaceMap: a dot on the map (one city) and a group in its side list (one country) */
export type MapDot = { label: string; count: number; lon: number; lat: number; weight: number; title: string; href?: string };
export type MapGroup = { label: string; href?: string; items: { text: string; href?: string }[] };
