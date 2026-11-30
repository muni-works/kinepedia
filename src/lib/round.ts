// Numbers carry no thousands separators anywhere on the site ("1110", "$3500").
// How numbers read in compact views (the records table, the hover card, product tiles): always
// a whole number. A whole value is shown as it is; anything else is rounded and marked "~";
// anything below 1 reads "<1". The full value lives in tooltips and on the actuator's own page,
// which uses fmt from headline.ts instead. Supply voltages are not run through this: 7.4 V names
// a battery, and "~7" would lose that.

export type Rounded = {
  /** the digits to show, e.g. "1110" */
  text: string;
  /** "" when exact, "~" when rounded, "<" when below 1 */
  prefix: "" | "~" | "<";
};

export const round = (value: number): Rounded => {
  if (Number.isInteger(value)) return { text: value.toLocaleString("en-US", { useGrouping: false }), prefix: "" };
  if (Math.abs(value) < 1) return { text: "1", prefix: "<" };
  return { text: Math.round(value).toLocaleString("en-US", { useGrouping: false }), prefix: "~" };
};

/** the rounded number as plain text, prefix included */
export const roundText = (value: number): string => {
  const r = round(value);
  return `${r.prefix}${r.text}`;
};
