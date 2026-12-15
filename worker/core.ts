// Watch alerts, the part with no Worker or Node APIs in it (docs/alerts.md): what a watch is,
// which change-log events it matches, and the words of the confirm and alert emails. The Worker
// (worker/index.ts) and the dry run (scripts/alerts.ts) both use it, so a dry run prints exactly
// what the Worker would send.

// ---------- the feed (/alerts/feed.json, built by src/pages/alerts/feed.json.ts) ----------

export type TableName = "robots" | "actuators" | "hands" | "vendors";
export type FeedFacet = { key: string; kind: "set" | "range"; label: string; unit?: string };
export type FeedRow = { id: string; name: string; href: string; data: Record<string, string | number> };
export type FeedTable = { facets: FeedFacet[]; rows: FeedRow[] };
export type FeedEvent = {
  /** a hash of the logged line: the same event always has the same key */
  key: string;
  date: string;
  kind: "robot" | "actuator" | "hand" | "teleop" | "vendor";
  /** the table a filter watch matches it in; none for teleop rigs, which have no watchable table */
  table?: TableName;
  /** the record's row id in its table (a robot's slug, an actuator's id, a vendor's slug) */
  row: string;
  /** the vendor slug the record sits under */
  vendor: string;
  /** a part record an on-board entry names, when the event is about one */
  part?: string;
  type: "added" | "changed" | "removed" | "record-added" | "record-removed";
  name: string;
  href?: string;
  /** one line, as /changes/ words it: "Peak torque changed: 48 N·m → 60 N·m" */
  text: string;
  source?: string;
  /** "graph": a supply-chain line; an email folds a record's into one */
  group?: "graph";
  /** the field group, as /changes/ filters it (lib/changes fieldGroup): record, spec, price, availability, … */
  field?: string;
};
export type Feed = {
  latest: string;
  events: FeedEvent[];
  /** everything with a page that can be watched: "robot:unitree-g1" → name and address */
  pages: Record<string, { name: string; href: string }>;
  /** a page's picture for the emails, by page address: "/robots/unitree-g1/" → a square JPEG's path */
  pics?: Record<string, string>;
  tables: Record<TableName, FeedTable>;
};

export const TABLES: TableName[] = ["robots", "actuators", "hands", "vendors"];
export const FREQUENCIES = ["daily", "weekly"] as const;
export type Frequency = (typeof FREQUENCIES)[number];

// ---------- watches ----------

/** a table filter, as the table's address writes it (components/tables/UrlFilters.astro) */
export type Filter = { q: string; sets: Record<string, string[]>; ranges: Record<string, { min?: number; max?: number }> };

export type Target =
  | { kind: "robot" | "actuator" | "hand" | "teleop" | "vendor" | "part"; id: string }
  | { kind: "filter"; table: TableName; filter: Filter }
  /** everything in the change log */
  | { kind: "all" }
  /** some categories of change (CATEGORIES), sorted, never all of them (that is "all") */
  | { kind: "cat"; cats: Category[] };

/**
 * The broad watches' categories. Together they cover every event exactly once (catOf), so all of
 * them is the same watch as "all". Only what the change log can tell apart: a new record of a
 * kind is a "record-added" event; prices and availability are field groups. A new record of a
 * kind with no category of its own (drivers, teleop rigs) falls in "other".
 */
export const CATEGORIES = [
  { id: "new-robots", label: "New robots", changes: "/changes/?kind=robot&type=new%20record" },
  { id: "new-actuators", label: "New actuators", changes: "/changes/?kind=actuator&type=new%20record" },
  { id: "new-hands", label: "New hands", changes: "/changes/?kind=hand&type=new%20record" },
  { id: "new-vendors", label: "New vendors", changes: "/changes/?kind=vendor&type=new%20record" },
  { id: "prices", label: "Price changes", changes: "/changes/?field=price" },
  { id: "availability", label: "Availability", changes: "/changes/?field=availability" },
  { id: "other", label: "Specs and other changes", changes: "/changes/" },
] as const;
export type Category = (typeof CATEGORIES)[number]["id"];
const CAT = new Map(CATEGORIES.map((c) => [c.id as Category, c]));

/** the one category an event falls in */
export const catOf = (e: Pick<FeedEvent, "kind" | "type" | "field">): Category => {
  if (e.type === "record-added") {
    const c = `new-${e.kind}s` as Category;
    return CAT.has(c) ? c : "other";
  }
  if (e.field === "price") return "prices";
  if (e.field === "availability") return "availability";
  return "other";
};

/** true for the watches on categories of change rather than on one thing */
export const isBroad = (t: Target) => t.kind === "all" || t.kind === "cat";
export const isBroadKey = (key: string) => key === "all" || key.startsWith("cat:");

/** "robot:unitree-g1", "part:chips/jetson-orin-nx", "filter:robots?type=humanoid&price_max=50000", "all", "cat:new-robots,prices" */
export const parseTarget = (raw: string, feed: Feed): Target | null => {
  if (raw.length > 400) return null;
  if (raw.trim() === "all") return { kind: "all" };
  const cats = raw.trim().match(/^cat:([a-z,-]+)$/);
  if (cats) {
    const ids = cats[1].split(",").filter(Boolean);
    if (!ids.length || ids.some((c) => !CAT.has(c as Category))) return null;
    const set = new Set(ids);
    const sorted = CATEGORIES.map((c) => c.id as Category).filter((c) => set.has(c));
    return sorted.length === CATEGORIES.length ? { kind: "all" } : { kind: "cat", cats: sorted };
  }
  const m = raw.trim().match(/^(robot|actuator|hand|teleop|vendor|part|filter):(.+)$/);
  if (!m) return null;
  const [, kind, rest] = m;
  if (kind !== "filter") return feed.pages[`${kind}:${rest}`] ? { kind: kind as "robot", id: rest } : null;
  const [table, query = ""] = rest.split(/\?(.*)/s);
  if (!TABLES.includes(table as TableName)) return null;
  const { facets, rows } = feed.tables[table as TableName];
  const p = new URLSearchParams(query);
  // the name box: words only (letters, digits, - . +), as it goes into the email's subject
  const q = (p.get("q") ?? "").toLowerCase().replace(/[^\p{L}\p{N}\s.+-]/gu, " ").replace(/\s+/g, " ").trim();
  if (q.length > 40) return null;
  const filter: Filter = { q, sets: {}, ranges: {} };
  for (const f of facets) {
    if (f.kind === "set") {
      // only values some row has: nothing a stranger types reaches an email
      const known = new Set(rows.flatMap((r) => String(r.data[f.key] ?? "").split("|")).map((v) => v.trim().toLowerCase()).filter(Boolean));
      const values = p.getAll(f.key).flatMap((v) => v.split(",")).map((v) => v.trim().toLowerCase()).filter(Boolean);
      if (values.some((v) => !known.has(v))) return null;
      if (values.length) filter.sets[f.key] = [...new Set(values)].sort().slice(0, 20);
    } else {
      const n = (k: string) => {
        const v = p.get(k);
        return v === null || v.trim() === "" || !Number.isFinite(Number(v)) || Math.abs(Number(v)) > 1e9 ? undefined : Number(v);
      };
      const [min, max] = [n(`${f.key}_min`), n(`${f.key}_max`)];
      if (min !== undefined || max !== undefined) filter.ranges[f.key] = { ...(min !== undefined && { min }), ...(max !== undefined && { max }) };
    }
  }
  // a filter on nothing would be every change to the table: not a watch we take
  if (!filter.q && !Object.keys(filter.sets).length && !Object.keys(filter.ranges).length) return null;
  return { kind: "filter", table: table as TableName, filter };
};

/** the one spelling of a target, so the same watch is never stored twice */
export const targetKey = (t: Target, feed: Feed): string => {
  if (t.kind === "all") return "all";
  if (t.kind === "cat") return `cat:${t.cats.join(",")}`;
  if (t.kind !== "filter") return `${t.kind}:${t.id}`;
  const p = new URLSearchParams();
  if (t.filter.q) p.set("q", t.filter.q);
  for (const f of feed.tables[t.table].facets) {
    if (t.filter.sets[f.key]) p.set(f.key, t.filter.sets[f.key].join(","));
    const r = t.filter.ranges[f.key];
    if (r?.min !== undefined) p.set(`${f.key}_min`, String(r.min));
    if (r?.max !== undefined) p.set(`${f.key}_max`, String(r.max));
  }
  return `filter:${t.table}?${p.toString()}`;
};

const num = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** what a watch is called in emails: "Unitree G1", "Robots: type humanoid, price at most 50,000 $" */
const and = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

export const targetLabel = (t: Target, feed: Feed): string => {
  if (t.kind === "all") return "Everything on Kinepedia";
  if (t.kind === "cat") return `${and(t.cats.map((c, i) => (i ? CAT.get(c)!.label.toLowerCase() : CAT.get(c)!.label)))} on Kinepedia`;
  if (t.kind !== "filter") return feed.pages[`${t.kind}:${t.id}`]?.name ?? t.id;
  const parts: string[] = [];
  if (t.filter.q) parts.push(`“${t.filter.q}”`);
  for (const f of feed.tables[t.table].facets) {
    const label = f.label.toLowerCase();
    // "$50,000", "100 N·m"
    const v = (n: number) => (f.unit === "$" ? `$${num(n)}` : `${num(n)}${f.unit ? ` ${f.unit}` : ""}`);
    if (t.filter.sets[f.key]) parts.push(`${label} ${t.filter.sets[f.key].join(" or ")}`);
    const r = t.filter.ranges[f.key];
    if (r?.min !== undefined && r?.max !== undefined) parts.push(`${label} ${v(r.min)} to ${v(r.max)}`);
    else if (r?.min !== undefined) parts.push(`${label} at least ${v(r.min)}`);
    else if (r?.max !== undefined) parts.push(`${label} at most ${v(r.max)}`);
  }
  return `${cap(t.table)}: ${parts.join(", ")}`;
};

/** the watched page's address, path only */
export const targetHref = (t: Target, feed: Feed): string => {
  if (t.kind === "all") return "/changes/";
  if (t.kind === "cat") return t.cats.length === 1 ? CAT.get(t.cats[0])!.changes : "/changes/";
  if (t.kind !== "filter") return feed.pages[`${t.kind}:${t.id}`]?.href ?? "/";
  const key = targetKey(t, feed);
  return `/${t.table}/?${key.split("?")[1]}`;
};

/** the row matches the filter the way the table's FilterBar matches it */
export const rowMatches = (row: FeedRow, f: Filter): boolean => {
  if (f.q) {
    const hay = String(row.data.name ?? row.name).toLowerCase();
    if (!f.q.split(/\s+/).filter(Boolean).every((w) => hay.includes(w))) return false;
  }
  for (const [key, want] of Object.entries(f.sets)) {
    const have = String(row.data[key] ?? "").split("|").map((v) => v.trim().toLowerCase()).filter(Boolean);
    if (!have.some((v) => want.includes(v))) return false;
  }
  for (const [key, { min, max }] of Object.entries(f.ranges)) {
    const raw = row.data[key];
    const n = typeof raw === "number" ? raw : raw === undefined || raw === "" ? NaN : Number(raw);
    if (!Number.isFinite(n)) return false;
    if (min !== undefined && n < min) return false;
    if (max !== undefined && n > max) return false;
  }
  return true;
};

/** the rows a filter matches now, by id */
export const matching = (table: TableName, f: Filter, feed: Feed): string[] => feed.tables[table].rows.filter((r) => rowMatches(r, f)).map((r) => r.id);

// ---------- what a watch is told ----------

export type AlertItem = { date: string; name: string; href?: string; text: string; source?: string; group?: "graph"; cat?: Category };

const item = (e: FeedEvent): AlertItem => ({ date: e.date, name: e.name, href: e.href, text: e.text, source: e.source, ...(e.group && { group: e.group }) });

/** a record's supply-chain lines come in dozens at a time: one line each, pointing at the section */
export const fold = (items: AlertItem[]): AlertItem[] => {
  const graph = new Map<string, AlertItem[]>();
  for (const i of items) if (i.group === "graph") graph.set(i.name, [...(graph.get(i.name) ?? []), i]);
  const done = new Set<string>();
  return items.flatMap((i) => {
    if (i.group !== "graph") return [i];
    const all = graph.get(i.name)!;
    if (all.length === 1) return [i];
    if (done.has(i.name)) return [];
    done.add(i.name);
    return [{ date: all.at(-1)!.date, name: i.name, href: i.href ? `${i.href}#supply-chain` : undefined, text: `Supply chain: ${all.length} changes` }];
  });
};

/**
 * The lines a watch gets for these new events. A record, vendor or part watch gets the events
 * about it (a vendor's include its robots' and actuators'; a part's are the robots' on-board
 * entries naming it). A filter watch gets a line for each record that has newly come to match it,
 * and the events about records that match it now (cam's call, 2026-12-10: "enters or changes";
 * a record leaving the filter says nothing). `matched` is what the filter matched last time
 * (null on the first run after confirming: nothing has "entered" yet); the result's is what it
 * matches now, to keep for next time.
 */
export const collect = (t: Target, events: FeedEvent[], feed: Feed, matched: string[] | null): { items: AlertItem[]; matched: string[] | null } => {
  if (t.kind === "robot") return { items: events.filter((e) => e.kind === "robot" && e.row === t.id).map(item), matched: null };
  if (t.kind === "actuator") return { items: events.filter((e) => e.kind === "actuator" && e.row === t.id).map(item), matched: null };
  if (t.kind === "hand") return { items: events.filter((e) => e.kind === "hand" && e.row === t.id).map(item), matched: null };
  if (t.kind === "teleop") return { items: events.filter((e) => e.kind === "teleop" && e.row === t.id).map(item), matched: null };
  if (t.kind === "vendor") return { items: events.filter((e) => e.vendor === t.id).map(item), matched: null };
  if (t.kind === "all" || t.kind === "cat") {
    const want = t.kind === "cat" ? new Set<Category>(t.cats) : null;
    return { items: events.flatMap((e) => (want && !want.has(catOf(e)) ? [] : [{ ...item(e), cat: catOf(e) }])), matched: null };
  }
  if (t.kind !== "filter") return { items: events.filter((e) => e.part === t.id).map(item), matched: null };
  const now = matching(t.table, t.filter, feed);
  const inNow = new Set(now);
  const before = new Set(matched ?? now);
  const rows = new Map(feed.tables[t.table].rows.map((r) => [r.id, r]));
  const about = events.filter((e) => e.table === t.table && inNow.has(e.row));
  const told = new Set(about.filter((e) => e.type === "record-added").map((e) => e.row));
  const entered: AlertItem[] = now
    .filter((id) => !before.has(id) && !told.has(id))
    .map((id) => ({ date: feed.latest, name: rows.get(id)!.name, href: rows.get(id)!.href, text: "Now matches this filter" }));
  return { items: [...entered, ...about.map(item)], matched: now };
};

// ---------- emails ----------

export type Mail = { to: string; subject: string; text: string; html: string; headers: Record<string, string> };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const abs = (site: string, href: string) => (/^https?:/.test(href) ? href : `${site.replace(/\/$/, "")}${href}`);

// The look: Pilot Light on paper (src/layouts/Base.astro tokens), in tables with inline styles so
// Gmail, Apple Mail and Outlook draw it alike. The <style> block only adds the night palette (Apple
// Mail, iOS Mail, Outlook.com and the like honour it; Gmail's forced dark inverts the light one,
// which the near-neutral paper and ink survive) and a narrower gutter on phones.
const C = { paper: "#f3eee4", surface: "#fbf8f2", raised: "#e9e2d5", line: "#d9cfbf", ink: "#1a140e", label: "#655644", faint: "#8a7a64" };
const FONT = {
  sans: "'IBM Plex Sans',Helvetica,Arial,sans-serif",
  serif: "'IBM Plex Serif',Georgia,'Times New Roman',serif",
  mono: "'IBM Plex Mono',Menlo,Consolas,'Courier New',monospace",
};
const HEAD_CSS = `:root{color-scheme:light dark;supported-color-schemes:light dark}
body{margin:0;padding:0;-webkit-text-size-adjust:100%}
a{text-decoration-thickness:1px;text-underline-offset:2px}
@media (max-width:520px){.k-pad{padding:16px 10px 28px !important}.k-in{padding-left:12px !important;padding-right:12px !important}.k-h1{font-size:24px !important;line-height:30px !important}.k-stack{display:block !important}.k-gap{display:none !important}}
@media (prefers-color-scheme:dark){
.k-bg{background:#15110c !important}
.k-surface{background:#1c1711 !important}
.k-raised{background:#29221a !important}
.k-frame{border-color:#5c5043 !important}
.k-line{border-color:#3a3127 !important}
.k-ink{color:#ebe3d4 !important}
.k-label{color:#a89886 !important}
.k-faint{color:#8c7d69 !important}
.k-bar{background:#3b3229 !important;color:#ebe3d4 !important}
.k-btn{background:#ebe3d4 !important;color:#15110c !important;border-color:#ebe3d4 !important}
.k-mark{background:#ebe3d4 !important}.k-mark div{border-color:#15110c !important}
}
[data-ogsc] .k-ink,[data-ogsc] .k-bar{color:#ebe3d4 !important}[data-ogsc] .k-btn{color:#15110c !important}[data-ogsc] .k-label{color:#a89886 !important}[data-ogsc] .k-faint{color:#8c7d69 !important}
[data-ogsb] .k-bg{background:#15110c !important}[data-ogsb] .k-surface{background:#1c1711 !important}[data-ogsb] .k-raised{background:#29221a !important}[data-ogsb] .k-bar{background:#3b3229 !important}[data-ogsb] .k-btn{background:#ebe3d4 !important}`;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-12-14" → "14 Dec 2026" */
const day = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return y && m && d ? `${d} ${MONTHS[m - 1]} ${y}` : iso;
};
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** a link in ink (or `cls`'s colour), underlined unless `plain` */
const link = (href: string, text: string, style = "", cls = "k-ink") =>
  `<a class="${cls}" href="${esc(href)}" style="color:${cls === "k-label" ? C.label : C.ink};${style}">${text}</a>`;

/** the wordmark: the favicon's hollow square, then the name */
const masthead = (site: Site, note: string) => `<tr><td style="padding:0 0 14px;border-bottom:1px solid ${C.ink}" class="k-frame">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td valign="middle" style="width:18px"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td class="k-mark" width="18" height="18" bgcolor="${C.ink}" style="width:18px;height:18px;background:${C.ink};line-height:0;font-size:0"><div style="width:6px;height:6px;margin:4px;border:2px solid ${C.paper}"></div></td></tr></table></td>
<td valign="middle" style="padding-left:9px;font:600 18px/22px ${FONT.sans}">${link(site.url, esc(site.name), "text-decoration:none")}</td>
<td valign="middle" align="right" class="k-label" style="font:12px/16px ${FONT.mono};color:${C.label}">${esc(note)}</td>
</tr></table></td></tr>`;

/** the page: paper ground, a 600px column, the masthead, then rows, then the small print */
const page = (o: { site: Site; title: string; preheader: string; note: string; body: string; foot: string }) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><meta name="format-detection" content="telephone=no,date=no,address=no,email=no"><title>${esc(o.title)}</title><style>${HEAD_CSS}</style></head>
<body class="k-bg" style="margin:0;padding:0;background:${C.paper}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:${C.paper}">${esc(o.preheader)}${"&#8199;&#847; ".repeat(40)}</div>
<table role="presentation" class="k-bg" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.paper}" style="background:${C.paper}"><tr><td align="center" class="k-pad" style="padding:28px 16px 40px">
<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table role="presentation" class="k-ink" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;color:${C.ink};font:16px/24px ${FONT.sans}">
${masthead(o.site, o.note)}
${o.body}
<tr><td class="k-label k-line" style="padding:16px 0 0;border-top:1px solid ${C.line};font:12px/19px ${FONT.mono};color:${C.label}">${o.foot}</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body></html>`;

const h1 = (text: string) => `<tr><td style="padding:26px 0 18px"><h1 class="k-ink k-h1" style="margin:0;font:400 28px/34px ${FONT.serif};color:${C.ink}">${text}</h1></td></tr>`;
const para = (html: string, pad = "0 0 16px") => `<tr><td style="padding:${pad};font:16px/24px ${FONT.sans}">${html}</td></tr>`;

/** a framed box with a dark mono title bar, as the site's tables have: left the name, right a note */
const panel = (title: string, note: string, rows: string[]) => `<tr><td style="padding:0 0 20px">
<table role="presentation" class="k-surface k-frame" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.surface}" style="background:${C.surface};border:1px solid ${C.ink}">
<tr><td class="k-bar k-in" bgcolor="${C.ink}" style="background:${C.ink};color:${C.paper};padding:5px 14px;font:500 12px/18px ${FONT.mono}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="k-bar" style="color:${C.paper};font:500 12px/18px ${FONT.mono}">${title}</td><td class="k-bar" align="right" valign="top" style="color:${C.paper};font:12px/18px ${FONT.mono};opacity:0.75;white-space:nowrap;padding-left:12px">${note}</td></tr></table>
</td></tr>
${rows.join("\n")}
</table></td></tr>`;

/** a row inside a panel, in 14px sans its lines inherit; every row but the first under the bar has a hairline above it */
const row = (html: string, first: boolean, pad = "12px 14px") =>
  `<tr><td class="k-in k-line" style="padding:${pad};font:14px/21px ${FONT.sans};${first ? "" : `border-top:1px solid ${C.line};`}">${html}</td></tr>`;

/** a square ink button, as a table cell so Outlook keeps its fill */
const button = (href: string, text: string) => `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td class="k-btn" bgcolor="${C.ink}" style="background:${C.ink};border:1px solid ${C.ink}">
<a class="k-btn" href="${esc(href)}" style="display:inline-block;padding:11px 22px;font:600 15px/20px ${FONT.sans};color:${C.paper};text-decoration:none">${text}</a></td></tr></table>`;

/**
 * One logged line, set as the site sets a change: what changed in the label colour, then the
 * value; "was → now" puts the old value in the faint colour. A price's was → now reads in mono, as in the tables.
 * The words are the line's own, cut at its first ": " (a line without one is all value).
 */
const change = (text: string) => {
  const at = text.indexOf(": ");
  const head = at > 0 ? text.slice(0, at) : "";
  const value = at > 0 ? text.slice(at + 2) : text;
  const parts = value.split(" → ");
  const mono = /^Price\b/.test(head) && parts.length === 2;
  const v =
    parts.length === 2
      ? `<span class="k-faint" style="color:${C.faint}">${esc(parts[0])}</span> <span class="k-label" style="color:${C.label}">→</span> <span style="font-weight:500">${esc(parts[1])}</span>`
      : esc(value);
  return `${head ? `<span class="k-label" style="color:${C.label}">${esc(head)}</span>&nbsp; ` : ""}${mono ? `<span style="font:14px/21px ${FONT.mono}">${v}</span>` : v}`;
};
const sourceLink = (href: string) => ` <span class="k-faint" style="color:${C.faint}">·</span> ${link(href, "source", `font:12px/21px ${FONT.mono};color:${C.label}`, "k-label")}`;

/** lines of one record, the record named above them when `named`; a run of lines from one source links it once, on the last */
/**
 * A record's picture, a square tile: one framed image on a raised ground that shows when a client
 * holds images back. Decorative (alt ""), as the record is named beside it. Kept to one element:
 * a digest carries dozens, and Gmail clips a message past ~100 KB.
 */
const tile = (site: Site, src: string, size: number) =>
  `<img class="k-raised k-line" src="${esc(abs(site.url, src))}" width="${size}" height="${size}" alt="" style="display:block;border:1px solid ${C.line};background:${C.raised}">`;

/** a tile beside a block, the block taking the rest of the width */
const besideTile = (site: Site, src: string | undefined, size: number, html: string, valign = "top") =>
  src
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td width="${size + 14}" valign="${valign}">${tile(site, src, size)}</td><td valign="${valign}" style="font:14px/21px ${FONT.sans}">${html}</td></tr></table>`
    : html;

/** a page's picture, if the feed has one (a supply-chain line points into its record's page) */
const picOf = (pics: Record<string, string> | undefined, href: string | undefined) => (href ? pics?.[href.split("#")[0]] : undefined);

const recordRow = (site: Site, rec: { name: string; href?: string; items: AlertItem[] }, named: boolean, first: boolean, img?: string) => {
  const name = named ? `<div style="font-weight:600;font-size:15px">${rec.href ? link(abs(site.url, rec.href), esc(rec.name), "text-decoration:none") : esc(rec.name)}</div>` : "";
  const lines = rec.items
    .filter((i) => i.text)
    .map((i, n, all) => `<div${named ? ` style="margin-top:2px"` : ""}>${change(i.text)}${i.source && i.source !== all[n + 1]?.source ? sourceLink(i.source) : ""}</div>`)
    .join("");
  return row(besideTile(site, img, 48, `${name}${lines}`), first, named || rec.items.length > 1 || img ? "11px 14px 12px" : "10px 14px");
};

/** a group's lines by record, each record where it first comes; the lines keep their order */
const byRecord = (items: AlertItem[]) => {
  const recs = new Map<string, { name: string; href?: string; items: AlertItem[] }>();
  for (const i of items) {
    const r = recs.get(i.name) ?? { name: i.name, href: i.href, items: [] };
    r.items.push(i);
    recs.set(i.name, r);
  }
  return [...recs.values()];
};

export type Site = { url: string; name: string; steward: string };

/** the one email a signup sends: nothing else goes to the address until its link is pressed */
export const confirmMail = (o: { site: Site; to: string; label: string; href: string; frequency: Frequency; confirmUrl: string; broad?: boolean; img?: string }): Mail => {
  const pageUrl = abs(o.site.url, o.href);
  const how = o.frequency === "daily" ? "at most once a day" : "at most once a week";
  // a broad watch is about kinds of change, not one thing that changes
  const when = o.broad ? "about:" : "when this changes:";
  const cadence = `You'll get an email ${how}, only when ${o.broad ? "records change" : "something you watch changes"}. Nothing else.`;
  const ignore = `If this wasn't you, ignore this email: without confirming, nothing more is sent and the address is deleted in 7 days.`;
  const title = `Confirm your ${o.site.name} watch`;
  const text = [
    title,
    "=".repeat(title.length),
    "",
    `Someone, hopefully you, asked ${o.site.name} to email ${o.to} ${when}`,
    "",
    `  ${o.label}`,
    `  ${pageUrl}`,
    "",
    `Confirm: ${o.confirmUrl}`,
    "",
    cadence,
    "",
    "--",
    ignore,
    `${o.site.name}, stewarded by ${o.site.steward}. ${o.site.url}`,
  ].join("\n");
  const html = page({
    site: o.site,
    title,
    preheader: `Press confirm to get ${o.frequency} emails ${o.broad ? "about" : "when this changes:"} ${o.label}.`,
    note: "Confirm",
    body: [
      h1("Confirm your watch"),
      para(`Someone, hopefully you, asked ${esc(o.site.name)} to email <span style="font-weight:600">${esc(o.to)}</span> ${when}`),
      panel(
        "Watching",
        esc(o.frequency === "daily" ? "Daily" : "Weekly"),
        [
          row(
            besideTile(
              o.site,
              o.img,
              64,
              `<div style="font:400 20px/27px ${FONT.serif}">${link(pageUrl, esc(o.label), "text-decoration:none")}</div><div class="k-label" style="font:12px/18px ${FONT.mono};color:${C.label};margin-top:4px;word-break:break-all">${esc(pageUrl.replace(/^https?:\/\//, ""))}</div>`,
              "middle",
            ),
            true,
            "14px 14px 16px",
          ),
        ],
      ),
      `<tr><td style="padding:4px 0 22px">${button(o.confirmUrl, "Confirm")}</td></tr>`,
      para(esc(cadence), "0 0 24px"),
    ].join("\n"),
    foot: `${esc(ignore)}<br>${esc(o.site.name)}, stewarded by ${esc(o.site.steward)}.`,
  });
  return { to: o.to, subject: `Confirm your ${o.site.name} watch: ${o.label}`, text, html, headers: {} };
};

export type DigestGroup = { label: string; href: string; items: AlertItem[]; unsubscribeUrl: string; broad?: boolean };

/** a broad watch's lines under one category: a few named, the rest counted, with a link to them all */
export type Section = { label: string; href: string; total: number; records: number; lines: AlertItem[]; more: number };

/** how many records (or lines) a section names before it counts the rest */
export const SECTION_LINES = 5;

/**
 * A broad watch's lines, by category in CATEGORIES order. A new-record section names the records;
 * the others give a record's one change as its line, or its count ("3 price changes") when it has
 * several. Past SECTION_LINES records, "and N more" links to the category on /changes/, so a day
 * that logs hundreds of events is still a short email.
 */
export const summarize = (items: AlertItem[]): Section[] =>
  CATEGORIES.flatMap((c) => {
    const mine = items.filter((i) => (i.cat ?? "other") === c.id);
    if (!mine.length) return [];
    const byRecord = new Map<string, AlertItem[]>();
    for (const i of mine) byRecord.set(i.name, [...(byRecord.get(i.name) ?? []), i]);
    const isNew = c.id.startsWith("new-");
    const noun = c.id === "prices" ? "price changes" : c.id === "availability" ? "availability changes" : "changes";
    // the records changed most recently first (the log is oldest first; sort is stable within a day)
    const recent = [...byRecord.values()].sort((x, y) => y.at(-1)!.date.localeCompare(x.at(-1)!.date));
    const lines = recent.slice(0, SECTION_LINES).map((list): AlertItem => {
      const first = list[0];
      if (isNew) return { ...first, text: "" };
      if (list.length === 1) return first;
      const graph = list.every((i) => i.group === "graph");
      return { date: list.at(-1)!.date, name: first.name, href: first.href && graph ? `${first.href}#supply-chain` : first.href, text: graph ? `Supply chain: ${list.length} changes` : `${list.length} ${noun}` };
    });
    return [{ label: c.label, href: c.changes, total: mine.length, records: byRecord.size, lines, more: byRecord.size - lines.length }];
  });

/** the same line twice in one email (a watched robot's change, again under "Everything") is said once */
const lineKey = (i: AlertItem) => `${i.date}|${i.name}|${i.text}`;

/** the most lines one email carries; the rest are on /changes/ */
export const MAX_ITEMS = 60;

/** one email for one address: every watch with news, its lines, and a way out of each */
export const digestMail = (o: { site: Site; to: string; frequency: Frequency; groups: DigestGroup[]; unsubscribeAllUrl: string; pics?: Feed["pics"] }): Mail => {
  // what the specific watches already say isn't repeated under a broad one
  const said = new Set(o.groups.filter((g) => !g.broad).flatMap((g) => g.items.map(lineKey)));
  const deduped = o.groups.map((g) => (g.broad ? { ...g, items: g.items.filter((i) => !said.has(lineKey(i))) } : g)).filter((g) => g.items.length);
  // the broad watch, summarized, after the specific ones
  o = { ...o, groups: [...deduped.filter((g) => !g.broad), ...deduped.filter((g) => g.broad)] };
  const folded = o.groups.map((g) => ({ ...g, items: g.broad ? g.items : fold(g.items) }));
  // the subject counts changes, not lines: a folded supply-chain line is many
  const total = o.groups.reduce((n, g) => n + g.items.length, 0);
  let room = MAX_ITEMS;
  const groups = folded.map((g, n) => {
    // what this watch's bar counts: its changes, before folding and the cap
    const count = o.groups[n].items.length;
    // a broad watch's lines are summarized, so at most SECTION_LINES a category, outside the cap
    if (g.broad) return { ...g, count, sections: summarize(g.items), items: [] as AlertItem[], more: 0 };
    const items = g.items.slice(0, Math.max(0, room));
    room -= items.length;
    return { ...g, count, sections: [] as Section[], items, more: g.items.length - items.length };
  });
  const changes = abs(o.site.url, "/changes/");
  const subject =
    o.groups.length === 1 ? `${o.groups[0].label}: ${total === 1 ? "1 change" : `${total} changes`}` : `${total === 1 ? "1 change" : `${total} changes`} to ${o.groups.length} things you watch on ${o.site.name}`;
  const sectionCount = (s: Section) => (s.total === s.records || s.label.startsWith("New") ? `${s.total}` : `${s.total} on ${s.records} records`);
  const sectionHead = (s: Section) => `${s.label} (${sectionCount(s)})`;
  // under a record's own heading the record's name goes without saying
  const named = (g: DigestGroup, i: AlertItem) => i.name !== g.label;
  const latest = groups.flatMap((g) => [...g.items, ...g.sections.flatMap((s) => s.lines)]).reduce((d, i) => (i.date > d ? i.date : d), "");
  const note = `${o.frequency === "daily" ? "Daily" : "Weekly"} alerts${latest ? ` · ${day(latest)}` : ""}`;
  const youAsked = `You asked for these ${o.frequency === "daily" ? "daily" : "weekly"}, when something you watch changes.`;

  // ----- the plain-text part: the same order and words, laid out to scan in a monospace reader -----
  // a run of lines from one source gives it once, after the last of them
  const textLines = (items: AlertItem[]) => items.flatMap((i, n) => [`  - ${i.text}`, ...(i.source && i.source !== items[n + 1]?.source ? [`    source: ${i.source}`] : [])]);
  const text = [
    subject,
    "=".repeat(Math.min(subject.length, 72)),
    "",
    ...groups.flatMap((g) => [
      `${g.label} (${plural(g.count, "change")})`,
      abs(o.site.url, g.href),
      "",
      ...byRecord(g.items).flatMap((r) =>
        r.items.some((i) => named(g, i)) ? [`  ${r.name}`, ...textLines(r.items).map((l) => `  ${l}`), ""] : [...textLines(r.items), ""],
      ),
      ...(g.more > 0 ? [`  and ${g.more} more: ${changes}`, ""] : []),
      ...g.sections.flatMap((s) => [
        `  ${sectionHead(s)}`,
        // a summary line goes without its source address: the HTML part links it, and /changes/ has them all
        ...s.lines.map((i) => `  - ${i.text ? `${i.name}: ${i.text}` : i.name}`),
        ...(s.more > 0 ? [`  - and ${s.more} more: ${abs(o.site.url, s.href)}`] : []),
        "",
      ]),
      `  Stop watching this: ${g.unsubscribeUrl}`,
      "",
      "-".repeat(40),
      "",
    ]),
    `Every change, as it's logged: ${changes}`,
    "",
    youAsked,
    `Stop every watch: ${o.unsubscribeAllUrl}`,
    `${o.site.name}, stewarded by ${o.site.steward}. ${o.site.url}`,
  ].join("\n");

  // ----- the HTML part -----
  const more = (href: string, words: string) => row(link(abs(o.site.url, href), `${esc(words)} →`, `font:12px/18px ${FONT.mono}`), false, "9px 14px");
  const stop = (href: string) =>
    `<tr><td class="k-in k-line" style="padding:8px 14px;border-top:1px solid ${C.line};font:12px/18px ${FONT.mono}">${link(href, "Stop watching this", "", "k-label")}</td></tr>`;
  const sectionBar = (s: Section) =>
    `<tr><td class="k-raised k-in k-line" bgcolor="${C.raised}" style="background:${C.raised};padding:5px 14px;border-top:1px solid ${C.line}"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="font:500 12px/18px ${FONT.mono}">${esc(s.label)} <span class="k-label" style="color:${C.label};font-weight:400">${esc(sectionCount(s))}</span></td>
<td align="right" style="font:12px/18px ${FONT.mono};white-space:nowrap;padding-left:12px">${link(abs(o.site.url, s.href), "all →", "text-decoration:none", "k-label")}</td></tr></table></td></tr>`;
  const panels = groups.map((g) => {
    const rows = g.broad
      ? g.sections.flatMap((s) => [
          sectionBar(s),
          // a summary line, on one line: the record, then its one change (and source) or its count
          ...s.lines.map((i, n) =>
            row(
              besideTile(
                o.site,
                picOf(o.pics, i.href),
                32,
                `<span style="font-weight:600">${i.href ? link(abs(o.site.url, i.href), esc(i.name), "text-decoration:none") : esc(i.name)}</span>${i.text ? `<span class="k-gap">&nbsp;&nbsp; </span><span class="k-stack">${change(i.text)}${i.source ? sourceLink(i.source) : ""}</span>` : ""}`,
                "middle",
              ),
              n === 0,
              "8px 14px",
            ),
          ),
          ...(s.more > 0 ? [more(s.href, `and ${s.more} more`)] : []),
        ])
      : [...byRecord(g.items).map((r, n) => recordRow(o.site, r, r.items.some((i) => named(g, i)), n === 0, picOf(o.pics, r.href))), ...(g.more > 0 ? [more("/changes/", `and ${g.more} more on /changes/`)] : [])];
    return panel(link(abs(o.site.url, g.href), esc(g.label), `color:${C.paper};text-decoration:none`, "k-bar"), esc(plural(g.count, "change")), [...rows, stop(g.unsubscribeUrl)]);
  });
  const names = [...new Set(groups.flatMap((g) => [...g.items.map((i) => i.name), ...g.sections.flatMap((s) => s.lines.map((i) => i.name))]))];
  const preheader = names.length > 3 ? `${names.slice(0, 3).join(", ")} and more` : names.join(", ");
  const html = page({
    site: o.site,
    title: subject,
    preheader,
    note,
    body: [h1(esc(subject)), ...panels, `<tr><td style="padding:4px 0 26px">${button(changes, "Every change on /changes/ →")}</td></tr>`].join("\n"),
    foot: `${esc(youAsked)} ${link(o.unsubscribeAllUrl, "Stop every watch", "", "k-label")}.<br>${esc(o.site.name)}, stewarded by ${esc(o.site.steward)}.`,
  });
  // Gmail clips a message past ~100 KB, footer and stop links with it: a digest that big goes without pictures
  if (o.pics && html.length > 95_000) return digestMail({ ...o, pics: undefined });
  return {
    to: o.to,
    subject,
    text,
    html,
    headers: { "List-Unsubscribe": `<${o.unsubscribeAllUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
  };
};

// ---------- small shared bits ----------

/** a random token for a link: 128 bits, hex */
export const token = (prefix: "w" | "s") => {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return `${prefix}_${[...b].map((x) => x.toString(16).padStart(2, "0")).join("")}`;
};

/** a plausible address: one @, a dot in the domain, no spaces, at most 254 characters */
export const validEmail = (s: string) => s.length <= 254 && /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/.test(s);

/** due today: daily always, weekly when a week (less a few hours' slack) has passed */
export const due = (frequency: Frequency, lastSent: string | null, now: Date) =>
  frequency === "daily" || !lastSent || now.getTime() - Date.parse(lastSent) >= 6.75 * 864e5;
