import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { Ajv } from "ajv";
import addFormats from "ajv-formats";
import { parse } from "yaml";
import { checkGraphText } from "./graph-text.js";
import { isMakerFile, withMaker } from "../src/lib/graph-merge.js";
import { ZH } from "../src/lib/i18n/zh.js";

const root = resolve(import.meta.dirname, "..");
const dataDir = resolve(process.argv[2] ?? join(root, "data", "actuators"));

const schema = JSON.parse(readFileSync(join(root, "schema", "actuator.schema.json"), "utf8"));
const ajv = new Ajv({ allErrors: true });
addFormats.default(ajv);
const validate = ajv.compile(schema);

const yamlFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return yamlFiles(path);
    return entry.name.endsWith(".yaml") ? [path] : [];
  });

type Claim = { source: string; kind: string; quote?: string };
type Actuator = {
  id: string;
  sources: Record<string, unknown>;
  specs: Record<string, Claim[]>;
  attributes?: Record<string, Claim[]>;
  prices?: { source: string }[];
  transmission?: { source?: string };
  driver?: { source: string; id?: string };
  used_in?: { robot: string; count?: number; quote: string }[];
};

// Rules JSON Schema can't express: path/id agreement and source references.
const semanticErrors = (doc: Actuator, expectedId: string): string[] => {
  const errors: string[] = [];
  if (doc.id !== expectedId) errors.push(`id "${doc.id}" does not match path (expected "${expectedId}")`);

  const known = new Set(Object.keys(doc.sources));
  const used = new Set<string>();
  const ref = (key: string | undefined, where: string) => {
    if (key === undefined) return;
    used.add(key);
    if (!known.has(key)) errors.push(`${where}: unknown source "${key}"`);
  };

  for (const group of ["specs", "attributes"] as const) {
    for (const [name, claims] of Object.entries(doc[group] ?? {})) {
      claims.forEach((claim, i) => {
        ref(claim.source, `${group}.${name}[${i}]`);
        if (claim.kind === "claimed" && !claim.quote) errors.push(`${group}.${name}[${i}]: claimed value needs a quote`);
      });
    }
  }
  (doc.prices ?? []).forEach((price, i) => ref(price.source, `prices[${i}]`));
  ref(doc.transmission?.source, "transmission");
  ref(doc.driver?.source, "driver");
  // a named driver has to be on record under data/drivers/
  if (doc.driver?.id && !existsSync(join(root, "data", "drivers", `${doc.driver.id}.yaml`))) errors.push(`driver: unknown driver "${doc.driver.id}"`);

  // a count is the source's number, not ours: the quote has to print it
  for (const u of doc.used_in ?? [])
    if (u.count !== undefined && !new RegExp(`(^|[^0-9.])${u.count}([^0-9.]|$)`).test(u.quote)) errors.push(`used_in (${u.robot}): count ${u.count} is not in the quote; leave count out unless the quote states it`);

  for (const key of known) if (!used.has(key)) errors.push(`source "${key}" is never referenced`);
  return errors;
};

const check = (file: string): string[] => {
  const expectedId = relative(dataDir, file).replace(/\.yaml$/, "");
  let doc: unknown;
  try {
    doc = parse(readFileSync(file, "utf8"));
  } catch (err) {
    return [`yaml: ${(err as Error).message}`];
  }
  if (!validate(doc)) {
    return (validate.errors ?? []).map((e) => `${e.instancePath || "/"} ${e.message}${e.params ? ` ${JSON.stringify(e.params)}` : ""}`);
  }
  return semanticErrors(doc as Actuator, expectedId);
};

const files = yamlFiles(dataDir);
const failures = files.map((file) => ({ file, errors: check(file) })).filter((r) => r.errors.length > 0);

for (const { file, errors } of failures) {
  console.error(`✗ ${relative(root, file)}`);
  for (const error of errors) console.error(`    ${error}`);
}

console.log(`${files.length - failures.length}/${files.length} files valid`);

// vendor records: schema check, and the file name must match the slug
const vendorDir = join(root, "data", "vendors");
const validateVendor = ajv.compile(JSON.parse(readFileSync(join(root, "schema", "vendor.schema.json"), "utf8")));
const vendorFiles = process.argv[2] ? [] : (() => {
  try {
    return yamlFiles(vendorDir);
  } catch {
    return [];
  }
})();
const knownPlaces = (parse(readFileSync(join(root, "data", "places.yaml"), "utf8")) ?? {}) as Record<string, unknown>;
let vendorFailures = 0;
for (const file of vendorFiles) {
  const doc = parse(readFileSync(file, "utf8")) as { slug?: string; facts?: { headquarters?: { value: string }[] } };
  const errors = validateVendor(doc) ? [] : (validateVendor.errors ?? []).map((e) => `${e.instancePath || "/"} ${e.message}`);
  if (doc?.slug && relative(vendorDir, file) !== `${doc.slug}.yaml`) errors.push(`slug "${doc.slug}" does not match file name`);
  // the vendor map needs the city's coordinates, looked up (never typed in) by scripts/places.ts
  const hq = doc?.facts?.headquarters?.[0]?.value;
  if (hq && !knownPlaces[hq]) errors.push(`headquarters "${hq}" has no entry in data/places.yaml; run scripts/places.ts`);
  if (errors.length) {
    vendorFailures++;
    console.error(`✗ ${relative(root, file)}`);
    for (const error of errors) console.error(`    ${error}`);
  }
}
if (vendorFiles.length) console.log(`${vendorFiles.length - vendorFailures}/${vendorFiles.length} vendor files valid`);

// part records: schema check, id matches path, no label claimed by two parts of a kind
const partDir = join(root, "data", "parts");
const validatePart = ajv.compile(JSON.parse(readFileSync(join(root, "schema", "part.schema.json"), "utf8")));
const partFiles = process.argv[2] ? [] : (() => {
  try {
    return yamlFiles(partDir);
  } catch {
    return [];
  }
})();
const partIds = new Set<string>();
const partDocs: { file: string; doc: { id: string; kind: string; generic?: true; guide?: string; includes?: string[] } }[] = [];
const aliasOwner = new Map<string, string>();
let partFailures = 0;
for (const file of partFiles) {
  const doc = parse(readFileSync(file, "utf8")) as { id: string; kind: string; aliases: string[]; generic?: true; guide?: string; includes?: string[]; sources?: Record<string, unknown>; prices?: { source: string }[] };
  const errors = validatePart(doc) ? [] : (validatePart.errors ?? []).map((e) => `${e.instancePath || "/"} ${e.message}`);
  if (!errors.length) {
    const expected = relative(partDir, file).replace(/\.yaml$/, "");
    if (doc.id !== expected) errors.push(`id "${doc.id}" does not match path (expected "${expected}")`);
    if (!doc.id.startsWith(`${doc.kind}/`)) errors.push(`kind "${doc.kind}" does not match id`);
    for (const a of doc.aliases) {
      const k = `${doc.kind}:${a.trim().toLowerCase()}`;
      if (aliasOwner.has(k) && aliasOwner.get(k) !== doc.id) errors.push(`alias "${a}" is also claimed by ${aliasOwner.get(k)}`);
      aliasOwner.set(k, doc.id);
    }
    if (!doc.generic && (doc.guide || doc.includes)) errors.push("guide and includes are only for generic records");
    // prices: only on a named part, every source referenced and every reference known
    if (doc.generic && doc.prices) errors.push("a generic record has no prices: it is a kind, not one product");
    const known = new Set(Object.keys(doc.sources ?? {}));
    const used = new Set<string>();
    (doc.prices ?? []).forEach((p, i) => (used.add(p.source), known.has(p.source) || errors.push(`prices[${i}]: unknown source "${p.source}"`)));
    for (const k of known) if (!used.has(k)) errors.push(`source "${k}" is never referenced`);
    partIds.add(doc.id);
    partDocs.push({ file, doc });
  }
  if (errors.length) {
    partFailures++;
    console.error(`✗ ${relative(root, file)}`);
    for (const error of errors) console.error(`    ${error}`);
  }
}
// a generic kind's includes: each a named part of the same kind that exists
const generics = new Set(partDocs.filter((p) => p.doc.generic).map((p) => p.doc.id));
for (const { file, doc } of partDocs) {
  const errors = (doc.includes ?? []).flatMap((id) =>
    !partIds.has(id) ? [`includes unknown part "${id}"`] : !id.startsWith(`${doc.kind}/`) ? [`includes "${id}", not a ${doc.kind} part`] : generics.has(id) ? [`includes "${id}", which is generic`] : [],
  );
  if (errors.length) {
    partFailures++;
    console.error(`✗ ${relative(root, file)}`);
    for (const error of errors) console.error(`    ${error}`);
  }
}
if (partFiles.length) console.log(`${partFiles.length - partFailures}/${partFiles.length} part files valid`);

// hand records: schema check, id matches path, every source referenced and every reference known,
// actuator ids and sensor parts that exist, counts and values printed in their quotes
const handDir = join(root, "data", "hands");
const validateHand = ajv.compile(JSON.parse(readFileSync(join(root, "schema", "hand.schema.json"), "utf8")));
const handFiles = process.argv[2] ? [] : (() => {
  try {
    return yamlFiles(handDir);
  } catch {
    return [];
  }
})();
const handIds = new Set(handFiles.map((f) => relative(handDir, f).replace(/\.yaml$/, "")));
const actuatorIds = new Set(files.map((f) => relative(dataDir, f).replace(/\.yaml$/, "")));
let handFailures = 0;
for (const file of handFiles) {
  type H = { id: string; sources: Record<string, unknown>; availability: { source: string }; drive?: { source: string }; specs?: Record<string, Claim[]>; attributes?: Record<string, Claim[]>; prices?: { source: string }[]; actuators?: { actuator?: string; source: string; count?: number; quote: string }[]; sensors?: { part?: string; label: string; source: string }[] };
  const doc = parse(readFileSync(file, "utf8")) as H;
  const errors = validateHand(doc) ? [] : (validateHand.errors ?? []).map((e) => `${e.instancePath || "/"} ${e.message}${e.params ? ` ${JSON.stringify(e.params)}` : ""}`);
  if (!errors.length) {
    const expected = relative(handDir, file).replace(/\.yaml$/, "");
    if (doc.id !== expected) errors.push(`id "${doc.id}" does not match path (expected "${expected}")`);
    const known = new Set(Object.keys(doc.sources));
    const used = new Set<string>();
    const ref = (k: string, where: string) => (used.add(k), known.has(k) || errors.push(`${where}: unknown source "${k}"`));
    ref(doc.availability.source, "availability");
    if (doc.drive) ref(doc.drive.source, "drive");
    for (const group of ["specs", "attributes"] as const) for (const [k, cs] of Object.entries(doc[group] ?? {})) cs.forEach((c, i) => (ref(c.source, `${group}.${k}[${i}]`), c.kind === "claimed" && !c.quote && errors.push(`${group}.${k}[${i}]: claimed value needs a quote`)));
    (doc.prices ?? []).forEach((p, i) => ref(p.source, `prices[${i}]`));
    (doc.actuators ?? []).forEach((x, i) => {
      ref(x.source, `actuators[${i}]`);
      if (x.actuator && !actuatorIds.has(x.actuator)) errors.push(`actuators[${i}]: unknown actuator "${x.actuator}"`);
      if (x.count !== undefined && !new RegExp(`(^|[^0-9.])${x.count}([^0-9.]|$)`).test(x.quote)) errors.push(`actuators[${i}]: count ${x.count} is not in the quote; leave count out unless the quote states it`);
    });
    (doc.sensors ?? []).forEach((x, i) => (ref(x.source, `sensors[${i}]`), x.part && !(partIds.has(x.part) && x.part.startsWith("sensors/")) && errors.push(`sensors[${i}]: unknown sensor part "${x.part}"`)));
    for (const k of known) if (!used.has(k)) errors.push(`source "${k}" is never referenced`);
  }
  if (errors.length) {
    handFailures++;
    console.error(`✗ ${relative(root, file)}`);
    for (const error of errors) console.error(`    ${error}`);
  }
}
if (handFiles.length) console.log(`${handFiles.length - handFailures}/${handFiles.length} hand files valid`);

// robot records: schema check, id matches path, every source referenced and every reference known
const robotDir = join(root, "data", "robots");
const validateRobot = ajv.compile(JSON.parse(readFileSync(join(root, "schema", "robot.schema.json"), "utf8")));
const robotFiles = process.argv[2] ? [] : (() => {
  try {
    return yamlFiles(robotDir);
  } catch {
    return [];
  }
})();
let robotFailures = 0;
for (const file of robotFiles) {
  type R = { id: string; sources: Record<string, unknown>; availability: { source: string }; specs?: Record<string, Claim[]>; prices?: { source: string }[]; used_prices?: { source: string }[]; actuators?: { source: string; count?: number; quote: string }[]; chips?: { source: string; part?: string; label: string; options?: { part: string; label: string }[] }[]; sensors?: { source: string; part?: string; label: string; options?: { part: string; label: string }[] }[]; models?: { source: string; part?: string; label: string; options?: { part: string; label: string }[] }[]; software?: { source: string; part?: string; label: string; options?: { part: string; label: string }[] }[] };
  const doc = parse(readFileSync(file, "utf8")) as R;
  const errors = validateRobot(doc) ? [] : (validateRobot.errors ?? []).map((e) => `${e.instancePath || "/"} ${e.message}${e.params ? ` ${JSON.stringify(e.params)}` : ""}`);
  if (!errors.length) {
    const expected = relative(robotDir, file).replace(/\.yaml$/, "");
    if (doc.id !== expected) errors.push(`id "${doc.id}" does not match path (expected "${expected}")`);
    const known = new Set(Object.keys(doc.sources));
    const used = new Set<string>();
    const ref = (k: string, where: string) => (used.add(k), known.has(k) || errors.push(`${where}: unknown source "${k}"`));
    ref(doc.availability.source, "availability");
    for (const [k, cs] of Object.entries(doc.specs ?? {})) cs.forEach((c, i) => (ref(c.source, `specs.${k}[${i}]`), !c.quote && errors.push(`specs.${k}[${i}]: claimed value needs a quote`)));
    (doc.prices ?? []).forEach((p, i) => ref(p.source, `prices[${i}]`));
    (doc.used_prices ?? []).forEach((p, i) => ref(p.source, `used_prices[${i}]`));
    (doc.actuators ?? []).forEach((x, i) => {
      ref(x.source, `actuators[${i}]`);
      // a count is the source's number: the quote has to print it
      if (x.count !== undefined && !new RegExp(`(^|[^0-9.])${x.count}([^0-9.]|$)`).test(x.quote)) errors.push(`actuators[${i}]: count ${x.count} is not in the quote; leave count out unless the quote states it`);
    });
    for (const kind of ["chips", "sensors", "models", "software"] as const) (doc[kind] ?? []).forEach((x, i) => (ref(x.source, `${kind}[${i}]`), x.options ? x.options.forEach((o) => !(partIds.has(o.part) && o.part.startsWith(`${kind}/`)) && errors.push(`${kind}[${i}]: unknown part "${o.part}" among the options`)) : !x.part ? errors.push(`${kind}[${i}]: "${x.label}" has no part; add a record under data/parts/${kind}/ (generic: true if the source names no make or model) and run scripts/link-parts.ts`) : !(partIds.has(x.part) && x.part.startsWith(`${kind}/`)) && errors.push(`${kind}[${i}]: unknown part "${x.part}"`)));
    for (const k of known) if (!used.has(k)) errors.push(`source "${k}" is never referenced`);
    // a hand option points at a hand on record, when it names one
    ((doc as { hands?: { hand?: string; label: string }[] }).hands ?? []).forEach((h, i) => h.hand && !handIds.has(h.hand) && errors.push(`hands[${i}]: unknown hand "${h.hand}"`));
  }
  if (errors.length) {
    robotFailures++;
    console.error(`✗ ${relative(root, file)}`);
    for (const error of errors) console.error(`    ${error}`);
  }
}
if (robotFiles.length) console.log(`${robotFiles.length - robotFailures}/${robotFiles.length} robot files valid`);

// teleop records (gloves, leader arms, headsets, handheld grippers): schema check, id matches path,
// every source referenced and every reference known, a count only where its quote prints it. A
// drive's hand id may name a hand record not on this branch yet; lib/teleop links it once it is.
const teleopDir = join(root, "data", "teleop");
const validateTeleop = ajv.compile(JSON.parse(readFileSync(join(root, "schema", "teleop.schema.json"), "utf8")));
const teleopFiles = process.argv[2] ? [] : (() => {
  try {
    return yamlFiles(teleopDir);
  } catch {
    return [];
  }
})();
const robotSlugs = new Set(robotFiles.map((f) => relative(robotDir, f).replace(/\.yaml$/, "").replace("/", "-")));
let teleopFailures = 0;
for (const file of teleopFiles) {
  type Q = { source: string; quote: string; label: string; count?: number; robot?: string };
  type T = { id: string; sources: Record<string, unknown>; availability: { source: string }; open_source?: { source: string }; specs?: Record<string, Claim[]>; prices?: { source: string }[] } & Partial<Record<"tracking" | "haptics" | "sensors" | "software" | "connectivity" | "drives", Q[]>>;
  const doc = parse(readFileSync(file, "utf8")) as T;
  const errors = validateTeleop(doc) ? [] : (validateTeleop.errors ?? []).map((e) => `${e.instancePath || "/"} ${e.message}${e.params ? ` ${JSON.stringify(e.params)}` : ""}`);
  if (!errors.length) {
    const expected = relative(teleopDir, file).replace(/\.yaml$/, "");
    if (doc.id !== expected) errors.push(`id "${doc.id}" does not match path (expected "${expected}")`);
    const known = new Set(Object.keys(doc.sources));
    const used = new Set<string>();
    const ref = (k: string, where: string) => (used.add(k), known.has(k) || errors.push(`${where}: unknown source "${k}"`));
    ref(doc.availability.source, "availability");
    if (doc.open_source) ref(doc.open_source.source, "open_source");
    for (const [k, cs] of Object.entries(doc.specs ?? {})) cs.forEach((c, i) => (ref(c.source, `specs.${k}[${i}]`), !c.quote && errors.push(`specs.${k}[${i}]: claimed value needs a quote`)));
    (doc.prices ?? []).forEach((p, i) => ref(p.source, `prices[${i}]`));
    for (const list of ["tracking", "haptics", "sensors", "software", "connectivity", "drives"] as const)
      (doc[list] ?? []).forEach((x, i) => {
        ref(x.source, `${list}[${i}]`);
        if (x.count !== undefined && !new RegExp(`(^|[^0-9.])${x.count}([^0-9.]|$)`).test(x.quote)) errors.push(`${list}[${i}]: count ${x.count} is not in the quote`);
        if (x.robot && !robotSlugs.has(x.robot)) errors.push(`${list}[${i}]: no robot record for "${x.robot}"`);
      });
    for (const k of known) if (!used.has(k)) errors.push(`source "${k}" is never referenced`);
  }
  if (errors.length) {
    teleopFailures++;
    console.error(`✗ ${relative(root, file)}`);
    for (const error of errors) console.error(`    ${error}`);
  }
}
if (teleopFiles.length) console.log(`${teleopFiles.length - teleopFailures}/${teleopFiles.length} teleop files valid`);

// motor driver records (servo drives, BLDC/FOC boards): schema check, id matches path, every source
// referenced and every reference known, and a drive's actuator, robot or hand on record
const driverDir = join(root, "data", "drivers");
const validateDriver = ajv.compile(JSON.parse(readFileSync(join(root, "schema", "driver.schema.json"), "utf8")));
const driverFiles = process.argv[2] ? [] : (() => {
  try {
    return yamlFiles(driverDir);
  } catch {
    return [];
  }
})();
const driverIds = new Set(driverFiles.map((f) => relative(driverDir, f).replace(/\.yaml$/, "")));
let driverFailures = 0;
for (const file of driverFiles) {
  type Q = { source: string; quote: string };
  type D = { id: string; sources: Record<string, unknown>; availability: Q; specs?: Record<string, Claim[]>; attributes?: Record<string, Claim[]>; prices?: { source: string }[]; drives?: (Q & { actuator?: string; robot?: string; hand?: string })[] } & Partial<Record<"interfaces" | "control" | "feedback" | "motors", Q>>;
  const doc = parse(readFileSync(file, "utf8")) as D;
  const errors = validateDriver(doc) ? [] : (validateDriver.errors ?? []).map((e) => `${e.instancePath || "/"} ${e.message}${e.params ? ` ${JSON.stringify(e.params)}` : ""}`);
  if (!errors.length) {
    const expected = relative(driverDir, file).replace(/\.yaml$/, "");
    if (doc.id !== expected) errors.push(`id "${doc.id}" does not match path (expected "${expected}")`);
    const known = new Set(Object.keys(doc.sources));
    const used = new Set<string>();
    const ref = (k: string, where: string) => (used.add(k), known.has(k) || errors.push(`${where}: unknown source "${k}"`));
    ref(doc.availability.source, "availability");
    for (const k of ["interfaces", "control", "feedback", "motors"] as const) if (doc[k]) ref(doc[k]!.source, k);
    for (const group of ["specs", "attributes"] as const) for (const [k, cs] of Object.entries(doc[group] ?? {})) cs.forEach((c, i) => (ref(c.source, `${group}.${k}[${i}]`), c.kind === "claimed" && !c.quote && errors.push(`${group}.${k}[${i}]: claimed value needs a quote`)));
    (doc.prices ?? []).forEach((p, i) => ref(p.source, `prices[${i}]`));
    (doc.drives ?? []).forEach((x, i) => {
      ref(x.source, `drives[${i}]`);
      if (x.actuator && !actuatorIds.has(x.actuator)) errors.push(`drives[${i}]: unknown actuator "${x.actuator}"`);
      if (x.robot && !robotSlugs.has(x.robot)) errors.push(`drives[${i}]: no robot record for "${x.robot}"`);
      if (x.hand && !handIds.has(x.hand)) errors.push(`drives[${i}]: unknown hand "${x.hand}"`);
    });
    for (const k of known) if (!used.has(k)) errors.push(`source "${k}" is never referenced`);
  }
  if (errors.length) {
    driverFailures++;
    console.error(`✗ ${relative(root, file)}`);
    for (const error of errors) console.error(`    ${error}`);
  }
}
if (driverFiles.length) console.log(`${driverFiles.length - driverFailures}/${driverFiles.length} driver files valid`);

// bill of materials graphs (docs/graph.md): schema check, the file sits at its robot's id, every
// edge joins nodes of the kinds its relation allows, every source is used, no inferred edge is
// published, a component's parts are on its robot's record, and every edge's quote is in its
// source's saved text under research/bom/ (scripts/graph-text.ts)
const graphDir = join(root, "data", "graph");
const validateGraph = ajv.compile(JSON.parse(readFileSync(join(root, "schema", "graph.schema.json"), "utf8")));
const graphFiles = process.argv[2] ? [] : (() => {
  try {
    return yamlFiles(graphDir);
  } catch {
    return [];
  }
})();
const vendorSlugs = new Set(vendorFiles.map((f) => relative(vendorDir, f).replace(/\.yaml$/, "")));
const ENDS: Record<string, [string, string | null]> = {
  contains: ["robot", "component"],
  designed_by: ["component", "org"],
  supplied_by: ["component", "org"],
  processed_by: ["component", "org"],
  bought_in: ["component", null],
  made_at: ["robot", "facility"],
  alternate_for: ["component", "component"],
  supplies: ["org", "maker"],
};
let graphFailures = 0;
type GNode = { id: string; kind: string; parts?: string[]; vendor?: string; place?: string; place_source?: unknown; group?: string };
type GEdge = { from: string; relation: string; to?: string; source: string; scope?: string; grade?: string; quote: string; applies_to?: string[] };
type G = { robot?: string; vendor?: string; sources: Record<string, { url: string; retrieved?: string }>; nodes: GNode[]; edges: GEdge[] };
const readGraph = (file: string) => {
  const doc = parse(readFileSync(file, "utf8")) as G;
  const errors = validateGraph(doc) ? [] : (validateGraph.errors ?? []).map((e) => `${e.instancePath || "/"} ${e.message}${e.params ? ` ${JSON.stringify(e.params)}` : ""}`);
  return { file, doc, errors, ok: !errors.length };
};
const graphDocs = graphFiles.map(readGraph);
// a maker's shared file (<vendor>/_maker.yaml) is checked with the robots that draw on it
const makerIn = (file: string) => graphDocs.find((g) => isMakerFile(g.file) && dirname(g.file) === dirname(file));
const nodeErrors = (n: GNode) => {
  const errors: string[] = [];
  if (n.vendor && !vendorSlugs.has(n.vendor)) errors.push(`node "${n.id}": unknown vendor "${n.vendor}"`);
  if (n.kind === "facility" && !(n.place && knownPlaces[n.place])) errors.push(`facility "${n.id}": place "${n.place}" has no entry in data/places.yaml`);
  if (n.kind === "org" && n.place && !knownPlaces[n.place]) errors.push(`org "${n.id}": place "${n.place}" has no entry in data/places.yaml; run scripts/places.ts`);
  if (n.kind === "org" && !!n.place !== !!n.place_source) errors.push(`org "${n.id}": a place needs a place_source, and a place_source a place`);
  if (n.kind !== "org" && n.place_source) errors.push(`node "${n.id}": only an org takes place_source`);
  if (n.kind !== "org" && n.kind !== "facility" && n.place) errors.push(`node "${n.id}": a ${n.kind} takes no place`);
  return errors;
};
const sourceErrors = (doc: G) => {
  const errors: string[] = [];
  const known = new Set(Object.keys(doc.sources));
  const used = new Set(doc.edges.map((e) => e.source));
  doc.edges.forEach((e, i) => {
    const at = `edges[${i}] (${e.from} ${e.relation}${e.to ? ` ${e.to}` : ""})`;
    if (!known.has(e.source)) errors.push(`${at}: unknown source "${e.source}"`);
    if (e.grade === "inferred") errors.push(`${at}: inferred edges are not published under data/`);
  });
  for (const k of known) if (!used.has(k)) errors.push(`source "${k}" is never referenced`);
  return errors;
};
// the maker's nodes that some robot's edge, its own or a shared one, ends at
const makerNodesUsed = new Map<string, Set<string>>();
for (const { file, doc, errors, ok } of graphDocs) {
  if (ok && isMakerFile(file)) {
    const vendor = basename(dirname(file));
    if (doc.vendor !== vendor) errors.push(`vendor "${doc.vendor}" does not match path (expected "${vendor}")`);
    if (!vendorSlugs.has(vendor)) errors.push(`vendor "${vendor}" has no record`);
    const seen = new Set<string>();
    for (const n of doc.nodes) {
      if (seen.has(n.id)) errors.push(`node "${n.id}" is defined twice`);
      seen.add(n.id);
      if (n.kind === "component") errors.push(`node "${n.id}": a maker's shared file holds no components; a component is a robot's`);
      errors.push(...nodeErrors(n));
    }
    doc.edges.forEach((e, i) => {
      const at = `edges[${i}] (${e.from} ${e.relation}${e.to ? ` ${e.to}` : ""})`;
      if (!e.applies_to) return void errors.push(`${at}: an edge in a maker's shared file needs applies_to`);
      if (e.to && e.to !== "maker" && !seen.has(e.to)) errors.push(`${at}: "${e.to}" is not a node of this file`);
      if (e.relation === "supplies" && !seen.has(e.from)) errors.push(`${at}: "${e.from}" is not a node of this file`);
      for (const r of e.applies_to) {
        const robot = graphDocs.find((g) => g.doc.robot === r && dirname(g.file) === dirname(file));
        if (!robot) errors.push(`${at}: applies_to "${r}" has no graph file beside this one`);
        else if (e.from !== "robot" && e.relation !== "supplies" && !robot.doc.nodes.some((n) => n.id === e.from && n.kind === "component")) errors.push(`${at}: ${r} has no component "${e.from}"`);
      }
    });
    errors.push(...sourceErrors(doc), ...checkGraphText(file, doc));
  } else if (ok) {
    const expected = relative(graphDir, file).replace(/\.yaml$/, "");
    if (doc.robot !== expected) errors.push(`robot "${doc.robot}" does not match path (expected "${expected}")`);
    if (!doc.robot) errors.push("only a maker's shared file (_maker.yaml) takes `vendor` in place of `robot`");
    const robotFile = join(robotDir, `${doc.robot}.yaml`);
    const robot = robotFiles.includes(robotFile) ? (parse(readFileSync(robotFile, "utf8")) as Record<string, { part?: string }[] | undefined>) : null;
    if (!robot) errors.push(`robot "${doc.robot}" has no record`);
    const onBoard = new Set(["chips", "sensors", "models", "software"].flatMap((k) => (robot?.[k] ?? []).map((x) => x.part)));
    for (const [i, e] of doc.edges.entries()) {
      if (e.applies_to) errors.push(`edges[${i}]: applies_to belongs in a maker's shared file`);
      if (e.scope === "series") errors.push(`edges[${i}]: a series edge names several robots, so it belongs in a maker's shared file`);
      if (e.relation === "supplies") errors.push(`edges[${i}]: supplies belongs in a maker's shared file`);
    }
    // a component that points at the record's parts doesn't repeat the record's sentence as an edge
    const squash = (q: string) => q.replace(/\s+/g, "");
    const recordQuotes = new Map<string, Set<string>>();
    for (const k of ["chips", "sensors", "models", "software"]) for (const x of (robot?.[k] ?? []) as { part?: string; quote?: string }[]) if (x.part && x.quote) recordQuotes.set(x.part, new Set([...(recordQuotes.get(x.part) ?? []), squash(x.quote)]));
    for (const n of doc.nodes)
      for (const [i, e] of doc.edges.entries())
        if (e.relation === "contains" && e.to === n.id && (n.parts ?? []).some((p) => recordQuotes.get(p)?.has(squash(e.quote)))) errors.push(`edges[${i}] (robot contains ${n.id}): the record already says this of a part "${n.id}" points at; drop the edge`);
    // the robot's whole graph: its own file with the maker's edges entered for it
    const maker = makerIn(file);
    const whole = withMaker(doc, maker?.ok ? maker.doc : undefined);
    const makerNodes = new Set(maker?.ok ? maker.doc.nodes.map((n) => n.id) : []);
    const kind = new Map<string, string>([["robot", "robot"], ["maker", "maker"]]);
    for (const n of maker?.ok ? maker.doc.nodes : []) kind.set(n.id, n.kind);
    for (const n of doc.nodes) {
      if (kind.has(n.id)) errors.push(makerNodes.has(n.id) ? `node "${n.id}" is already in the maker's shared file` : `node "${n.id}" is defined twice`);
      kind.set(n.id, n.kind);
      if (n.kind === "component" && !n.group) errors.push(`component "${n.id}" needs a group`);
      for (const p of n.parts ?? []) if (!onBoard.has(p)) errors.push(`node "${n.id}": part "${p}" is not on ${doc.robot}'s record`);
      errors.push(...nodeErrors(n));
    }
    const touched = new Set<string>();
    whole.edges.forEach((e, i) => {
      const at = `${i < doc.edges.length ? `edges[${i}]` : "maker's edge"} (${e.from} ${e.relation}${e.to ? ` ${e.to}` : ""})`;
      const [from, to] = ENDS[e.relation];
      if (kind.get(e.from) !== from) errors.push(`${at}: from must be a ${from}`);
      if (to === null ? e.to !== undefined : !e.to || kind.get(e.to) !== to) errors.push(`${at}: ${to === null ? "takes no `to`" : `to must be a ${to}`}`);
      touched.add(e.from);
      if (e.to) touched.add(e.to);
    });
    if (maker) makerNodesUsed.set(maker.file, new Set([...(makerNodesUsed.get(maker.file) ?? []), ...[...touched].filter((id) => makerNodes.has(id))]));
    errors.push(...sourceErrors(doc));
    // a component may stand with no edge if the record's parts name it; anything else must be joined
    for (const n of doc.nodes) if (!touched.has(n.id) && !n.parts?.length) errors.push(`node "${n.id}" has no edge`);
    errors.push(...checkGraphText(file, doc));
  }
}
for (const g of graphDocs.filter((g) => g.ok && isMakerFile(g.file)))
  for (const n of g.doc.nodes) if (!makerNodesUsed.get(g.file)?.has(n.id)) g.errors.push(`node "${n.id}" has no edge in any robot's graph`);
for (const { file, errors } of graphDocs) {
  if (!errors.length) continue;
  graphFailures++;
  console.error(`✗ ${relative(root, file)}`);
  for (const error of errors) console.error(`    ${error}`);
}
if (graphFiles.length) console.log(`${graphFiles.length - graphFailures}/${graphFiles.length} graph files valid`);

// the change log (scripts/history.ts): every line well-formed, dates in order, each id a record
// on file unless the log also says it was removed
const historyDir = join(root, "data", "history");
const validateEvent = ajv.compile(JSON.parse(readFileSync(join(root, "schema", "history-event.schema.json"), "utf8")));
const historyFiles = process.argv[2] ? [] : (() => {
  try {
    return readdirSync(historyDir).filter((f) => /^\d{4}\.jsonl$/.test(f)).sort();
  } catch {
    return [];
  }
})();
const ids = {
  robot: new Set(robotFiles.map((f) => relative(robotDir, f).replace(/\.yaml$/, ""))),
  actuator: new Set(files.map((f) => relative(dataDir, f).replace(/\.yaml$/, ""))),
  hand: handIds,
  driver: driverIds,
  teleop: new Set(yamlFiles(teleopDir).map((f) => relative(teleopDir, f).replace(/\.yaml$/, ""))),
  vendor: new Set(vendorFiles.map((f) => relative(vendorDir, f).replace(/\.yaml$/, ""))),
} as Record<string, Set<string>>;
type Ev = { date: string; kind: string; id: string; type: string };
const events: { at: string; e: Ev }[] = [];
let historyErrors = 0;
const historyError = (at: string, msg: string) => (historyErrors++, console.error(`✗ ${at}: ${msg}`));
for (const f of historyFiles) {
  readFileSync(join(historyDir, f), "utf8").split("\n").forEach((l, i) => {
    if (!l) return;
    const at = `data/history/${f}:${i + 1}`;
    let e: Ev;
    try {
      e = JSON.parse(l);
    } catch (err) {
      return historyError(at, `not JSON (${(err as Error).message})`);
    }
    if (!validateEvent(e)) return historyError(at, (validateEvent.errors ?? []).map((x) => `${x.instancePath || "/"} ${x.message}`).join("; "));
    if (!e.date.startsWith(f.slice(0, 4))) historyError(at, `date ${e.date} is not in ${f}`);
    events.push({ at, e });
  });
}
const removedAfter = new Map<string, number>();
events.forEach(({ e }, i) => e.type === "record-removed" && removedAfter.set(`${e.kind}:${e.id}`, i));
events.forEach(({ at, e }, i) => {
  if (i && e.date < events[i - 1].e.date) historyError(at, `date ${e.date} is before the line above (${events[i - 1].e.date})`);
  const k = `${e.kind}:${e.id}`;
  if (!ids[e.kind].has(e.id) && !((removedAfter.get(k) ?? -1) >= i)) historyError(at, `${k} is not on record and the log never removes it; run npm run history`);
});
if (historyFiles.length) console.log(`${events.length - historyErrors}/${events.length} change log events valid`);

// papers (scripts/papers.ts, docs/papers.md): each an arXiv id, each match a record on file with a
// grade and the sentence that names it. A paper whose record was removed fails here: drop the match.
const papersDir = join(root, "data", "papers");
const paperFiles = process.argv[2] ? [] : (() => {
  try {
    return readdirSync(papersDir).filter((f) => /^\d{4}-\d{2}\.yaml$/.test(f)).sort();
  } catch {
    return [];
  }
})();
const paperIds = { ...ids, part: partIds } as Record<string, Set<string>>;
let paperErrors = 0;
let paperCount = 0;
const seenPapers = new Set<string>();
for (const f of paperFiles) {
  const list = (parse(readFileSync(join(papersDir, f), "utf8")) ?? []) as { id: string; date: string; title: string; matches: { record: string; grade: string; quote: string }[] }[];
  for (const p of list) {
    paperCount++;
    const at = `data/papers/${f} ${p.id}`;
    const bad = (msg: string) => (paperErrors++, console.error(`✗ ${at}: ${msg}`));
    if (!/^\d{4}\.\d{4,5}$/.test(String(p.id))) bad("id is not a new-style arXiv id");
    if (seenPapers.has(p.id)) bad("listed twice");
    seenPapers.add(p.id);
    if (!String(p.date).startsWith(f.slice(0, 7))) bad(`date ${p.date} is not in ${f}`);
    if (!p.title) bad("no title");
    if (!p.matches?.length) bad("names no record");
    for (const m of p.matches ?? []) {
      const [kind, ...rest] = m.record.split(":");
      if (!paperIds[kind]?.has(rest.join(":"))) bad(`unknown record ${m.record}`);
      if (!["hardware", "simulation", "mention"].includes(m.grade)) bad(`grade "${m.grade}" for ${m.record}`);
      if (!m.quote) bad(`no quote for ${m.record}`);
    }
  }
}
if (paperFiles.length) console.log(`${paperCount - paperErrors}/${paperCount} papers valid`);

// the zh catalog (src/lib/i18n/zh.ts): a translation carries the same {placeholders} as its English key
// and no figure of its own, so a zh page can only show the figures the English page shows. The built
// pages are compared too, after the build (scripts/check-zh.ts).
let catalogErrors = 0;
const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(" ");
const figures = (s: string) => (s.replace(/\{\w+\}/g, "").match(/\d+(?:[.,]\d+)*/g) ?? []).sort().join(" ");
for (const [en, zh] of Object.entries(ZH)) {
  const why = holes(en) !== holes(zh) ? `placeholders differ (${holes(en) || "none"} → ${holes(zh) || "none"})` : figures(en) !== figures(zh) ? `figures differ (${figures(en) || "none"} → ${figures(zh) || "none"})` : null;
  if (why) {
    catalogErrors++;
    console.error(`src/lib/i18n/zh.ts: "${en}": ${why}`);
  }
}
console.log(`${Object.keys(ZH).length - catalogErrors}/${Object.keys(ZH).length} zh catalog entries valid`);

if (failures.length > 0 || files.length === 0 || vendorFailures > 0 || partFailures > 0 || robotFailures > 0 || handFailures > 0 || teleopFailures > 0 || driverFailures > 0 || graphFailures > 0 || historyErrors > 0 || paperErrors > 0 || catalogErrors > 0) process.exit(1);
