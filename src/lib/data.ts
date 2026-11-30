import { parse } from "yaml";

export type Source = { url: string; type: "vendor" | "reseller" | "independent"; retrieved: string; extraction?: "text" | "image" };
export type Conditions = { voltage_v?: number; current_a?: number; speed_rpm?: number; duration_s?: number; temperature_c?: number; side?: "output" | "motor" };
export type Claim = {
  value: number;
  kind: "claimed" | "measured" | "derived";
  source: string;
  vendor_term?: string;
  stated_unit?: string;
  quote?: string;
  tolerance?: string;
  conditions?: Conditions;
  note?: string;
};
export type TextClaim = { value: string; kind: string; source: string; quote?: string; note?: string };
export type Price = { amount: number; currency: string; source: string; quote?: string; note?: string };
export type Actuator = {
  id: string;
  vendor: string;
  model: string;
  variant: string | null;
  class: string;
  transmission?: { type: string; source?: string; quote?: string };
  interfaces?: string[];
  sources: Record<string, Source>;
  specs: Record<string, Claim[]>;
  attributes?: Record<string, TextClaim[]>;
  prices?: Price[];
};

const files = import.meta.glob("../../data/actuators/**/*.yaml", { query: "?raw", import: "default", eager: true }) as Record<string, string>;

export const actuators: Actuator[] = Object.values(files)
  .map((raw) => parse(raw) as Actuator)
  .sort((a, b) => a.id.localeCompare(b.id));

export const vendorSlug = (a: Actuator) => a.id.split("/")[0];
export const vendors = [...new Map(actuators.map((a) => [vendorSlug(a), a.vendor])).entries()].map(([slug, name]) => ({ slug, name }));
