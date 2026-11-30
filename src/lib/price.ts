// The one place that picks a price to show and writes money. Prices never carry thousands
// separators ("$3500").
type Priced = { amount: number; currency: string };

/** the lowest price in dollars when there is one, else the lowest in the first currency listed */
export const lowestPrice = <P extends Priced>(prices: P[] = []): P | null => {
  const usd = prices.filter((p) => p.currency === "USD");
  const pool = usd.length ? usd : prices.filter((p) => p.currency === prices[0]?.currency);
  return pool.length ? [...pool].sort((x, y) => x.amount - y.amount)[0] : null;
};

/** the lowest dollar price as a number, for filters, ranges and plots; undefined when none is in dollars */
export const lowestUsd = (prices: Priced[] = []): number | undefined => prices.filter((p) => p.currency === "USD").sort((x, y) => x.amount - y.amount)[0]?.amount;

/** an amount as money, to the whole unit: "$3500", "€444" */
export const money = (amount: number, currency: string) =>
  Math.round(amount).toLocaleString("en-US", { useGrouping: false, style: "currency", currency, currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 });
