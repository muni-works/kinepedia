// A maker's name as a page in the current edition shows it. On a zh page, a maker whose Chinese
// name is on record (data/vendors facts.name_zh, sourced like every fact) goes by both: "宇树科技
// Unitree". Elsewhere, and for makers with no Chinese name on record, the name is unchanged.
import { vendorRecords } from "./data";
import { isZh } from "./i18n";

/** the maker's Chinese name, where its record has one */
export const nameZh = (slug: string) => vendorRecords[slug]?.facts?.name_zh?.[0]?.value;

/** "Unitree" on an English page, "宇树科技 Unitree" on a zh page */
export const vendorLocal = (slug: string, name: string) => {
  const zh = isZh() ? nameZh(slug) : undefined;
  return zh ? `${zh} ${name}` : name;
};
