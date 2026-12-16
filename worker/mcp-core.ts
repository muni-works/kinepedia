// The MCP server's logic, apart from the protocol (worker/mcp.ts wires it up): reads the static
// JSON the build writes (src/lib/ai.ts: /records.json and one <page>.json per record) and answers
// with canonical kinepedia.com addresses, so an assistant can link back. Pure: give it a loader.

export type Kind = "robot" | "actuator" | "hand" | "driver" | "teleop" | "part" | "vendor";
export const KINDS: Kind[] = ["robot", "actuator", "hand", "driver", "teleop", "part", "vendor"];
export type Ref = { kind: Kind; id: string; name: string; url: string; json: string; via?: string; count?: number };
export type IndexEntry = { kind: Kind; sub?: string; id: string; name: string; vendor?: string; aliases?: string[]; summary: string; url: string; json: string; terms?: string };
export type Index = { name: string; url: string; license: { data: string; url: string; credit: string }; cite: string; count: number; records: IndexEntry[] };
type Headline = { value: number; kind: string; voltage_v?: number; disputed?: true; claims: number; source_url?: string; note?: string };
type Price = { amount: number; currency: string; source?: string; source_url?: string; seller?: string; availability?: string };
export type RecordDoc = IndexEntry & { license: Index["license"]; cite: string; record: Record<string, unknown> & { prices?: Price[] }; headline?: Record<string, Headline>; related: Record<string, Ref[]>; supply_chain?: unknown };

/** fetches a site path ("/records.json") and parses it */
export type Load = <T>(path: string) => Promise<T>;

export class NotFound extends Error {}

const norm = (s: string) => s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/\+/g, " plus ");
// a dot stays inside a word ("14.3", "2.0") but not at its end ("joints.")
const words = (s: string) => norm(s).split(/[^a-z0-9.]+/).map((w) => w.replace(/^\.+|\.+$/g, "")).filter(Boolean);
const flat = (s: string) => norm(s).replace(/[^a-z0-9]/g, "");

// ---------- search ----------

// words a question carries that say nothing about which record ("what", "with", "the")
const STOP = new Set("a an and any are at best by can do does for from has have how i in is it its me of on or show tell than that the to use uses what which who with".split(" "));
// "hands" finds "hand", "actuators" finds "actuator"; short words and "ss" stay as they are
const stem = (w: string) => (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w);

/** the index entries that match a query, best first. A record needs at least one of the query's words
 * (in its name, id, maker, aliases, kind, summary or search terms); more of them rank higher, and a
 * hit in the name, alias or maker weighs most. So a long question still finds the closest records. */
export const search = (index: Index, query: string, kind?: Kind, limit = 10, strict = false): IndexEntry[] => {
  const all0 = words(query);
  const q = [...new Set((all0.filter((w) => !STOP.has(w)).length ? all0.filter((w) => !STOP.has(w)) : all0).map(stem))];
  const qf = flat(query);
  if (!q.length) return [];
  // strict (naming one record): every word; three words or more: at least two, or the list is noise
  const need = strict ? q.length : q.length >= 3 ? 2 : 1;
  const scored = index.records
    .filter((r) => !kind || r.kind === kind)
    .map((r) => {
      const names = [r.name, r.id, ...(r.aliases ?? [])];
      const head = words([...names, r.vendor ?? ""].join(" ")).map(stem);
      const body = new Set(words(`${r.kind} ${(r.sub ?? "").replace(/_/g, " ")} ${r.summary}`).map(stem));
      const terms = new Set(words(r.terms ?? "").map(stem));
      const flats = names.map(flat);
      let score = 0;
      let hit = 0;
      for (const w of q) {
        const s = head.includes(w) ? 10 : head.some((h) => h.startsWith(w)) ? 6 : flats.some((f) => f.includes(w)) ? 4 : body.has(w) ? 3 : terms.has(w) ? 2 : 0;
        if (s) hit++;
        score += s;
      }
      if (hit < Math.min(need, q.length)) return null;
      if (flats.includes(qf)) score += 100;
      else if (qf.length > 2 && flats.some((f) => f.includes(qf))) score += 40;
      // whole records before vendors and parts, when the words fit both equally
      score += r.kind === "vendor" || r.kind === "part" ? 0 : 1;
      return { r, score, hit };
    })
    .filter((x): x is { r: IndexEntry; score: number; hit: number } => !!x)
    // covering more of the question comes first, then where the words hit (name before summary)
    .sort((a, b) => b.hit - a.hit || b.score - a.score || a.r.name.localeCompare(b.r.name));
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
  // a name two records share ("G1": Unitree's and Galbot's) is a question, not an answer
  const same = pool.filter((r) => flat(r.name).endsWith(f) || r.id.toLowerCase().endsWith(`/${lower}`));
  const hits = search(index, s, kind, 5, true);
  if (same.length === 1) return same[0];
  if (!same.length && hits.length === 1) return hits[0];
  const options = same.length ? same.slice(0, 8) : hits;
  throw new NotFound(
    options.length
      ? `"${s}" could be more than one record: ${options.map((h) => `${h.name} (${h.kind}, id ${h.id})`).join("; ")}. Pass one of those ids.`
      : `No record matches "${s}". Try the search tool.`,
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

/** a spec's headline value, as the site's tables show it (chosen at build time) */
const headline = (h: Headline | undefined) => (h ? { value: h.value, kind: h.kind, voltage_v: h.voltage_v, disputed: h.disputed, note: h.note, source_url: h.source_url } : null);
/** the lowest price in each currency */
const lowest = (prices: Price[] = []) =>
  Object.values(
    prices.reduce<Record<string, Price>>((m, p) => ((m[p.currency] = !m[p.currency] || p.amount < m[p.currency].amount ? p : m[p.currency]), m), {}),
  ).map((p) => ({ amount: p.amount, currency: p.currency, seller: p.seller, availability: p.availability, source_url: p.source_url }));

/** two records side by side: every spec either has (unit-keyed: mass_kg, peak_torque_nm), its prices, and what each links to */
export const compareAnswer = (a: RecordDoc, b: RecordDoc) => {
  const keys = [...new Set([...Object.keys(a.headline ?? {}), ...Object.keys(b.headline ?? {})])];
  const specs = Object.fromEntries(keys.map((k) => [k, { [a.id]: headline(a.headline?.[k]), [b.id]: headline(b.headline?.[k]) }]));
  const counts = (d: RecordDoc) => Object.fromEntries(Object.entries(d.related).filter(([k]) => k !== "vendor").map(([k, v]) => [k, v.length]));
  return {
    records: [a, b].map((d) => ({ id: d.id, kind: d.kind, sub: d.sub, name: d.name, vendor: d.vendor, url: d.url, summary: d.summary })),
    ...(a.kind !== b.kind ? { note: `A ${a.kind} and a ${b.kind}: only the specs they share compare.` } : {}),
    specs,
    lowest_price: { [a.id]: lowest(a.record.prices), [b.id]: lowest(b.record.prices) },
    linked_records: { [a.id]: counts(a), [b.id]: counts(b) },
    how_to_read: "Spec keys carry their unit (mass_g, peak_torque_nm). Each value is the one the site's tables show: the vendor's claim before a reseller's, at the nominal voltage when claims differ by voltage; `disputed` means other sources disagree, `kind: derived` was calculated. get_record has every claim with its quote.",
    cite: a.cite,
  };
};
