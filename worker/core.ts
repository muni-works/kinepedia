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
  kind: "robot" | "actuator" | "hand" | "vendor";
  table: TableName;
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
  tables: Record<TableName, FeedTable>;
};

export const TABLES: TableName[] = ["robots", "actuators", "hands", "vendors"];
export const FREQUENCIES = ["daily", "weekly"] as const;
export type Frequency = (typeof FREQUENCIES)[number];

// ---------- watches ----------

/** a table filter, as the table's address writes it (components/tables/UrlFilters.astro) */
export type Filter = { q: string; sets: Record<string, string[]>; ranges: Record<string, { min?: number; max?: number }> };

export type Target =
  | { kind: "robot" | "actuator" | "hand" | "vendor" | "part"; id: string }
  | { kind: "filter"; table: TableName; filter: Filter }
  /** everything in the change log */
  | { kind: "all" }
  /** some categories of change (CATEGORIES), sorted, never all of them (that is "all") */
  | { kind: "cat"; cats: Category[] };

/**
 * The broad watches' categories. Together they cover every event exactly once (catOf), so all of
 * them is the same watch as "all". Only what the change log can tell apart: a new record of a
 * kind is a "record-added" event; prices and availability are field groups. Teleop gear isn't
 * in the log, so it has no category.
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
  const m = raw.trim().match(/^(robot|actuator|hand|vendor|part|filter):(.+)$/);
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

const STYLE = {
  body: "margin:0;padding:24px;background:#f3eee4;color:#1a140e;font:16px/24px 'IBM Plex Sans',Helvetica,Arial,sans-serif",
  box: "max-width:560px;margin:0 auto;background:#fbf8f2;border:1px solid #d9cfbf;padding:24px",
  h: "margin:0 0 4px;font:400 26px/32px 'IBM Plex Serif',Georgia,serif",
  lbl: "font:12px/18px 'IBM Plex Mono',Menlo,monospace;color:#655644",
  a: "color:#1a140e",
  btn: "display:inline-block;padding:10px 16px;border:1px solid #1a140e;background:#1a140e;color:#fbf8f2;text-decoration:none",
  rule: "border:0;border-top:1px solid #d9cfbf;margin:20px 0",
};

const shell = (title: string, inner: string, foot: string) =>
  `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(title)}</title></head><body style="${STYLE.body}"><div style="${STYLE.box}">${inner}<hr style="${STYLE.rule}"><div style="${STYLE.lbl}">${foot}</div></div></body></html>`;

export type Site = { url: string; name: string; steward: string };

/** the one email a signup sends: nothing else goes to the address until its link is pressed */
export const confirmMail = (o: { site: Site; to: string; label: string; href: string; frequency: Frequency; confirmUrl: string; broad?: boolean }): Mail => {
  const page = abs(o.site.url, o.href);
  const how = o.frequency === "daily" ? "at most once a day" : "at most once a week";
  // a broad watch is about kinds of change, not one thing that changes
  const when = o.broad ? "about:" : "when this changes:";
  const text = [
    `Confirm your ${o.site.name} watch`,
    "",
    `Someone, hopefully you, asked ${o.site.name} to email ${o.to} ${when}`,
    `${o.label}`,
    page,
    "",
    `Confirm: ${o.confirmUrl}`,
    "",
    `You'll get an email ${how}, only when ${o.broad ? "records change" : "something you watch changes"}. Nothing else.`,
    `If this wasn't you, ignore this email: without confirming, nothing more is sent and the address is deleted in 7 days.`,
    "",
    `${o.site.name}, stewarded by ${o.site.steward}. ${o.site.url}`,
  ].join("\n");
  const html = shell(
    `Confirm your ${o.site.name} watch`,
    `<h1 style="${STYLE.h}">Confirm your watch</h1>
<p>Someone, hopefully you, asked ${esc(o.site.name)} to email ${esc(o.to)} ${when}</p>
<p><a style="${STYLE.a}" href="${esc(page)}">${esc(o.label)}</a></p>
<p><a style="${STYLE.btn}" href="${esc(o.confirmUrl)}">Confirm</a></p>
<p>You'll get an email ${how}, only when ${o.broad ? "records change" : "something you watch changes"}. Nothing else.</p>`,
    `If this wasn't you, ignore this email: without confirming, nothing more is sent and the address is deleted in 7 days.<br>${esc(o.site.name)}, stewarded by ${esc(o.site.steward)}.`,
  );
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
export const digestMail = (o: { site: Site; to: string; frequency: Frequency; groups: DigestGroup[]; unsubscribeAllUrl: string }): Mail => {
  // what the specific watches already say isn't repeated under a broad one
  const said = new Set(o.groups.filter((g) => !g.broad).flatMap((g) => g.items.map(lineKey)));
  const deduped = o.groups.map((g) => (g.broad ? { ...g, items: g.items.filter((i) => !said.has(lineKey(i))) } : g)).filter((g) => g.items.length);
  // the broad watch, summarized, after the specific ones
  o = { ...o, groups: [...deduped.filter((g) => !g.broad), ...deduped.filter((g) => g.broad)] };
  const folded = o.groups.map((g) => ({ ...g, items: g.broad ? g.items : fold(g.items) }));
  // the subject counts changes, not lines: a folded supply-chain line is many
  const total = o.groups.reduce((n, g) => n + g.items.length, 0);
  let room = MAX_ITEMS;
  const groups = folded.map((g) => {
    // a broad watch's lines are summarized, so at most SECTION_LINES a category, outside the cap
    if (g.broad) return { ...g, sections: summarize(g.items), items: [] as AlertItem[], more: 0 };
    const items = g.items.slice(0, Math.max(0, room));
    room -= items.length;
    return { ...g, sections: [] as Section[], items, more: g.items.length - items.length };
  });
  const changes = abs(o.site.url, "/changes/");
  const subject =
    o.groups.length === 1 ? `${o.groups[0].label}: ${total === 1 ? "1 change" : `${total} changes`}` : `${total === 1 ? "1 change" : `${total} changes`} to ${o.groups.length} things you watch on ${o.site.name}`;
  const sectionHead = (s: Section) => `${s.label} (${s.total === s.records || s.label.startsWith("New") ? s.total : `${s.total} on ${s.records} records`})`;
  const a = (href: string | undefined, text: string) => (href ? `<a style="${STYLE.a}" href="${esc(abs(o.site.url, href))}">${esc(text)}</a>` : esc(text));
  // under a record's own heading the record's name goes without saying
  const named = (g: DigestGroup, i: AlertItem) => i.name !== g.label;
  const line = (g: DigestGroup, i: AlertItem) => `${named(g, i) ? `${i.name}: ` : ""}${i.text}${i.source ? ` (source: ${i.source})` : ""}`;
  const text = [
    subject,
    "",
    ...groups.flatMap((g) => [
      g.label,
      abs(o.site.url, g.href),
      ...g.items.map((i) => `  - ${line(g, i)}`),
      ...(g.more > 0 ? [`  - and ${g.more} more: ${changes}`] : []),
      ...g.sections.flatMap((s) => [
        `  ${sectionHead(s)}`,
        // a summary line goes without its source address: the HTML part links it, and /changes/ has them all
        ...s.lines.map((i) => `  - ${i.text ? `${i.name}: ${i.text}` : i.name}`),
        ...(s.more > 0 ? [`  - and ${s.more} more: ${abs(o.site.url, s.href)}`] : []),
      ]),
      `  Stop watching this: ${g.unsubscribeUrl}`,
      "",
    ]),
    `You asked for these ${o.frequency === "daily" ? "daily" : "weekly"}, when something you watch changes.`,
    `Stop every watch: ${o.unsubscribeAllUrl}`,
    `${o.site.name}, stewarded by ${o.site.steward}. ${o.site.url}`,
  ].join("\n");
  const html = shell(
    subject,
    groups
      .map(
        (g) => `<h2 style="${STYLE.h};font-size:22px;line-height:28px;margin-top:8px"><a style="${STYLE.a};text-decoration:none" href="${esc(abs(o.site.url, g.href))}">${esc(g.label)}</a></h2>
${g.items.length ? `<ul style="padding-left:18px;margin:8px 0">${g.items
          .map(
            (i) =>
              `<li style="margin:4px 0">${!named(g, i) ? "" : `${i.href ? `<a style="${STYLE.a}" href="${esc(abs(o.site.url, i.href))}">${esc(i.name)}</a>` : esc(i.name)}: `}${esc(i.text)}${i.source ? ` <a style="color:#655644" href="${esc(i.source)}">source</a>` : ""}</li>`,
          )
          .join("")}${g.more > 0 ? `<li><a style="${STYLE.a}" href="${esc(changes)}">and ${g.more} more</a></li>` : ""}</ul>` : ""}${g.sections
          .map(
            (s) => `<h3 style="${STYLE.lbl};margin:14px 0 0;font-size:13px">${a(s.href, sectionHead(s))}</h3>
<ul style="padding-left:18px;margin:4px 0">${s.lines
              .map((i) => `<li style="margin:4px 0">${a(i.href, i.name)}${i.text ? `: ${esc(i.text)}` : ""}${i.text && i.source ? ` <a style="color:#655644" href="${esc(i.source)}">source</a>` : ""}</li>`)
              .join("")}${s.more > 0 ? `<li>${a(s.href, `and ${s.more} more`)}</li>` : ""}</ul>`,
          )
          .join("")}
<div style="${STYLE.lbl}"><a style="color:#655644" href="${esc(g.unsubscribeUrl)}">Stop watching this</a></div>`,
      )
      .join(`<hr style="${STYLE.rule}">`),
    `You asked for these ${o.frequency}, when something you watch changes. <a style="color:#655644" href="${esc(o.unsubscribeAllUrl)}">Stop every watch</a>.<br>${esc(o.site.name)}, stewarded by ${esc(o.site.steward)}.`,
  );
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
