// The one place that picks a price to show and writes money. Prices never carry thousands
// separators ("$3500").
type Priced = { amount: number; currency: string; quantity?: number };

/** a volume price (per unit from 10 or 100 up) isn't what one unit costs: the headline and the
 * filters use single-unit prices, and volume prices only when a record has nothing else */
const single = <P extends Priced>(prices: P[]): P[] => {
  const one = prices.filter((p) => (p.quantity ?? 1) <= 1);
  return one.length ? one : prices;
};

/** the lowest price in dollars when there is one, else the lowest in the first currency listed */
export const lowestPrice = <P extends Priced>(all: P[] = []): P | null => {
  const prices = single(all);
  const usd = prices.filter((p) => p.currency === "USD");
  const pool = usd.length ? usd : prices.filter((p) => p.currency === prices[0]?.currency);
  return pool.length ? [...pool].sort((x, y) => x.amount - y.amount)[0] : null;
};

/** the lowest dollar price as a number, for filters, ranges and plots; undefined when none is in dollars */
export const lowestUsd = (prices: Priced[] = []): number | undefined => single(prices).filter((p) => p.currency === "USD").sort((x, y) => x.amount - y.amount)[0]?.amount;

/** an amount as money, to the whole unit: "$3500", "€444" */
export const money = (amount: number, currency: string) =>
  Math.round(amount).toLocaleString("en-US", { style: "currency", currency, currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 });
