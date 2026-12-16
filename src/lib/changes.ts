// The change log (data/history/<year>.jsonl, written by scripts/history.ts) for the site: the
// /changes/ table, the Atom feed and each record's history block read it through here. Events
// are read as committed, never derived from git.
import { actuators, robotRecords, shortVendor, vendors } from "./data";
import { SPECS } from "./specs";
import { ROBOT_SPECS } from "./kit";
import { AVAILABILITY_LABEL } from "./robots";
import { STOCK } from "./product";
import { HAND_SPECS, handName, hands } from "./hands";
import { DRIVER_SPECS, driverName, drivers } from "./drivers";
import { STATUS_LABEL, TELEOP_SPECS, fullName as teleopName, teleop } from "./teleop";
import { actuatorHref, driverHref, handHref, robotHref, teleopHref, vendorHref } from "./routes";
import type { HistoryEvent, Kind, Value, Url } from "../../scripts/history-core";
import { pageUrls } from "./pages";

export type { HistoryEvent, Kind };

const files = import.meta.glob("../../data/history/*.jsonl", { query: "?raw", import: "default", eager: true }) as Record<string, string>;

/** every event, oldest first, as logged */
export const events: HistoryEvent[] = Object.keys(files)
  .sort()
  .flatMap((f) =>
    files[f]
      .split("\n")
      .filter(Boolean)
      .map((l) => JSON.parse(pageUrls(l)) as HistoryEvent),
  );

/** newest first; within a day the log's own order is kept */
export const newest = (list: HistoryEvent[] = events) => list.map((e, i) => ({ e, i })).sort((a, b) => b.e.date.localeCompare(a.e.date) || b.i - a.i).map((x) => x.e);

// ---- the record an event names ----

const robotName = new Map(robotRecords.map((r) => [r.id, `${shortVendor(r.vendor)} ${r.model}${r.variant ? ` ${r.variant}` : ""}`]));
const actuatorName = new Map(actuators.map((a) => [a.id, `${shortVendor(a.vendor)} ${a.model}${a.variant ? ` ${a.variant}` : ""}`]));
const handNames = new Map(hands.map((h) => [h.id, handName(h)]));
const driverNames = new Map(drivers.map((d) => [d.id, driverName(d)]));
const teleopNames = new Map(teleop.map((t) => [t.id, teleopName(t)]));
const vendorName = new Map(vendors.map((v) => [v.slug, shortVendor(v.name)]));

/** the record's name and page; no page for a record no longer on record */
export const recordOf = (kind: Kind, id: string): { name: string; href?: string } => {
  if (kind === "robot") return robotName.has(id) ? { name: robotName.get(id)!, href: robotHref(id.replace("/", "-")) } : { name: id };
  if (kind === "actuator") return actuatorName.has(id) ? { name: actuatorName.get(id)!, href: actuatorHref(id) } : { name: id };
  if (kind === "hand") return handNames.has(id) ? { name: handNames.get(id)!, href: handHref(id) } : { name: id };
  if (kind === "driver") return driverNames.has(id) ? { name: driverNames.get(id)!, href: driverHref(id) } : { name: id };
  if (kind === "teleop") return teleopNames.has(id) ? { name: teleopNames.get(id)!, href: teleopHref(id) } : { name: id };
  return vendorName.has(id) ? { name: vendorName.get(id)!, href: vendorHref(id) } : { name: id };
};

export const KIND_LABEL: Record<Kind, string> = { robot: "robot", actuator: "actuator", hand: "hand", driver: "driver", teleop: "teleop", vendor: "vendor" };
export const TYPE_LABEL: Record<HistoryEvent["type"], string> = { "record-added": "new record", "record-removed": "record removed", added: "added", changed: "changed", removed: "removed" };

// ---- the fact an event names ----

const words = (k: string) => {
  const s = k.replace(/_/g, " ");
  return s[0].toUpperCase() + s.slice(1);
};
const host = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return u;
  }
};
const LIST_LABEL: Record<string, string> = { actuators: "Actuator", chips: "Chip", sensors: "Sensor", models: "Model", software: "Software", used_in: "Used in", hands: "Hand", drives: "Drives", tracking: "Tracking", haptics: "Haptics", connectivity: "Connectivity", "facts.product_lines": "Product line", prices: "Price", stock: "Stock" };
const FACT_LABEL: Record<string, string> = { availability: "Availability", transmission: "Drive", driver: "Driver", drive: "Drive", interfaces: "Bus", control: "Control", feedback: "Feedback", motors: "Motors", open_source: "Open source", "facts.name_zh": "Chinese name", "facts.legal_name": "Legal name", "facts.parent": "Parent", "facts.headquarters": "Headquarters", "facts.founded": "Founded" };

/** the group a path belongs to, for the table's filter: spec, price, stock, … */
export const fieldGroup = (path?: string) => {
  if (!path) return "record";
  if (path.startsWith("specs.") || path.startsWith("attributes.") || path === "transmission" || path === "driver" || path === "drive") return "spec";
  if (path.startsWith("prices[")) return "price";
  if (path.startsWith("stock[") || path === "availability") return "availability";
  if (path.startsWith("facts.")) return "vendor fact";
  if (path.startsWith("used_in[")) return "used in";
  if (path.startsWith("actuators[")) return "actuators";
  if (path.startsWith("hands[")) return "hands";
  if (path.startsWith("drives[")) return "drives";
  if (path === "open_source") return "spec";
  if (path === "interfaces" || path === "control" || path === "feedback" || path === "motors") return "spec";
  return "on board";
};

/** a spec's label and unit, as the record's own page labels it */
const specOf = (kind: Kind, key: string) => {
  if (kind === "robot" && ROBOT_SPECS[key]) return ROBOT_SPECS[key];
  if (kind === "hand" && HAND_SPECS[key]) return { label: HAND_SPECS[key].label, unit: HAND_SPECS[key].unit, scale: undefined };
  if (kind === "driver" && DRIVER_SPECS[key]) return { label: DRIVER_SPECS[key].label, unit: DRIVER_SPECS[key].unit, scale: undefined };
  if (kind === "teleop" && TELEOP_SPECS[key]) return { label: TELEOP_SPECS[key].label, unit: TELEOP_SPECS[key].unit, scale: undefined };
  if (SPECS[key]) return { label: SPECS[key].label, unit: SPECS[key].unit, scale: undefined };
  return { label: words(key.replace(/_(nm|kg|mm|v|a|w|rpm|h|wh|m_s|g)$/, "")), unit: "", scale: undefined };
};

/** "Peak torque", "Price · shop.unitree.com", "Sensor" */
export const fieldLabel = (kind: Kind, path?: string) => {
  if (!path) return "";
  if (FACT_LABEL[path]) return FACT_LABEL[path];
  const spec = path.match(/^(specs|attributes)\.(.+)$/);
  if (spec) return specOf(kind, spec[2]).label;
  const list = path.match(/^([^[]+)\[(.*)\]$/);
  if (list) {
    const label = LIST_LABEL[list[1]] ?? words(list[1]);
    return list[1] === "prices" || list[1] === "stock" ? `${label} · ${host(list[2])}` : label;
  }
  return words(path.replace(/^facts\./, ""));
};

const scalar = (kind: Kind, path: string, v: string | number) => {
  if (path === "availability" && kind === "teleop") return STATUS_LABEL[v] ?? String(v);
  if (path === "availability") return AVAILABILITY_LABEL[v] ?? String(v);
  if (path.startsWith("stock[")) return STOCK[v] || String(v).replace(/_/g, " ");
  const spec = path.match(/^specs\.(.+)$/);
  if (spec && typeof v === "number") {
    const s = specOf(kind, spec[1]);
    const n = s.scale ? Math.round(v * s.scale * 1000) / 1000 : v;
    return `${n.toLocaleString("en-US", { maximumFractionDigits: 3 })}${s.unit ? ` ${s.unit}` : ""}`;
  }
  if (path.startsWith("prices[")) {
    const [amount, currency] = String(v).split(" ");
    const n = Number(amount);
    return Number.isFinite(n) ? `${n.toLocaleString("en-US", { maximumFractionDigits: 2 })} ${currency ?? ""}`.trim() : String(v);
  }
  // a robot's hand option: "Dex3-1 · option · 74137.5 USD" → "… · 74,137.5 USD"
  if (path.startsWith("hands[")) return String(v).replace(/(\d+(?:\.\d+)?) ([A-Z]{3})$/, (_, n, c) => `${Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 })} ${c}`);
  return String(v);
};

/** a value as text: arrays (several claims) joined with " / " */
export const valueText = (kind: Kind, path: string | undefined, v: Value | undefined) =>
  v === undefined || !path ? null : Array.isArray(v) ? v.map((x) => scalar(kind, path, x)).join(" / ") : scalar(kind, path, v);

/** the source page behind the new value, or the old one for a removal */
export const sourceOf = (e: HistoryEvent): string | undefined => {
  const u: Url | undefined = e.new_url ?? e.old_url;
  return Array.isArray(u) ? u[0] : u || undefined;
};

/** a record's events, newest first */
export const historyOf = (kind: Kind, id: string) => newest(events.filter((e) => e.kind === kind && e.id === id));
/** true when there is more to say than that the record was added */
export const hasHistory = (kind: Kind, id: string) => events.some((e) => e.kind === kind && e.id === id && e.type !== "record-added");

/** one line on what happened, for the feed: "Peak torque changed: 48 N·m → 60 N·m" */
export const sentence = (e: HistoryEvent) => {
  const field = fieldLabel(e.kind, e.path);
  const was = valueText(e.kind, e.path, e.old);
  const now = valueText(e.kind, e.path, e.new);
  if (e.type === "record-added") return "Added to Kinepedia";
  if (e.type === "record-removed") return "Taken off Kinepedia";
  if (e.type === "added") return `${field} added: ${now}`;
  if (e.type === "removed") return `${field} removed: ${was}`;
  return was === now ? `${field}: new source for ${now}` : `${field} changed: ${was} → ${now}`;
};
