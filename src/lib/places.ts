// Where vendors are, for the vendor map. A vendor's headquarters is a sourced claim on its
// record; the city's coordinates come from data/places.yaml (GeoNames, written by
// scripts/places.ts), keyed by the headquarters value word for word.
import { parse } from "yaml";
import { actuators, vendorRecords, vendorSlug, vendors } from "./data";
import { robots } from "./robots";
import { teleopOf } from "./teleop";
import { VENDORS, vendorHref } from "./routes";
import type { MapDot, MapGroup } from "./kit";

export type Place = { name: string; country: string; lat: number; lon: number; geonames: number };
const placesRaw = Object.values(import.meta.glob("../../data/places.yaml", { query: "?raw", import: "default", eager: true }))[0] as string;
export const places = parse(placesRaw) as Record<string, Place>;

const englishName = (name: string) => name.replace(/\s*[(（][^)）]*[)）]$/, "");
const countryHref = (country: string) => `${VENDORS}?country=${encodeURIComponent(country)}`;

/** every vendor with a headquarters on record, with its place and how many records it has */
const located = () =>
  vendors.flatMap((v) => {
    const value = vendorRecords[v.slug]?.facts?.headquarters?.[0]?.value;
    const place = value ? places[value] : undefined;
    if (!place) return [];
    const records = actuators.filter((a) => vendorSlug(a) === v.slug).length + robots.filter((r) => r.vendor === v.slug).length + teleopOf(v.slug).length;
    return [{ slug: v.slug, name: englishName(v.name), place, records }];
  });

/** the vendor map: one dot per city, the vendors by country, and how many vendors are placed */
export const vendorMap = (): { dots: MapDot[]; groups: MapGroup[]; placed: number; total: number } => {
  const all = located();
  const byCity = new Map<number, typeof all>();
  for (const v of all) byCity.set(v.place.geonames, [...(byCity.get(v.place.geonames) ?? []), v]);
  const dots = [...byCity.values()]
    .map((vs) => ({
      label: vs[0].place.name,
      count: vs.length,
      lon: vs[0].place.lon,
      lat: vs[0].place.lat,
      weight: vs.reduce((n, v) => n + v.records, 0),
      title: `${vs[0].place.name}, ${vs[0].place.country}: ${vs.map((v) => v.name).join(", ")}`,
      href: countryHref(vs[0].place.country),
    }))
    .sort((a, b) => b.weight - a.weight);
  const byCountry = new Map<string, typeof all>();
  for (const v of all) byCountry.set(v.place.country, [...(byCountry.get(v.place.country) ?? []), v]);
  const groups = [...byCountry.entries()]
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
    .map(([country, vs]) => ({
      label: country,
      href: countryHref(country),
      items: vs.sort((a, b) => b.records - a.records || a.name.localeCompare(b.name)).map((v) => ({ text: v.name, href: vendorHref(v.slug) })),
    }));
  return { dots, groups, placed: all.length, total: vendors.length };
};
