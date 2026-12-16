// The MCP server's logic, apart from the protocol (worker/mcp.ts wires it up): reads the static
// JSON the build writes (src/lib/ai.ts: /records.json and one <page>.json per record) and answers
// with canonical kinepedia.com addresses, so an assistant can link back. Pure: give it a loader.

export type Kind = "robot" | "actuator" | "hand" | "driver" | "teleop" | "part" | "vendor";
export const KINDS: Kind[] = ["robot", "actuator", "hand", "driver", "teleop", "part", "vendor"];
export type Ref = { kind: Kind; id: string; name: string; url: string; json: string; via?: string; count?: number };
export type IndexEntry = { kind: Kind; sub?: string; id: string; name: string; vendor?: string; aliases?: string[]; summary: string; url: string; json: string };
export type Index = { name: string; url: string; license: { data: string; url: string; credit: string }; cite: string; count: number; records: IndexEntry[] };
type Claim = { value: number | string; kind?: string; source?: string; source_url?: string; stated_unit?: string; quote?: string; conditions?: { note?: string } };
type Price = { amount: number; currency: string; source?: string; source_url?: string; seller?: string; availability?: string };
export type RecordDoc = IndexEntry & { license: Index["license"]; cite: string; record: Record<string, unknown> & { specs?: Record<string, Claim[]>; prices?: Price[] }; related: Record<string, Ref[]>; supply_chain?: unknown };

/** fetches a site path ("/records.json") and parses it */
export type Load = <T>(path: string) => Promise<T>;

export class NotFound extends Error {}

const norm = (s: string) => s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/\+/g, " plus ");
const words = (s: string) => norm(s).split(/[^a-z0-9.]+/).filter(Boolean);
const flat = (s: string) => norm(s).replace(/[^a-z0-9]/g, "");

// ---------- search ----------

/** the index entries that match a query, best first: every word must appear in the name, id,
 * maker, aliases, kind or summary; name and alias hits weigh most */
export const search = (index: Index, query: string, kind?: Kind, limit = 10): IndexEntry[] => {
  const q = words(query);
  const qf = flat(query);
  if (!q.length) return [];
  const scored = index.records
    .filter((r) => !kind || r.kind === kind)
    .map((r) => {
      const names = [r.name, r.id, ...(r.aliases ?? [])];
      const head = words([...names, r.vendor ?? ""].join(" "));
      const all = new Set([...head, ...words(`${r.kind} ${r.sub ?? ""} ${r.summary}`)]);
      const flats = names.map(flat);
      if (!q.every((w) => all.has(w) || head.some((h) => h.startsWith(w)) || flats.some((f) => f.includes(w)))) return null;
      let score = 0;
      if (flats.includes(qf)) score += 100;
      else if (flats.some((f) => f.includes(qf))) score += 40;
      for (const w of q) score += head.includes(w) ? 10 : head.some((h) => h.startsWith(w)) ? 6 : flats.some((f) => f.includes(w)) ? 4 : 1;
      // whole records before vendors and parts, when the words fit both equally
      score += r.kind === "vendor" || r.kind === "part" ? 0 : 1;
      return { r, score };
    })
    .filter((x): x is { r: IndexEntry; score: number } => !!x)
    .sort((a, b) => b.score - a.score || a.r.name.localeCompare(b.r.name));
  return scored.slice(0, limit).map((x) => x.r);
};

// ---------- finding one record ----------

/** a record from its id ("unitree/g1"), its page or JSON URL, its name or an alias; failing
 * those, the best search hit. Throws NotFound with the nearest names. */
export const resolve = (index: Index, ref: string, kind?: Kind): IndexEntry => {
  const pool = index.records.filter((r) => !kind || r.kind === kind);
  const s = ref.trim();
  const path = s.replace(/^https?:\/\/(www\.)?kinepedia\.com/i, "").replace(/\.json$/, "").replace(/\/?$/, "/");
  const byUrl = pool.find((r) => r.url.endsWith(path) && path.length > 1 && /^\//.test(path));
  if (byUrl) return byUrl;
  const lower = s.toLowerCase();
  // ids can repeat across kinds (a vendor slug, a robot id): records before vendors
  const byId = pool.filter((r) => r.id.toLowerCase() === lower).sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind))[0];
  if (byId) return byId;
  const f = flat(s);
  const byName = pool.find((r) => flat(r.name) === f || (r.aliases ?? []).some((a) => flat(a) === f) || flat(`${r.vendor ?? ""} ${r.name}`) === f);
  if (byName) return byName;
  const hits = search(index, s, kind, 5);
  if (hits.length === 1 || (hits.length && flat(hits[0].name).includes(f))) return hits[0];
  throw new NotFound(
    hits.length ? `No record is exactly "${s}". Closest: ${hits.map((h) => `${h.name} (${h.kind} ${h.id})`).join("; ")}. Pass one of those ids.` : `No record matches "${s}". Try the search tool.`,
  );
};

export const load = async (loadJson: Load, index: Index, ref: string, kind?: Kind): Promise<RecordDoc> => {
  const e = resolve(index, ref, kind);
  return loadJson<RecordDoc>(new URL(e.json).pathname);
};

// ---------- answers ----------

const brief = ({ kind, sub, id, name, vendor, summary, url, json }: IndexEntry) => ({ kind, sub, id, name, vendor, summary, url, json });

export const searchAnswer = (index: Index, query: string, kind?: Kind, limit?: number) => {
  const hits = search(index, query, kind, limit);
  return {
    query,
    results: hits.map(brief),
    note: hits.length ? "Link each record by its url; get_record has every value with its source." : `Nothing matches "${query}". Try fewer or other words, a maker's name, or no kind filter.`,
  };
};

export const recordAnswer = (doc: RecordDoc, supplyChain = false) => {
  const { supply_chain, ...rest } = doc;
  return supply_chain && !supplyChain ? { ...rest, supply_chain: "available: call get_record with supply_chain: true" } : doc;
};

/** a robot's actuators, hands, chips, sensors, AI models, software, drivers and teleop gear */
export const partsAnswer = (doc: RecordDoc) => {
  if (doc.kind !== "robot" && doc.kind !== "hand") throw new NotFound(`${doc.name} is a ${doc.kind}, not a robot or hand. Use where_used to see what it is used in.`);
  const { vendor, ...parts } = doc.related;
  // the record's own lines, with the label and quote each source gives, for entries without a page
  const rec = doc.record as Record<string, { label?: string; actuator?: string; part?: string; hand?: string; count?: number; where?: string; quote?: string; source_url?: string }[] | undefined>;
  const lines = Object.fromEntries(
    ["actuators", "hands", "chips", "sensors", "models", "software"]
      .filter((k) => Array.isArray(rec[k]))
      .map((k) => [k, rec[k]!.map((x) => ({ label: x.label, id: x.actuator ?? x.part ?? x.hand, count: x.count, where: x.where, quote: x.quote, source_url: x.source_url }))]),
  );
  return { robot: doc.name, url: doc.url, json: doc.json, linked: parts, as_sourced: lines, cite: doc.cite };
};

/** what a record is used in, or (for a vendor) what it makes */
export const whereUsedAnswer = (doc: RecordDoc) => {
  const KEYS = ["used_in_robots", "used_in_hands", "fits_robots", "drives_robots", "drives_hands", "drives_actuators", "kind_of", "includes", "actuators", "robots", "hands", "drivers", "teleop"];
  const keys = doc.kind === "vendor" ? KEYS.slice(-5) : doc.kind === "robot" ? ["drivers", "teleop"] : KEYS.slice(0, 8);
  const found = Object.fromEntries(keys.filter((k) => doc.related[k]?.length).map((k) => [k, doc.related[k]]));
  return {
    record: doc.name,
    kind: doc.kind,
    url: doc.url,
    ...(Object.keys(found).length ? { used: found } : { used: {}, note: `Kinepedia has no record of where the ${doc.name} is used.` }),
    cite: doc.cite,
  };
};

/** a spec's first-listed claim, the one the page headlines */
const headline = (claims: Claim[] | undefined) => {
  const c = claims?.[0];
  return c ? { value: c.value, unit: c.stated_unit, kind: c.kind, note: c.conditions?.note, source_url: c.source_url } : null;
};
/** the lowest price in each currency */
const lowest = (prices: Price[] = []) =>
  Object.values(
    prices.reduce<Record<string, Price>>((m, p) => ((m[p.currency] = !m[p.currency] || p.amount < m[p.currency].amount ? p : m[p.currency]), m), {}),
  ).map((p) => ({ amount: p.amount, currency: p.currency, seller: p.seller, availability: p.availability, source_url: p.source_url }));

/** two records side by side: every spec either has (unit-keyed: mass_kg, peak_torque_nm), its prices, and what each links to */
export const compareAnswer = (a: RecordDoc, b: RecordDoc) => {
  const keys = [...new Set([...Object.keys(a.record.specs ?? {}), ...Object.keys(b.record.specs ?? {})])];
  const specs = Object.fromEntries(keys.map((k) => [k, { [a.id]: headline(a.record.specs?.[k]), [b.id]: headline(b.record.specs?.[k]) }]));
  const counts = (d: RecordDoc) => Object.fromEntries(Object.entries(d.related).filter(([k]) => k !== "vendor").map(([k, v]) => [k, v.length]));
  return {
    records: [a, b].map((d) => ({ id: d.id, kind: d.kind, sub: d.sub, name: d.name, vendor: d.vendor, url: d.url, summary: d.summary })),
    ...(a.kind !== b.kind ? { note: `A ${a.kind} and a ${b.kind}: only the specs they share compare.` } : {}),
    specs,
    lowest_price: { [a.id]: lowest(a.record.prices), [b.id]: lowest(b.record.prices) },
    linked_records: { [a.id]: counts(a), [b.id]: counts(b) },
    how_to_read: "Spec keys carry their unit (mass_kg, peak_torque_nm). Each value is the record's first claim, as stated by its source (source_url); `kind: derived` was calculated. get_record has every claim with its quote.",
    cite: a.cite,
  };
};
