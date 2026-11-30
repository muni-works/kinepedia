// ONE-OFF SEED IMPORT. Maps raw research facts (research/raw/*.json) onto the actuator
// schema and REWRITES data/actuators/ from scratch.
//
// The YAML records are now the source of truth and are edited by hand, so this script
// refuses to run over existing records. To add importer output to the records, use
// research/apply.mjs, which merges in place. Kept for the record of how the seed was made.
//
// Run (only into an empty data/actuators/): node research/convert.mjs --seed
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { createRequire } from "node:module";

const repo = join(dirname(new URL(import.meta.url).pathname), "..");
const require = createRequire(join(repo, "package.json"));
const { stringify } = require("yaml");
const rawDir = join(dirname(new URL(import.meta.url).pathname), "raw");
const RETRIEVED = "2026-11-29";

const VENDOR = {
  RobStride: { slug: "robstride", cls: "integrated_rotary" },
  CubeMars: { slug: "cubemars", cls: "integrated_rotary" },
  ROBOTIS: { slug: "robotis", cls: "smart_servo" },
  MyActuator: { slug: "myactuator", cls: "integrated_rotary" },
  Damiao: { slug: "damiao", cls: "integrated_rotary" },
};
const IFACE = [[/can ?fd/i, "can_fd"], [/^can( bus)?$/i, "can"], [/ethercat/i, "ethercat"], [/^ttl$/i, "ttl"], [/uart/i, "uart"], [/rs-?485/i, "rs485"], [/pwm/i, "pwm"]];
const TRANS = ["planetary", "harmonic", "cycloidal", "spur", "direct"];

// [term regex, target, kind]. First match wins. target null = deliberately not stored.
const RULES = [
  [/protection level|ip rating/i, "attr:ip_rating"],
  [/torque density|weight ratio|torque value|efficiency improvement/i, null],
  [/insulation|storage|humidity|using temperature|temperature sensor|temperature rise|time constant|noise|packing|baud|basic.*load rating|dynamic load|static load|compressive|tensile|accuracy|flange|hole location|callout|protection|second value/i, undefined],
  [/back.?drive/i, "backdrive_torque_nm"],
  [/stall torque data/i, "stall_torque_nm"],
  [/estimated rated torque/i, "rated_torque_nm"],
  [/^(rated|nominal) (torque|load)(\s*\(cw\))?(\s*\(nm\))?$/i, "rated_torque_nm"],
  [/^peak (torque|load)(\s*\(nm\))?$/i, "peak_torque_nm"],
  [/^stall torque$/i, "stall_torque_nm"],
  [/no.?load (speed|rpm)/i, "no_load_speed_rpm"],
  [/^(rated|nominal) (load )?speed/i, "rated_speed_rpm"],
  [/voltage range/i, "voltage_range"],
  [/^(rated|input|nominal) voltage/i, "voltage"],
  [/no.?load\s*(input\s*)?current/i, "no_load_current_a"],
  [/stall (phase )?current/i, "stall_current_a"],
  [/^(rated|nominal).*current/i, "rated_current_a"],
  [/^(peak|max load).*current/i, "peak_current_a"],
  [/standby current/i, "standby_current_a"],
  [/^rated (output )?power/i, "rated_power_w"],
  [/torque constant|^kt\b/i, "torque_constant_nm_per_a"],
  [/^kv\b/i, "kv_rpm_per_v"],
  [/back.?emf|^ke\b/i, "back_emf_v_per_krpm"],
  [/resistance/i, "resistance_ohm"],
  [/inductance/i, "inductance_mh"],
  [/pole pairs/i, "pole_pairs"],
  [/^poles$/i, "poles"],
  [/(reduction|gear) ratio/i, "gear_ratio"],
  [/backlash/i, "backlash_arcmin"],
  [/inertia/i, "inertia_kg_m2"],
  [/^(motor |net )?weight|^mass$/i, "mass_g"],
  [/^size$|dimensions/i, "dims"],
  [/^outer diameter/i, "outer_diameter_mm"],
  [/^overall length|^height$/i, "length_mm"],
  [/hollow shaft|through hole/i, "through_hole_mm"],
  [/encoder (resolution|bits)|^resolution$/i, "encoder_counts_per_rev"],
  [/^radial load( limit| cr)?$/i, "max_radial_load_n"],
  [/^axial load( limit| c)?$/i, "max_axial_load_n"],
  [/temperature/i, "temp_range"],
  [/^(regular )?price$|^price \((sale|regular)\)$/i, "price"],
  [/^encoders?$|encoder type|position sensor/i, "attr:encoder"],
  [/^motor$/i, "attr:motor_type"],
  [/gear material/i, "attr:gear_material"],
  [/terminal interface|power connector|^interface$/i, "attr:connector"],
];

const UNIT = (u) => (u ?? "").replace(/\s+/g, "").replace(/[．·]/g, ".").toLowerCase();
// canonical-unit conversion per target key; returns factor or null if unit not understood
const convert = (key, unit) => {
  const u = UNIT(unit);
  const table = {
    _nm: [[/^(n\.?m|nm)?$/, 1]],
    _rpm: [[/^(rpm|rev\/min|r\/min)?$/, 1]],
    _v: [[/^v?$/, 1]],
    _a: [[/^(a|apk|arms|adc|a\(rms\)|a\(peak\))?$/, 1], [/^ma$/, 1e-3]],
    _w: [[/^w?$/, 1]],
    torque_constant_nm_per_a: [[/^(n\.?m|nm)\/a/, 1]],
    kv_rpm_per_v: [[/^(rpm\/v)?$/, 1]],
    back_emf_v_per_krpm: [[/\/krpm$/, 1]],
    resistance_ohm: [[/^(ω|ohm)$/, 1], [/^m(ω|ohm)$/, 1e-3]],
    inductance_mh: [[/^mh$/, 1], [/^(uh|μh|µh)$/, 1e-3]],
    backlash_arcmin: [[/^arcmin(utes)?$/, 1], [/^(deg|°|degree)$/, 60], [/^arcsec$/, 1 / 60]],
    inertia_kg_m2: [[/^kg\.?m(²|\^2|2)$/, 1], [/^kg\.?cm(²|\^2|2)$/, 1e-4], [/^g\.?cm(²|\^2|2)$/, 1e-7]],
    mass_g: [[/^g$/, 1], [/^kg$/, 1000]],
    _mm: [[/^mm$/, 1]],
    _n: [[/^n$/, 1], [/^kn$/, 1000]],
    encoder_counts_per_rev: [[/^(pulse\/rev|cpr|counts|steps)$/, 1], [/^bit$/, "pow2"]],
    _plain: [[/^(:1)?$/, 1]],
  };
  const rows = table[key] ?? (key.endsWith("_nm") ? table._nm : key.endsWith("_rpm") ? table._rpm : key.endsWith("_v") ? table._v : key.endsWith("_a") ? table._a : key.endsWith("_w") ? table._w : key.endsWith("_mm") ? table._mm : key.endsWith("_n") ? table._n : table._plain);
  const hit = rows.find(([re]) => re.test(u));
  return hit ? hit[1] : null;
};

const round = (n) => Number(n.toPrecision(10));
const nums = (v) => (String(v).replace(/(\d),(\d{3})/g, "$1$2").match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const BOILER = /;?\s*(column '[^']*';?\s*)?transcribed (by eye )?from [^;]*?image '?[^;']*'? ?embedded in the (product )?page( \(not HTML text\)| \(https?:[^)]*\))/i;
const FETCHED = /;?\s*HTML text on product page \(read via text-extracting fetch\)/i;

const unmapped = {};
const bump = (vendor, why, f) => {
  const k = `${vendor}\t${why}\t${f.vendor_term}\t${f.unit ?? ""}`;
  unmapped[k] = (unmapped[k] ?? 0) + 1;
};

const build = (vendorName, a) => {
  const v = VENDOR[vendorName];
  const dm = vendorName === "Damiao" ? a.model.match(/^(\S+)(?: (V[\d.]+))?$/) : null;
  const sku = vendorName === "MyActuator" ? a.variant.split(" / ")[0] : dm ? dm[1] : a.model;
  const variant = vendorName === "MyActuator" ? null : dm ? (dm[2] ?? null) : (a.variant?.replace(/ \(.*$/, "") ?? null);
  const id = `${v.slug}/${slugify(dm ? a.model : sku)}`;

  // sources keyed by hostname
  const sources = {};
  const byUrl = {};
  const sourceKey = (f) => {
    if (byUrl[f.url]) return byUrl[f.url];
    const host = new URL(f.url).hostname.replace(/^www\./, "").replace(/[^a-z0-9]+/g, "_");
    let key = host;
    for (let i = 2; sources[key]; i++) key = `${host}_${i}`;
    sources[key] = { url: f.url, type: f.source_type === "reseller" ? "reseller" : "vendor", retrieved: RETRIEVED };
    return (byUrl[f.url] = key);
  };

  const specs = {};
  const attributes = {};
  const prices = [];
  const seen = new Set();

  const push = (key, value, f, extra = {}) => {
    const cond = (f.conditions ?? "").trim();
    const image = BOILER.test(cond);
    const text = cond.replace(BOILER, "").replace(FETCHED, "").replace(/^;\s*|;\s*$/g, "").trim();
    const src = sourceKey(f);
    if (image) sources[src].extraction = "image";
    const conditions = {};
    const volt = text.match(/(?:at|=)\s*(\d+(?:\.\d+)?)\s*V\b/i) ?? text.match(/(\d+(?:\.\d+)?)\s*V version/i);
    if (extra.side) conditions.side = extra.side;
    if (volt && !/voltage/.test(key)) conditions.voltage_v = Number(volt[1]);
    const amp = text.match(/(?:,|current)\s*(\d+(?:\.\d+)?)\s*A(rms)?\b/);
    if (amp && /torque/.test(key)) conditions.current_a = Number(amp[1]);
    const rpm = text.match(/at (\d+(?:\.\d+)?)\s*rpm/i);
    if (rpm) conditions.speed_rpm = Number(rpm[1]);
    const dur = text.match(/stall time (\d+(?:\.\d+)?)\s*s\b/i);
    if (dur) conditions.duration_s = Number(dur[1]);
    const tol = text.match(/±\s*\d+(\.\d+)?\s*(%|g)?/);
    const claim = { value: round(value), kind: "claimed", source: src, vendor_term: f.vendor_term };
    if (f.unit) claim.stated_unit = f.unit;
    if (tol) claim.tolerance = tol[0].replace(/\s+/g, " ");
    if (Object.keys(conditions).length) claim.conditions = conditions;
    claim.quote = f.quote;
    const note = [extra.note, text].filter(Boolean).join("; ");
    if (note) claim.note = note;
    const sig = JSON.stringify([key, claim.value, src, claim.conditions, claim.vendor_term]);
    if (seen.has(sig)) return;
    seen.add(sig);
    (specs[key] ??= []).push(claim);
  };

  for (const f of a.facts) {
    if (!f.url || !f.quote) { bump(vendorName, "no url/quote", f); continue; }
    // the RH-17 datasheet covers brake (B) and no-brake (N) SKUs; this record is the N one
    if (/variant B \(with brake\)|E-B-D drawing/.test(f.conditions ?? "")) { bump(vendorName, "other SKU (brake variant)", f); continue; }
    const german = f.vendor_term.match(/^(?:Abtriebs|Phasen)\S*\s*\((.+)\)$/);
    const side = /^Abtriebs/.test(f.vendor_term) ? "output" : undefined;
    const term = (german ? german[1].replace(/^output /, "") : f.vendor_term.split(" / ")[0]).trim();
    const rule = RULES.find(([re]) => re.test(term));
    if (!rule) { bump(vendorName, "no rule", f); continue; }
    const target = rule[1];
    if (target === null) continue; // derived metric, computed at build time instead
    if (target === undefined) { bump(vendorName, "out of scope v0", f); continue; }

    if (target.startsWith("attr:")) {
      const key = target.slice(5);
      const value = Array.isArray(f.value) ? f.value.join(", ") : String(f.value);
      if (/^[-\/]$/.test(value.trim())) continue; // vendor's "not fitted" cell
      const src = sourceKey(f);
      const cond = (f.conditions ?? "").trim();
      if (BOILER.test(cond)) sources[src].extraction = "image";
      const note = cond.replace(BOILER, "").replace(/^;\s*|;\s*$/g, "").trim();
      const claim = { value, kind: "claimed", source: src, quote: f.quote };
      if (note) claim.note = note;
      (attributes[key] ??= []).push(claim);
      continue;
    }
    if (target === "price") {
      const n = nums(f.value);
      if (n.length !== 1 || !/^[A-Z]{3}$/.test(f.unit ?? "")) { bump(vendorName, "price unparsed", f); continue; }
      const price = { amount: n[0], currency: f.unit, source: sourceKey(f), quote: f.quote };
      if (f.conditions) price.note = f.conditions;
      prices.push(price);
      continue;
    }

    const n = nums(f.value);
    const stated = typeof f.value === "number" ? undefined : `stated as "${f.value}"`;
    if (n.length === 0) { bump(vendorName, "non-numeric", f); continue; }

    if (target === "voltage_range" || target === "temp_range") {
      const range = Array.isArray(f.value) && f.value.length === 2 ? [null, ...f.value] : String(f.value).match(/(-?\d+(?:\.\d+)?)\s*(?:-|~|–|to)\s*\+?(-?\d+(?:\.\d+)?)/);
      if (!range) { bump(vendorName, "range unparsed", f); continue; }
      const [lo, hi] = target === "voltage_range" ? ["voltage_min_v", "voltage_max_v"] : ["operating_temp_min_c", "operating_temp_max_c"];
      push(lo, Number(range[1]), f, { note: stated, side });
      push(hi, Number(range[2]), f, { note: stated, side });
      continue;
    }
    if (target === "voltage") {
      if (n.length !== 1) { bump(vendorName, "multi-value", f); continue; }
      const c = f.conditions ?? "";
      const key = /minimum/i.test(c) ? "voltage_min_v" : /maximum/i.test(c) ? "voltage_max_v" : "nominal_voltage_v";
      push(key, n[0], f, { note: stated, side });
      continue;
    }
    if (target === "dims") {
      if (UNIT(f.unit) !== "mm") { bump(vendorName, "dims unit", f); continue; }
      const keys = n.length === 3 ? ["width_mm", "height_mm", "length_mm"] : n.length === 2 ? ["outer_diameter_mm", "length_mm"] : null;
      if (!keys) { bump(vendorName, "dims unparsed", f); continue; }
      keys.forEach((k, i) => push(k, n[i], f, { note: `stated as "${f.value}"` }));
      continue;
    }

    // gear ratio like "9:1" / "10:01" -> first number
    const value = target === "gear_ratio" ? n[0] : n.length === 1 ? n[0] : null;
    if (value === null) { bump(vendorName, "multi-value", f); continue; }
    const factor = convert(target, f.unit);
    if (factor === null) { bump(vendorName, `unit? -> ${target}`, f); continue; }
    push(target, factor === "pow2" ? 2 ** value : value * factor, f, { note: stated, side });
  }

  const interfaces = [...new Set((a.protocols ?? []).map((p) => IFACE.find(([re]) => re.test(p))?.[1]).filter(Boolean))];
  const trans = TRANS.includes(a.transmission_type) ? a.transmission_type : "unknown";

  // back the transmission type with the vendor's own statement when one was captured
  const transFact = a.facts.find((f) => /^transmission/i.test(f.vendor_term) && f.url && f.quote);
  const transmission = { type: trans };
  if (transFact && trans !== "unknown") Object.assign(transmission, { source: sourceKey(transFact), quote: transFact.quote });

  // drop sources that ended up unused
  const used = new Set([...Object.values(specs).flat(), ...Object.values(attributes).flat(), ...prices, transmission].map((c) => c.source));
  for (const k of Object.keys(sources)) if (!used.has(k)) delete sources[k];

  const doc = {
    schema_version: 0,
    id,
    vendor: vendorName,
    model: sku,
    variant,
    class: v.cls,
    transmission,
    interfaces,
    sources,
    specs,
    ...(Object.keys(attributes).length ? { attributes } : {}),
    ...(prices.length ? { prices } : {}),
    ...(a.notes ? { notes: a.notes } : {}),
  };
  return { id, doc, counts: { raw: a.facts.length, claims: Object.values(specs).flat().length + Object.values(attributes).flat().length + prices.length } };
};

// refuse to overwrite hand-edited records
const existing = existsSync(join(repo, "data", "actuators")) && readdirSync(join(repo, "data", "actuators")).length > 0;
if (existing || !process.argv.includes("--seed")) {
  console.error("convert.mjs is the one-off seed import and would overwrite data/actuators/.");
  console.error("Use `node research/apply.mjs` to merge importer output into the existing records.");
  process.exit(1);
}

const cad = JSON.parse(readFileSync(join(rawDir, "..", "cad.json"), "utf8"));
const usedInFile = join(rawDir, "..", "used-in.json");
const usedIn = existsSync(usedInFile) ? JSON.parse(readFileSync(usedInFile, "utf8")) : {};
const pricesFile = join(rawDir, "..", "prices.json");
const retail = existsSync(pricesFile) ? JSON.parse(readFileSync(pricesFile, "utf8")) : {};

// verified retailer listings replace the prices captured with the specs
const applyRetail = (doc, listings) => {
  const keyFor = (url) => {
    const existing = Object.entries(doc.sources).find(([, s]) => s.url === url);
    if (existing) return existing[0];
    const base = new URL(url).hostname.replace(/^www\./, "").replace(/[^a-z0-9]+/g, "_");
    let k = base;
    for (let i = 2; doc.sources[k]; i++) k = `${base}_${i}`;
    return k;
  };
  const prices = listings.map((l) => {
    const k = keyFor(l.url);
    doc.sources[k] ??= { url: l.url, type: l.type, retrieved: RETRIEVED };
    const { url, type, ...rest } = l;
    return { ...rest, source: k };
  });
  // keep a spec-time price only when no verified listing comes from the same site
  // (e.g. robstride.com, which renders its prices client-side and can't be re-checked by script)
  const siteOf = (url) => new URL(url).hostname.replace(/^www\./, "");
  const retailSites = new Set(listings.map((l) => siteOf(l.url)));
  const kept = (doc.prices ?? []).filter((p) => !retailSites.has(siteOf(doc.sources[p.source].url)));
  const old = new Set((doc.prices ?? []).filter((p) => !kept.includes(p)).map((p) => p.source));
  doc.prices = [...kept, ...prices];
  const used = new Set(
    [...Object.values(doc.specs).flat(), ...Object.values(doc.attributes ?? {}).flat(), ...prices, doc.transmission].map((c) => c?.source),
  );
  for (const k of old) if (!used.has(k)) delete doc.sources[k];
};

for (const file of readdirSync(rawDir).filter((f) => f.endsWith(".json"))) {
  const raw = JSON.parse(readFileSync(join(rawDir, file), "utf8"));
  for (const a of raw.actuators) {
    const { id, doc, counts } = build(raw.vendor, a);
    if (retail[id]) applyRetail(doc, retail[id]);
    if (cad[id] || usedIn[id]) {
      const { notes, ...rest } = doc;
      Object.keys(doc).forEach((k) => delete doc[k]);
      Object.assign(
        doc,
        rest,
        cad[id] ? { cad: cad[id].map((c) => ({ ...c, retrieved: RETRIEVED })) } : {},
        usedIn[id] ? { used_in: usedIn[id] } : {},
        notes ? { notes } : {},
      );
    }
    const out = join(repo, "data", "actuators", `${id}.yaml`);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, stringify(doc, { lineWidth: 0 }));
    console.log(`${id}\traw=${counts.raw}\tstored=${counts.claims}\tspecs=${Object.keys(doc.specs).length}`);
  }
}
console.log("\n-- not stored --");
for (const [k, c] of Object.entries(unmapped).sort()) console.log(`${c}\t${k}`);
