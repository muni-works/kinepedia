// Which of a store's variants is a recorded listing. Shared by the price re-check (prices.mjs) and
// the stale-price check (scripts/check-prices.mjs); no side effects, so either can import it.
import { variantParam } from "./shopify.mjs";

// a quote copied from product JSON escapes slashes ("Left side \/ Without Wrist"); the variant title has none
const quoteTitles = (q = "") => [...q.matchAll(/"(?:public_)?title"\s*:\s*"([^"]*)"/g)].map((m) => m[1].replace(/\\\//g, "/").toLowerCase());

/** the listing's variant, and how it was picked */
export const pickVariant = (variants, { url, quote, amount, includes }) => {
  const id = variantParam(url);
  if (id) {
    const v = variants.find((x) => x.id === id);
    return v ? { v, how: "variant id" } : { why: `variant ${id} is gone` };
  }
  const titles = quoteTitles(quote);
  for (const t of titles.reverse()) {
    const v = variants.filter((x) => x.title.toLowerCase() === t);
    if (v.length === 1) return { v: v[0], how: "variant title" };
  }
  // the record's includes names the variant: "With Driver", "Variant 'Motor (w/o …)'"
  const inc = (includes ?? "").toLowerCase();
  const named = variants.filter((x) => x.title !== "Default Title" && (inc === x.title.toLowerCase() || inc.includes(`'${x.title.toLowerCase()}'`)));
  if (named.length === 1) return { v: named[0], how: "variant named in includes" };
  if (variants.length === 1) return { v: variants[0], how: "only variant" };
  const exact = variants.filter((x) => Math.abs(x.price - amount) < 0.005);
  if (exact.length === 1) return { v: exact[0], how: "same price" };
  const near = variants.filter((x) => Math.abs(x.price - amount) / amount <= 0.25);
  if (near.length === 1) return { v: near[0], how: "nearest price", flag: true };
  return { why: `${variants.length} variants, none clearly this listing` };
};
