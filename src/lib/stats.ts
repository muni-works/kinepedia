// Small summaries of the records for the guides' "from the records" figures.
import { actuators, type Actuator } from "./data";
import { headline, topTorque, torqueDensity } from "./headline";

export const median = (xs: number[]) => {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
export const r1 = (n: number) => Math.round(n * 10) / 10;

/** per drive type: how many records, and the median gear ratio, density and mass among them */
export const byDrive = () => {
  const out: Record<string, { count: number; ratio: number; density: number; mass: number }> = {};
  const groups = new Map<string, Actuator[]>();
  for (const a of actuators) {
    const t = a.transmission?.type ?? "unknown";
    groups.set(t, [...(groups.get(t) ?? []), a]);
  }
  for (const [t, items] of groups) {
    const vals = (f: (a: Actuator) => number | undefined) => items.map(f).filter((v): v is number => v !== undefined);
    out[t] = {
      count: items.length,
      ratio: median(vals((a) => headline(a, "gear_ratio")?.value)),
      density: median(vals((a) => torqueDensity(a)?.value)),
      mass: median(vals((a) => headline(a, "mass_g")?.value)),
    };
  }
  return out;
};

/** how many records state each of these torque figures */
export const torqueCoverage = () => ({
  total: actuators.length,
  peak: actuators.filter((a) => a.specs.peak_torque_nm?.length).length,
  rated: actuators.filter((a) => a.specs.rated_torque_nm?.length).length,
  stall: actuators.filter((a) => a.specs.stall_torque_nm?.length).length,
  stallOnly: actuators.filter((a) => topTorque(a)?.basis === "stall").length,
});
