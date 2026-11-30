// The one place that reduces a list of claims to a single number for tables and plots.
// The rule is documented in docs/fields.md ("Headline values"). Keep the two in sync.
import type { Actuator, Claim, Source } from "./data";

/** anything whose values are sourced claims: an actuator, a robot, any category's record */
export type Sourced = { sources: Record<string, Source>; specs?: Record<string, Claim[]> };

export type Headline = {
  value: number;
  claim: Claim;
  voltage?: number;
  /** every claim recorded for this spec */
  total: number;
  /** other claims disagree with the chosen value under the same or unstated conditions */
  disputed: boolean;
  /** no vendor claim existed, so a reseller's was used */
  reseller: boolean;
};

const distinct = (claims: Claim[]) => new Set(claims.map((c) => c.value)).size;

/** Highest voltage the vendor calls nominal. */
export const nominalVoltage = (a: Sourced): number | undefined => {
  const claims = a.specs?.nominal_voltage_v ?? [];
  const vendor = claims.filter((c) => a.sources[c.source].type === "vendor");
  const pool = vendor.length ? vendor : claims;
  return pool.length ? Math.max(...pool.map((c) => c.value)) : undefined;
};

/** Every voltage the vendor calls nominal, ascending. Two values mean the unit is rated at both, not a dispute. */
export const nominalVoltages = (a: Sourced): number[] => {
  const claims = a.specs?.nominal_voltage_v ?? [];
  const vendor = claims.filter((c) => a.sources[c.source].type === "vendor");
  return [...new Set((vendor.length ? vendor : claims).map((c) => c.value))].sort((x, y) => x - y);
};

export const headline = (a: Sourced, key: string): Headline | null => {
  const claims = a.specs?.[key];
  if (!claims?.length) return null;

  // 1. vendor claims beat reseller claims
  const vendor = claims.filter((c) => a.sources[c.source].type === "vendor");
  const pool = vendor.length ? vendor : claims;

  // 2. among claims tied to a voltage, use the nominal voltage, else the highest listed
  const withV = pool.filter((c) => c.conditions?.voltage_v !== undefined);
  const withoutV = pool.filter((c) => c.conditions?.voltage_v === undefined);
  let chosen = pool;
  if (withV.length) {
    const nominal = nominalVoltage(a);
    const volts = withV.map((c) => c.conditions!.voltage_v!);
    const target = nominal !== undefined && volts.includes(nominal) ? nominal : Math.max(...volts);
    chosen = withV.filter((c) => c.conditions!.voltage_v === target);
  }

  // 3. first in file order; flag it when the comparable claims do not agree
  const claim = chosen[0];
  const comparable = withV.length ? [...chosen, ...withoutV] : chosen;
  return {
    value: claim.value,
    claim,
    voltage: claim.conditions?.voltage_v,
    total: claims.length,
    disputed: distinct(comparable) > 1,
    reseller: vendor.length === 0,
  };
};

/** Peak torque, or stall torque for units that publish no peak figure. */
export const topTorque = (a: Actuator): (Headline & { basis: "peak" | "stall" }) | null => {
  const peak = headline(a, "peak_torque_nm");
  if (peak) return { ...peak, basis: "peak" };
  const stall = headline(a, "stall_torque_nm");
  return stall ? { ...stall, basis: "stall" } : null;
};

/** Derived, never stored: top torque over mass, in N.m/kg. */
export const torqueDensity = (a: Actuator) => {
  const torque = topTorque(a);
  const mass = headline(a, "mass_g");
  if (!torque || !mass) return null;
  return { value: torque.value / (mass.value / 1000), torque, mass };
};

// Quasi-direct drive, worked out rather than stored: a planetary or direct drive with a gear
// ratio of 10:1 or less, low enough to back-drive. Vendors use "QDD" loosely, so the label
// follows from recorded transmission and ratio, never from a vendor's say-so.
export const QDD_MAX_RATIO = 10;
export const isQdd = (a: Actuator): boolean => {
  const type = a.transmission?.type;
  const ratio = headline(a, "gear_ratio")?.value;
  return (type === "planetary" || type === "direct") && ratio !== undefined && ratio <= QDD_MAX_RATIO;
};
export const QDD_NOTE = `Quasi-direct drive: planetary or direct drive at ${QDD_MAX_RATIO}:1 or less`;

export const fmt = (n: number): string => {
  if (n === 0) return "0";
  const abs = Math.abs(n);
  if (abs < 0.001) return n.toExponential(2).replace("e-", "e−");
  return Number(n.toPrecision(6)).toLocaleString("en-US", { useGrouping: false, maximumFractionDigits: 4 });
};
