// The change log's two pure halves, shared by `npm run history` and its one-off backfill:
//   facts(kind, doc)      a record's sourced facts as { path: { v, u } } (value, source url)
//   diff(before, after)   the events that turn one snapshot into the other
// Only sourced facts count: specs, attributes, transmission (a hand's drive), an actuator's driver, prices and stock, availability,
// actuator lists, a robot's hands, a driver's buses, modes, feedback, motors and drives, a teleop rig's open-source claim, tracking, haptics,
// sensors, software, connectivity and drives, on-board entries, used_in, vendor facts, and a robot's graph edges (graphFacts). Photos, links, aliases, notes,
// `about`, quote wording and `retrieved` dates are left out, so editing them is not an event.
//
// Paths never hold an array index (an insert would make every later entry "change"). Lists
// that are sets (actuators, on-board entries, used_in, product lines) are keyed by identity and
// only ever get added or removed. A spec with several claims is one path whose value and url are
// arrays in file order.

export type Kind = "robot" | "actuator" | "hand" | "driver" | "teleop" | "vendor";
export type Scalar = string | number;
export type Value = Scalar | Scalar[];
export type Url = string | string[];
export type Fact = { v: Value; u: Url };
export type Facts = Record<string, Fact>;
/** "<kind>:<id>" → facts */
export type Snapshot = Record<string, Facts>;

export type EventType = "added" | "changed" | "removed" | "record-added" | "record-removed";
export type HistoryEvent = {
  date: string;
  kind: Kind;
  id: string;
  type: EventType;
  /** the fact's path; absent on record events */
  path?: string;
  old?: Value;
  new?: Value;
  old_url?: Url;
  new_url?: Url;
};

type Doc = Record<string, any>;

const one = <T>(xs: T[]): T | T[] => (xs.length === 1 ? xs[0] : xs);
const clean = (v: unknown): Scalar | undefined => (typeof v === "number" || (typeof v === "string" && v.trim() !== "") ? (typeof v === "string" ? v.trim() : v) : undefined);

/** several (value, url) pairs as one fact; nothing if none has a value */
const fact = (pairs: { v: unknown; u: unknown }[]): Fact | undefined => {
  const ok = pairs.map((p) => ({ v: clean(p.v), u: typeof p.u === "string" ? p.u : "" })).filter((p) => p.v !== undefined) as { v: Scalar; u: string }[];
  if (!ok.length) return undefined;
  const urls = ok.map((p) => p.u);
  return { v: one(ok.map((p) => p.v)), u: urls.every((u) => u === urls[0]) ? urls[0] : urls };
};

/** add facts for a list that is a set: keyed by identity, a second entry with the same key gets "~<label>" */
const setOf = (out: Facts, group: string, items: { key: string; label: string; u: string }[]) => {
  for (const it of items) {
    let k = `${group}[${it.key}]`;
    if (out[k]) k = `${group}[${it.key}~${it.label}]`;
    for (let n = 2; out[k]; n++) k = `${group}[${it.key}~${it.label}~${n}]`;
    out[k] = { v: it.label, u: it.u };
  }
};

const money = (p: Doc) => (typeof p.amount === "number" && p.currency ? `${p.amount} ${p.currency}` : undefined);

/** a listing's page without a store-market pin (?country=DE), so pinning a link to one market
 * logs a price change, not a removed and an added listing */
const listingKey = (u: string) => u.replace(/([?&])country=[A-Za-z]{2}(&|$)/, (_, a, b) => (b ? a : "")).replace(/[?&]$/, "");

/** prices, grouped by the page they come from: prices[<url>] and stock[<url>] */
const prices = (out: Facts, list: Doc[] | undefined, url: (p: Doc) => string | undefined) => {
  const byUrl = new Map<string, { u: string; ps: Doc[] }>();
  for (const p of list ?? []) {
    const u = url(p);
    if (!u) continue;
    const k = listingKey(u);
    const g = byUrl.get(k) ?? { u, ps: [] };
    g.ps.push(p);
    byUrl.set(k, g);
  }
  for (const [k, { u, ps }] of byUrl) {
    const f = fact(ps.map((p) => ({ v: money(p), u })));
    if (f) out[`prices[${k}]`] = f;
    if (ps.some((p) => p.availability)) {
      const s = fact(ps.map((p) => ({ v: p.availability ?? "unknown", u })));
      if (s) out[`stock[${k}]`] = s;
    }
  }
};

/** a record's sourced facts. Tolerant of old shapes: anything it can't read is skipped. */
export const facts = (kind: Kind, doc: Doc): Facts => {
  const out: Facts = {};
  if (!doc || typeof doc !== "object") return out;
  const src = (k: unknown) => (typeof k === "string" ? doc.sources?.[k]?.url : undefined) as string | undefined;
  const put = (path: string, f: Fact | undefined) => f && (out[path] = f);

  if (kind === "vendor") {
    for (const [k, list] of Object.entries((doc.facts ?? {}) as Record<string, Doc[]>)) {
      if (!Array.isArray(list)) continue;
      if (k === "product_lines") setOf(out, "facts.product_lines", list.filter((c) => clean(c.value) !== undefined).map((c) => ({ key: String(c.value).trim(), label: String(c.value).trim(), u: c.url ?? "" })));
      else put(`facts.${k}`, fact(list.map((c) => ({ v: c.value, u: c.url }))));
    }
    return out;
  }

  for (const group of ["specs", "attributes"])
    for (const [k, list] of Object.entries((doc[group] ?? {}) as Record<string, Doc[]>))
      if (Array.isArray(list)) put(`${group}.${k}`, fact(list.map((c) => ({ v: c.value, u: src(c.source) }))));
  prices(out, doc.prices, (p) => src(p.source));

  if (kind === "actuator") {
    if (doc.transmission?.type) put("transmission", fact([{ v: doc.transmission.type, u: src(doc.transmission.source) }]));
    // the driver: a driver record's id, or "built in" when the source names no separate product
    if (doc.driver?.source) put("driver", fact([{ v: doc.driver.id ?? (doc.driver.integrated ? "built in" : "external"), u: src(doc.driver.source) }]));
    if (Array.isArray(doc.used_in)) setOf(out, "used_in", doc.used_in.filter((u: Doc) => clean(u.robot) !== undefined).map((u: Doc) => ({ key: String(u.robot).trim(), label: String(u.robot).trim(), u: u.url ?? "" })));
    return out;
  }

  // a robot's and a hand's own on/off-sale status
  if (doc.availability?.status) put("availability", fact([{ v: doc.availability.status, u: src(doc.availability.source) }]));
  if (kind === "hand") {
    if (doc.drive?.type) put("drive", fact([{ v: doc.drive.type, u: src(doc.drive.source) }]));
    if (Array.isArray(doc.actuators))
      setOf(out, "actuators", doc.actuators.filter((a: Doc) => a.actuator || a.label).map((a: Doc) => ({ key: a.actuator ?? a.label, label: a.label ?? a.actuator, u: src(a.source) ?? "" })));
    if (Array.isArray(doc.sensors))
      setOf(out, "sensors", doc.sensors.filter((x: Doc) => x.part || x.label).map((x: Doc) => ({ key: x.part ?? x.label, label: x.label ?? x.part, u: src(x.source) ?? "" })));
    return out;
  }
  // a teleop rig's quoted lists, each a set keyed by its label; what it drives keyed by the hand or
  // robot it links (both, when it names both), or its label
  if (kind === "teleop") {
    if (doc.open_source?.source) put("open_source", fact([{ v: doc.open_source.what ?? "open", u: src(doc.open_source.source) }]));
    for (const group of ["tracking", "haptics", "sensors", "software", "connectivity"])
      if (Array.isArray(doc[group])) setOf(out, group, doc[group].filter((x: Doc) => clean(x.label) !== undefined).map((x: Doc) => ({ key: String(x.label).trim(), label: String(x.label).trim(), u: src(x.source) ?? "" })));
    if (Array.isArray(doc.drives))
      setOf(out, "drives", doc.drives.filter((d: Doc) => d.hand || d.robot || d.label).map((d: Doc) => ({ key: [d.hand, d.robot].filter(Boolean).join("+") || d.label, label: d.label ?? d.hand ?? d.robot, u: src(d.source) ?? "" })));
    return out;
  }
  // a driver's quoted lists (buses, control modes, feedback, motor types) as one value each, and the
  // actuators, robots and hands it is documented to run as a set
  if (kind === "driver") {
    for (const k of ["interfaces", "control", "feedback", "motors"])
      if (Array.isArray(doc[k]?.list)) put(k, fact([{ v: doc[k].list.join(", "), u: src(doc[k].source) }]));
    if (Array.isArray(doc.drives))
      setOf(out, "drives", doc.drives.filter((d: Doc) => d.actuator || d.robot || d.hand || d.label).map((d: Doc) => ({ key: d.actuator ?? d.robot ?? d.hand ?? d.label, label: d.label ?? d.actuator ?? d.robot ?? d.hand, u: src(d.source) ?? "" })));
    return out;
  }

  // robot
  if (Array.isArray(doc.actuators))
    setOf(out, "actuators", doc.actuators.filter((a: Doc) => a.actuator || a.label).map((a: Doc) => ({ key: a.actuator ?? a.label, label: a.label ?? a.actuator, u: src(a.source) ?? "" })));
  for (const group of ["chips", "sensors", "models", "software"])
    if (Array.isArray(doc[group]))
      setOf(
        out,
        group,
        doc[group]
          .filter((x: Doc) => x.part || x.options || x.label)
          .map((x: Doc) => ({ key: x.part ?? (Array.isArray(x.options) ? x.options.map((o: Doc) => o.part).join("+") : x.label), label: x.label ?? x.part, u: src(x.source) ?? "" })),
      );
  // the hands it ships with or offers: one entry per hand, its fit and option price in the value
  if (Array.isArray(doc.hands))
    setOf(
      out,
      "hands",
      doc.hands
        .filter((h: Doc) => h.hand || h.label)
        .map((h: Doc) => ({ key: h.hand ?? h.label, label: [h.label ?? h.hand, h.fit, h.price && money(h.price)].filter(Boolean).join(" · "), u: h.url ?? "" })),
    );
  return out;
};

/**
 * A bill of materials graph's edges (data/graph, docs/graph.md), logged as facts of its robot:
 * graph[<from> <relation> <to>] (no `to` for bought_in, "-" in its place). The value says the edge
 * in words with its scope, e.g. "Joint motor designed by Unitree Robotics (company)", so an edge
 * moved to other ends is a removal and an addition, never a silent move. Two sources for one edge
 * are one fact whose value and url are lists in file order, like a spec with several claims.
 */
export const graphFacts = (doc: Doc): Facts => {
  const out: Facts = {};
  if (!doc || !Array.isArray(doc.edges)) return out;
  const name = new Map<string, string>([["robot", "Robot"], ["maker", "the maker"]]);
  for (const n of Array.isArray(doc.nodes) ? doc.nodes : []) if (n?.id) name.set(n.id, n.name ?? n.id);
  const groups = new Map<string, { v: unknown; u: unknown }[]>();
  for (const e of doc.edges as Doc[]) {
    if (!e?.from || !e.relation) continue;
    const words = `${name.get(e.from) ?? e.from} ${String(e.relation).replace(/_/g, " ")}${e.to ? ` ${name.get(e.to) ?? e.to}` : " (seller not named)"}`;
    const k = `graph[${e.from} ${e.relation} ${e.to ?? "-"}]`;
    groups.set(k, [...(groups.get(k) ?? []), { v: e.scope ? `${words} (${e.scope})` : words, u: doc.sources?.[e.source]?.url }]);
  }
  for (const [k, pairs] of groups) {
    const f = fact(pairs);
    if (f) out[k] = f;
  }
  return out;
};

/** the robot id a graph file under data/graph/ belongs to */
export const graphRobot = (path: string, doc: Doc): string | undefined => {
  const m = path.match(/^data\/graph\/(.+)\.yaml$/);
  if (!m) return undefined;
  return typeof doc?.robot === "string" ? doc.robot : m[1];
};

export const recordKey = (kind: Kind, id: string) => `${kind}:${id}`;
export const splitKey = (key: string) => {
  const i = key.indexOf(":");
  return { kind: key.slice(0, i) as Kind, id: key.slice(i + 1) };
};

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** events from one snapshot to the next, in a stable order (record key, then path) */
export const diff = (before: Snapshot, after: Snapshot, date: string): HistoryEvent[] => {
  const events: HistoryEvent[] = [];
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].sort();
  for (const key of keys) {
    const { kind, id } = splitKey(key);
    const a = before[key];
    const b = after[key];
    if (!a) {
      events.push({ date, kind, id, type: "record-added" });
      continue;
    }
    if (!b) {
      events.push({ date, kind, id, type: "record-removed" });
      continue;
    }
    const paths = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
    // a keyed entry whose key moved but whose value didn't (an on-board entry linked to a part
    // record, a price whose page moved) is not a removal plus an addition: with the same url it
    // is nothing, with a new url it is one change of source
    const group = (p: string) => p.slice(0, p.indexOf("["));
    const gone = paths.filter((p) => p.includes("[") && a[p] && !b[p]);
    const moved = new Map<string, string>(); // new path → old path
    for (const p of paths.filter((p) => p.includes("[") && b[p] && !a[p])) {
      const i = gone.findIndex((q) => group(q) === group(p) && same(a[q].v, b[p].v));
      if (i < 0) continue;
      moved.set(p, gone[i]);
      gone.splice(i, 1);
    }
    const movedFrom = new Set(moved.values());
    for (const path of paths) {
      const x = a[path];
      const y = b[path];
      if (!x && moved.has(path)) {
        const o = a[moved.get(path)!];
        if (!same(o.u, y.u)) events.push({ date, kind, id, type: "changed", path, old: o.v, new: y.v, old_url: o.u, new_url: y.u });
      } else if (!x) events.push({ date, kind, id, type: "added", path, new: y.v, new_url: y.u });
      else if (!y) movedFrom.has(path) || events.push({ date, kind, id, type: "removed", path, old: x.v, old_url: x.u });
      else if (!same(x, y)) events.push({ date, kind, id, type: "changed", path, old: x.v, new: y.v, old_url: x.u, new_url: y.u });
    }
  }
  return events;
};

/** which kind a data file is, and its record id, from its path under data/ */
export const fileRecord = (path: string, doc: Doc): { kind: Kind; id: string } | undefined => {
  const m = path.match(/^data\/(robots|actuators|hands|drivers|teleop|vendors)\/(.+)\.yaml$/);
  if (!m) return undefined;
  if (m[1] === "vendors") return { kind: "vendor", id: typeof doc?.slug === "string" ? doc.slug : m[2] };
  return { kind: m[1] === "robots" ? "robot" : m[1] === "hands" ? "hand" : m[1] === "drivers" ? "driver" : m[1] === "teleop" ? "teleop" : "actuator", id: typeof doc?.id === "string" ? doc.id : m[2] };
};

/** a snapshot with sorted keys, so writing it twice gives the same bytes */
export const sortSnapshot = (s: Snapshot): Snapshot =>
  Object.fromEntries(
    Object.keys(s)
      .sort()
      .map((k) => [k, Object.fromEntries(Object.keys(s[k]).sort().map((p) => [p, s[k][p]]))]),
  );
