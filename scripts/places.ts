// Looks up the coordinates of every vendor's headquarters city, for the vendor map. The city is
// a sourced claim on the vendor record ("Hangzhou, China"); its coordinates are reference data
// from GeoNames (geonames.org, CC BY 4.0), never typed in by hand. Entries already in
// data/places.yaml are kept; new headquarters values are resolved and added.
//   npx tsx scripts/places.ts --geonames <dir>          resolve new places
//   npx tsx scripts/places.ts --geonames <dir> --pin "Amherst, United States=4929022"
// <dir> holds three files from https://download.geonames.org/export/dump/ :
//   cities5000.txt (from cities5000.zip), countryInfo.txt, admin1CodesASCII.txt
// A value is "City, Country" or "City, Region, Country"; a bracketed part of the city is ignored
// ("Kunshan (Suzhou)"). Of several cities with the name in that country (and region, if given),
// the most populous is taken and the others are listed, so a wrong pick can be pinned by id.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name: string) => process.argv.flatMap((a, i) => (a === name ? [process.argv[i + 1]] : []));
const dir = arg("--geonames")[0];
if (!dir) throw new Error("usage: tsx scripts/places.ts --geonames <dir> [--pin \"<value>=<geonameid>\"]");
const pins = new Map(arg("--pin").map((p) => [p.slice(0, p.lastIndexOf("=")), p.slice(p.lastIndexOf("=") + 1)] as const));

const rows = (file: string) => readFileSync(join(dir, file), "utf8").split("\n").filter((l) => l && !l.startsWith("#")).map((l) => l.split("\t"));
const key = (s: string) => s.trim().toLowerCase();
// a country by its GeoNames name, or that name without a leading "The" ("The Netherlands" is "Netherlands" in a record)
const countryCode = new Map(rows("countryInfo.txt").flatMap((r) => [[key(r[4]), r[0]] as const, [key(r[4]).replace(/^the /, ""), r[0]] as const]));
const regionName = new Map(rows("admin1CodesASCII.txt").flatMap((r) => [[r[0], key(r[1])] as const, [`${r[0]}~ascii`, key(r[2])] as const]));
type City = { id: string; name: string; names: Set<string>; country: string; admin1: string; lat: number; lon: number; pop: number };
const cities: City[] = rows("cities5000.txt").map((r) => ({ id: r[0], name: r[1], names: new Set([r[1], r[2], ...r[3].split(",")].map(key)), country: r[8], admin1: r[10], lat: Number(r[4]), lon: Number(r[5]), pop: Number(r[14]) }));

type Place = { name: string; country: string; lat: number; lon: number; geonames: number };
const file = join(root, "data", "places.yaml");
const places: Record<string, Place> = existsSync(file) ? ((parse(readFileSync(file, "utf8")) as Record<string, Place> | null) ?? {}) : {};

const wanted = new Set<string>();
for (const f of readdirSync(join(root, "data", "vendors")).filter((f) => f.endsWith(".yaml"))) {
  const v = parse(readFileSync(join(root, "data", "vendors", f), "utf8")) as { facts?: { headquarters?: { value: string }[] } };
  const value = v.facts?.headquarters?.[0]?.value;
  if (value) wanted.add(value);
}

// and the places of a bill of materials graph's facilities and orgs (docs/graph.md)
const graphFiles = (dir: string): string[] =>
  existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? graphFiles(join(dir, e.name)) : e.name.endsWith(".yaml") ? [join(dir, e.name)] : [])) : [];
for (const f of graphFiles(join(root, "data", "graph"))) {
  const g = parse(readFileSync(f, "utf8")) as { nodes?: { place?: string }[] };
  for (const n of g.nodes ?? []) if (n.place) wanted.add(n.place);
}

let failed = 0;
for (const value of [...wanted].sort()) {
  if (places[value] && !pins.has(value)) continue;
  const parts = value.split(",").map((p) => p.trim());
  const city = key(parts[0].replace(/\s*\([^)]*\)/g, ""));
  const country = parts.at(-1)!;
  const code = countryCode.get(key(country));
  const region = parts.length > 2 ? key(parts[1]) : undefined;
  if (!code) {
    console.error(`✗ ${value}: no country named "${country}" in GeoNames`);
    failed++;
    continue;
  }
  const inCountry = cities.filter((c) => c.country === code);
  const pin = pins.get(value);
  const named = pin ? inCountry.filter((c) => c.id === pin) : inCountry.filter((c) => key(c.name) === city);
  const pool = named.length ? named : inCountry.filter((c) => c.names.has(city));
  const inRegion = region ? pool.filter((c) => [regionName.get(`${c.country}.${c.admin1}`), regionName.get(`${c.country}.${c.admin1}~ascii`)].includes(region)) : pool;
  const found = (inRegion.length ? inRegion : pool).sort((a, b) => b.pop - a.pop);
  if (!found.length) {
    console.error(`✗ ${value}: no city of that name in GeoNames' cities5000`);
    failed++;
    continue;
  }
  const c = found[0];
  places[value] = { name: c.name, country, lat: Math.round(c.lat * 100) / 100, lon: Math.round(c.lon * 100) / 100, geonames: Number(c.id) };
  const others = found.slice(1).map((o) => `${o.name} ${o.admin1} (${o.id}, pop ${o.pop})`);
  console.log(`+ ${value} → ${c.name}, ${c.admin1} ${c.country} (${c.id}, pop ${c.pop})${others.length ? `; also: ${others.join("; ")}` : ""}`);
}

const head = `# Coordinates of the cities vendors are headquartered in, for the vendor map, and of the places
# in the bill of materials graphs. Each key is a headquarters value from a vendor record, or a
# place from data/graph, word for word. The coordinates are from GeoNames
# (https://www.geonames.org/, CC BY 4.0), written by scripts/places.ts: do not edit them by hand.
`;
const body = Object.keys(places)
  .sort()
  .map((k) => `${JSON.stringify(k)}: { name: ${JSON.stringify(places[k].name)}, country: ${JSON.stringify(places[k].country)}, lat: ${places[k].lat}, lon: ${places[k].lon}, geonames: ${places[k].geonames} }`)
  .join("\n");
writeFileSync(file, `${head}${body}\n`);
console.log(`${Object.keys(places).length} places in data/places.yaml`);
if (failed) process.exit(1);
