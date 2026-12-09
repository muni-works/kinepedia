// Price history for a record, read from the change log (lib/changes): one series per store page,
// in that page's own currency, as steps (a price holds until the log says it changed).
// The weekly price re-check (scripts/fetch/prices.mjs) is what makes the log move; a series ends
// at its source's `retrieved` date, the last day the price was read, not at today.
import { events, type Kind } from "./changes";

export type Step = { date: string; amount: number };
export type Series = {
  url: string;
  currency: string;
  steps: Step[];
  end: string;
  several: boolean;
};

/** "959.38 EUR" or a list of them (several prices on one page) → the lowest, and its currency */
const parse = (v: unknown): { amount: number; currency: string; several: boolean } | null => {
  const list = (Array.isArray(v) ? v : [v]).map((x) => String(x).match(/^([\d.]+) ([A-Z]{3})$/)).filter((m): m is RegExpMatchArray => !!m);
  if (!list.length || new Set(list.map((m) => m[2])).size > 1) return null;
  return {
    amount: Math.min(...list.map((m) => Number(m[1]))),
    currency: list[0][2],
    several: list.length > 1,
  };
};

/** every store page of the record whose price really changed at least once */
export const priceHistory = (kind: Kind, id: string, sources: Record<string, { url: string; retrieved: string }>): Series[] => {
  const mine = events.filter((e) => e.kind === kind && e.id === id);
  const born = mine.find((e) => e.type === "record-added")?.date;
  const retrieved = new Map(Object.values(sources).map((s) => [s.url, String(s.retrieved)]));
  const paths = [...new Set(mine.filter((e) => e.path?.startsWith("prices[")).map((e) => e.path!))];
  const out: Series[] = [];
  for (const path of paths) {
    const url = path.slice("prices[".length, -1);
    const evs = mine.filter((e) => e.path === path);
    const steps: Step[] = [];
    let currency = "";
    let several = false;
    let gone = false;
    for (const e of evs) {
      if (e.type === "removed") {
        gone = true;
        break;
      }
      if (!steps.length && e.type === "changed" && born) {
        const old = parse(e.old);
        if (old) (steps.push({ date: born, amount: old.amount }), (currency = old.currency), (several ||= old.several));
      }
      const now = parse(e.new);
      if (!now || (currency && now.currency !== currency)) continue;
      currency = now.currency;
      several ||= now.several;
      if (steps.at(-1)?.amount !== now.amount) steps.push({ date: e.date, amount: now.amount });
    }
    if (gone || steps.length < 2) continue;
    const last = steps.at(-1)!.date;
    const read = retrieved.get(url);
    out.push({
      url,
      currency,
      steps,
      end: read && read > last ? read : last,
      several,
    });
  }
  return out;
};
