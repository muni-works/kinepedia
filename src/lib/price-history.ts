// Price history for a record, read from the change log (lib/changes) and its snapshot: the lowest
// price in each currency, as steps (a price holds until the log says it changed), with the store
// page that set it. Nothing is converted between currencies.
// A listing that was on the record when the record was first logged has no event of its own: it
// starts on the record-added day, at the old value of its first change, or at its value in the
// snapshot when it never changed. The log was backfilled from the data's git history, so a date
// is when the price entered the database, not when the store first listed it.
// A series ends at the latest `retrieved` date of its listings, the last day a price was read.
import { events, type Kind } from "./changes";
import { pageUrls } from "./pages";
import snapshotRaw from "../../data/history/snapshot.json?raw";
import { lowestPrice } from "./price";

const snapshot = JSON.parse(pageUrls(snapshotRaw)) as Record<string, Record<string, { v: unknown; u: unknown }>>;

/** swap: the lowest moved because a different listing became the lowest (one added, one removed,
 * or another listing's price crossed it), not because the same page changed its price */
export type Step = { date: string; amount: number; url: string; swap: boolean };
export type Series = {
  currency: string;
  /** one step per change of the lowest price; the first is when it was first on record */
  steps: Step[];
  /** the last day a price in this currency was read */
  end: string;
};
export type History = {
  /** the headline's currency first (lib/price lowestPrice), then the others; only those where one
   * listing changed its own price at least once, so a chart never shows a listing swap alone as a move */
  series: Series[];
  /** the headline currency's series, moved or not */
  head: Series | null;
};

/** "959.38 EUR" or a list of them (several prices on one page) → the lowest, and its currency */
const parse = (v: unknown): { amount: number; currency: string } | null => {
  const list = (Array.isArray(v) ? v : [v]).map((x) => String(x).match(/^([\d.]+) ([A-Z]{3})$/)).filter((m): m is RegExpMatchArray => !!m);
  if (!list.length || new Set(list.map((m) => m[2])).size > 1) return null;
  return { amount: Math.min(...list.map((m) => Number(m[1]))), currency: list[0][2] };
};

/** a listing's page as the log keys it: without the ?country= pin */
const key = (u: string) => u.replace(/([?&])country=[^&#]*&?/, "$1").replace(/[?&]$/, "");

type Rec = { prices?: { amount: number; currency: string; source: string }[]; sources: Record<string, { url: string; retrieved: string | Date }> };

export const priceHistory = (kind: Kind, id: string, rec: Rec): History => {
  const mine = events.filter((e) => e.kind === kind && e.id === id);
  const born = mine.find((e) => e.type === "record-added")?.date;
  const head = lowestPrice(rec.prices)?.currency;
  if (!head) return { series: [], head: null };

  // every listing page's value on each day it changed: [date, value | null] in log order
  const pages = new Map<string, [string, { amount: number; currency: string } | null][]>();
  const at = (path: string) => pages.get(path) ?? (pages.set(path, []), pages.get(path)!);
  for (const e of mine) {
    if (!e.path?.startsWith("prices[")) continue;
    const list = at(e.path);
    if (!list.length && e.type !== "added" && born) list.push([born, parse(e.old)]);
    list.push([e.date, e.type === "removed" ? null : parse(e.new)]);
  }
  // listings on record since the record was logged and never changed
  for (const [path, f] of Object.entries(snapshot[`${kind}:${id}`] ?? {}))
    if (path.startsWith("prices[") && !pages.has(path) && born) pages.set(path, [[born, parse(f.v)]]);

  // the latest read of each listing page
  const read = new Map<string, string>();
  for (const s of Object.values(rec.sources)) {
    const d = s.retrieved instanceof Date ? s.retrieved.toISOString().slice(0, 10) : String(s.retrieved);
    const k = key(s.url);
    if (!read.has(k) || read.get(k)! < d) read.set(k, d);
  }

  const days = [...new Set([...pages.values()].flatMap((l) => l.map(([d]) => d)))].sort();
  const currencies = new Set([...pages.values()].flatMap((l) => l.map(([, v]) => v?.currency).filter((c): c is string => !!c)));
  const series: Series[] = [];
  for (const currency of currencies) {
    const steps: Step[] = [];
    const now = new Map<string, number>();
    for (const day of days) {
      for (const [path, list] of pages)
        for (const [d, v] of list) {
          if (d !== day) continue;
          if (v && v.currency === currency) now.set(path, v.amount);
          else now.delete(path);
        }
      if (!now.size) continue;
      const amount = Math.min(...now.values());
      if (steps.at(-1)?.amount === amount) continue;
      // on a tie, the page that already held the lowest keeps it
      const held = steps.at(-1) && `prices[${steps.at(-1)!.url}]`;
      const path = held && now.get(held) === amount ? held : [...now].find(([, a]) => a === amount)![0];
      const url = path.slice("prices[".length, -1);
      steps.push({ date: day, amount, url, swap: !!steps.length && steps.at(-1)!.url !== url });
    }
    if (!steps.length) continue;
    const ends = [...now.keys()].map((p) => read.get(key(p.slice("prices[".length, -1)))).filter((d): d is string => !!d);
    const last = steps.at(-1)!.date;
    const end = [last, ...ends].sort().at(-1)!;
    series.push({ currency, steps, end });
  }
  const headSeries = series.find((s) => s.currency === head) ?? null;
  return {
    head: headSeries,
    series: [headSeries, ...series.filter((s) => s.currency !== head)].filter((s): s is Series => !!s && s.steps.some((p, i) => i > 0 && !p.swap)),
  };
};
