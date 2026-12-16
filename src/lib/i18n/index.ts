// The interface text and the templated prose, in the edition a page is built for. Strings are keyed
// by their English wording (gettext-style), so wrapping one is t("Datasheet") and an English page
// is unchanged. Names, numbers and units are data, never translated: a catalog entry carries them
// through {placeholders}. Machine translation is never used; every zh string is in i18n/zh.ts.
//
// The edition comes from the request: src/middleware.ts runs each page's render inside an
// AsyncLocalStorage holding "en" or "zh", and lang() reads it. This module imports nothing from node,
// so lib files that client code also imports can still call it (they get "en" in the browser).
import type { Lang } from "../editions";
import { VALUE_WORDS, ZH } from "./zh";

export type { Lang } from "../editions";

type Store = { getStore(): Lang | undefined };
const store = () => (globalThis as { __kinepediaLang?: Store }).__kinepediaLang;

/** the edition the page being built is in */
export const lang = (): Lang => store()?.getStore() ?? "en";
export const isZh = () => lang() === "zh";

const fill = (s: string, vars?: Record<string, string | number | null | undefined>) => (vars ? s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? "")) : s);

// units are data, the same in every edition (SI symbols read the same in Chinese technical text)
const UNITS = new Set(["cm", "mm", "m", "kg", "g", "h", "s", "N", "N·m", "N·m/kg", "N/kg", "m/s", "mm/s", "°/s", "Wh", "W", "V", "A", "rpm", "Hz", ": 1", "°", "deg", "kHz", "MHz", "GB", "TOPS", "fps", "lb", "in", "oz", "N·m/A", "V/krpm", "rpm/V", "counts/rev", "kg·m²", "mH", "mΩ", "Ω", "°C", "arcmin", "Nm", "mm²"]);

// strings asked for on a zh page that the catalog lacks: the build lists them once (src/middleware.ts)
export const missing = new Set<string>();

/** a string in the page's edition: t("Height"), t("{n} robots", { n: 12 }) */
export const t = (en: string, vars?: Record<string, string | number | null | undefined>): string => {
  // English pages, and strings with nothing to translate (a figure, a name already in Chinese)
  if (lang() !== "zh" || !/[A-Za-z]/.test(en) || /[\u3000-\u9fff]/.test(en) || UNITS.has(en)) return fill(en, vars);
  const zh = ZH[en];
  // a code, a bus or a variant name ("CAN FD", "V3.0 KV100") is a name, not a missing string
  if (zh === undefined && /[a-z]{2}/.test(en)) missing.add(en);
  return fill(zh ?? en, vars);
};

/** a lookup table's values in the page's edition: tr(TYPE_LABEL)[rec.type] */
export const tr = <K extends string>(table: Record<K, string>): Record<K, string> => (lang() === "zh" ? (Object.fromEntries(Object.entries(table).map(([k, v]) => [k, t(v as string)])) as Record<K, string>) : table);

/** a list in running text: "a, b and c" / "a、b和c" */
export const list = (xs: string[]) => {
  if (xs.length <= 1) return xs[0] ?? "";
  const last = xs[xs.length - 1];
  // 和 takes a space before a figure or a Latin word, as the rest of the zh text does
  return lang() === "zh" ? `${xs.slice(0, -1).join("、")}和${/^[\w$~€£¥]/.test(last) ? " " : ""}${last}` : `${xs.slice(0, -1).join(", ")} and ${last}`;
};

/** FilterBar's choice words in the page's edition ({} on English pages: the values show as they are) */
export const valueWords = (): Record<string, string> => (lang() === "zh" ? Object.fromEntries(VALUE_WORDS.filter((v) => ZH[v]).map((v) => [v, ZH[v]])) : {});
