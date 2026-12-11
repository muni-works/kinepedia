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
// the seed was read on 2026-11-29; a --new batch is read today
const RETRIEVED = process.argv.includes("--new") ? new Date().toISOString().slice(0, 10) : "2026-11-29";

const VENDOR = {
  RobStride: { slug: "robstride", cls: "integrated_rotary" },
  CubeMars: { slug: "cubemars", cls: "integrated_rotary" },
  ROBOTIS: { slug: "robotis", cls: "smart_servo" },
  MyActuator: { slug: "myactuator", cls: "integrated_rotary" },
  Damiao: { slug: "damiao", cls: "integrated_rotary" },
  Feetech: { slug: "feetech", cls: "smart_servo" },
  Petoi: { slug: "petoi", cls: "smart_servo" },
};
// vendors not listed above get a slug from their name and count as integrated actuators
const vendorInfo = (name) => VENDOR[name] ?? { slug: name.toLowerCase().replace(/robotics?$/i, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), cls: "integrated_rotary" };
const NO_VARIANT = new Set(["HEBI Robotics", "Encos"]);
const IFACE = [[/can ?fd/i, "can_fd"], [/^can( bus)?$/i, "can"], [/ethercat/i, "ethercat"], [/\bttl\b/i, "ttl"], [/uart/i, "uart"], [/rs-?485/i, "rs485"], [/pwm/i, "pwm"]];
const TRANS = ["planetary", "harmonic", "cycloidal", "spur", "direct"];

// [term regex, target, kind]. First match wins. target null = deliberately not stored.
const RULES = [
  [/protection level|protection grade|ip rating/i, "attr:ip_rating"],
  // interfaces come from the record's protocol list
  [/^communication( mode)?$|^protocol type$/i, null],
  // Westwood labels motor Kv as a speed constant
  [/speed constant.*kv/i, "kv_rpm_per_v"],
  // third batch (Unitree, mjbots, Westwood). Liquid-cooled figures are a different build; website labels
  // Westwood swapped on one page; "instant peak" needs a >200 A supply
  [/\blc\b|liquid|\[website label\]|instant peak|warranty|overheat|control (frequency|period|rate)|commutation|^model$|connection|data connector|housing|actuator type|peak power|operation environment|angle resolution|^rated torque \(air\/lc\)/i, undefined],
  [/^(peak|stall) torque \(?\d+(\.\d+)?\s*s(ec)?\)?$|^stall torque \d+(\.\d+)?\s*sec$/i, "timed_torque"],
  [/^peak torque \((prose|graph caption)\)$|^max(imum)? (\(stall\) |instantaneous )?torque( \((hero|prose)\))?$/i, "peak_torque_nm"],
  [/^torque - indefinite$/i, "rated_torque_nm"],
  [/^torque - \d+\s*s$/i, "peak_torque_nm"],
  [/^max(imum)? \(no-load\) speed|^max(imum)? (joint rotate |rotational )?speed/i, "no_load_speed_rpm"],
  [/^max(imum)? (phase |line )?current$/i, "peak_current_a"],
  [/^(supply|working|input) voltage|^voltage input$/i, "voltage"],
  [/^gear reduction$/i, "gear_ratio"],
  [/^size \(|^size mm$/i, "dims"],
  // fourth batch (more RobStride, Damiao, CubeMars, MyActuator)
  [/^rated power v$|^price \(range\)$|motor constant|slots|winding|driving way|drive method|dielectric|certification|wiring mode|^e$|control (interface|modes)|tuning interface|encoder number|number of encoders?|continuous power|^can connector$|^can & power interface$|communication/i, undefined],
  [/^supported range$/i, "voltage_range"],
  [/undervoltage, min supply/i, "voltage_min_v"],
  [/^maximum operating voltage$/i, "voltage_max_v"],
  [/^length \(installation drawing\)$/i, "length_mm"],
  [/^sale price$/i, "price"],
  [/^price \(/i, "price"],
  // 2026-12-10 coverage round (reseller tables for Damiao and Steadywin)
  [/^approximate weight$/i, "mass_g"],
  // ROBOTIS: the e-Manual's "(Recommended : 12.0 [V])" is the nominal voltage, as on the seed records
  [/^recommended voltage$/i, "nominal_voltage_v"],
  // HEBI X-Series datasheet; Petoi servo table
  [/^cont\.? torque$/i, "rated_torque_nm"],
  [/^hollow bore$/i, "through_hole_mm"],
  [/^operating voltage$/i, "voltage_range"],
  [/^idle current$/i, "standby_current_a"],
  // ZeroErr eRob tables (Harmonic Drive-style labels with the unit in brackets). The repeated
  // start/stop peak is the peak torque; the momentary limit and average-load limit have no field
  [/^peak torque for start and stop\s*(\(nm\))?$/i, "peak_torque_nm"],
  [/^permissible max/i, undefined],
  [/^max(imum|\.)? ?output rotational speed\s*(\(rpm\))?$/i, "no_load_speed_rpm"],
  [/^power input voltage\s*(\(v\))?$/i, "voltage"],
  [/^hollow bore diameter$/i, "through_hole_mm"],
  [/^(outer diameter|od) ?[×x*] ?length(, without brake)?\s*(\(mm\))?$/i, "dims"],
  [/^total mass, without brake\s*(\(kg\))?$/i, "mass_g"],
  [/^weight\s*\(kg\)$/i, "mass_g"],
  [/^diameter [x×] height$/i, "dims"],
  [/^rated output speed$/i, "rated_speed_rpm"],
  [/^maximum radial load$/i, "max_radial_load_n"],
  [/^maximum axial load$/i, "max_axial_load_n"],
  // second batch (Feetech, HEBI, Steadywin, Encos): skip what has no field or would be misread.
  // speed constants here are output-side, not motor Kv; bus current and input power aren't the rated figures
  [/without driver|bending moment|cross-moment|bus current|speed constant|input power|^power( output)?$|axial and radial|spring stiffness|efficiency|gear type|^case$|bearing|connector wire|horn|id range|limit angle|running degree|neutral|rocker|^feedback$|communication speed|brake|separate encoder|second encoder|double encoder/i, undefined],
  [/^max(imum)?\.? bus voltage/i, "voltage_max_v"],
  [/^max\.? ?speed|^peak speed/i, "no_load_speed_rpm"],
  [/^peak stall torque$/i, "stall_torque_nm"],
  [/^rated (stall|rotational) torque/i, "rated_torque_nm"],
  [/current.*no.?load/i, "no_load_current_a"],
  [/^gear rate$/i, "gear_ratio"],
  [/^max\.? ?radial load|^radial load rating/i, "max_radial_load_n"],
  [/^max\.? ?axial load|^axial load rating/i, "max_axial_load_n"],
  [/^size with driver$|^motor (size|dimensions)$/i, "dims"],
  [/^diameter$/i, "outer_diameter_mm"],
  [/^thickness/i, "length_mm"],
  [/hole diameter/i, "through_hole_mm"],
  [/resolution of the encoder/i, "encoder_counts_per_rev"],
  [/^output encoder$/i, "attr:encoder"],
  [/torque density|weight ratio|torque value|efficiency improvement/i, null],
  [/insulation|storage|humidity|using temperature|temperature sensor|temperature rise|time constant|noise|packing|baud|basic.*load rating|dynamic load|static load|compressive|tensile|accuracy|flange|hole location|callout|protection|second value/i, undefined],
  [/back.?driv/i, "backdrive_torque_nm"],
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
    _nm: [[/^(n[.-]?m|nm)?$/, 1], [/^kgf?[.*]?cm$/, 0.0980665]],
    // hobby-servo speed: seconds per 60° of travel -> rpm = 10 / t
    _rpm: [[/^(rpm|rev\/min|r\/min)?$/, 1], [/^(s|sec)\/60(deg|°)$/, "per60"], [/^rad\/s$/, 60 / (2 * Math.PI)], [/^deg\/s$/, 1 / 6]],
    _v: [[/^v?(dc)?$/, 1]],
    _a: [[/^(a|apk|arms|adc|a\(rms\)|a\(peak\))?$/, 1], [/^ma$/, 1e-3]],
    _w: [[/^w?$/, 1]],
    torque_constant_nm_per_a: [[/^(n\.?m|nm)\/a/, 1]],
    kv_rpm_per_v: [[/^(rpm\/v)?$/, 1]],
    back_emf_v_per_krpm: [[/\/krpm$/, 1]],
    resistance_ohm: [[/^(ω|ohm)$/, 1], [/^m(ω|ohm)$/, 1e-3]],
    inductance_mh: [[/^mh$/, 1], [/^(uh|μh|µh)$/, 1e-3]],
    backlash_arcmin: [[/^arcmin(utes)?$/, 1], [/^(deg|°|degree)$/, 60], [/^arcsec$/, 1 / 60]],
    inertia_kg_m2: [[/^kg\.?m(²|\^2|2)$/, 1], [/^kg\.?cm(²|\^2|2)$/, 1e-4], [/^g\.?cm(²|\^2|2)$/, 1e-7], [/^kg\.?mm(²|\^2|2)$/, 1e-6], [/^g\.?mm(²|\^2|2)$/, 1e-9]],
    mass_g: [[/^g$/, 1], [/^kg$/, 1000]],
    _mm: [[/^mm$/, 1]],
    _n: [[/^n$/, 1], [/^kn$/, 1000]],
    encoder_counts_per_rev: [[/^(pulse\/rev|cpr|counts|steps)$/, 1], [/^bit$/, "pow2"]],
    _plain: [[/^(:1|ratio|pairs|polepairs|poles|count)?$/, 1]],
  };
  const rows = table[key] ?? (key.endsWith("_nm") ? table._nm : key.endsWith("_rpm") ? table._rpm : key.endsWith("_v") ? table._v : key.endsWith("_a") ? table._a : key.endsWith("_w") ? table._w : key.endsWith("_mm") ? table._mm : key.endsWith("_n") ? table._n : table._plain);
  const hit = rows.find(([re]) => re.test(u));
  return hit ? hit[1] : null;
};

const round = (n) => Number(n.toPrecision(10));
const nums = (v) => (String(v).replace(/(\d),(\d{3})/g, "$1$2").match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
const slugify = (s) => s.toLowerCase().replace(/\+/g, "-plus").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const BOILER = /;?\s*(column '[^']*';?\s*)?transcribed (by eye )?from [^;]*?image '?[^;']*'? ?embedded in the (product )?page( \(not HTML text\)| \(https?:[^)]*\))/i;
// later research batches phrase it differently; the note text is kept, only the source is tagged
const IMAGE = /transcri\w* (by eye )?from [^;]*image/i;
const FETCHED = /;?\s*HTML text on product page \(read via text-extracting fetch\)/i;

const unmapped = {};
const bump = (vendor, why, f) => {
  const k = `${vendor}\t${why}\t${f.vendor_term}\t${f.unit ?? ""}`;
  unmapped[k] = (unmapped[k] ?? 0) + 1;
};

const build = (vendorName, a) => {
  const v = vendorInfo(vendorName);
  const dm = vendorName === "Damiao" ? a.model.match(/^(\S+)(?: (V[\d.]+))?$/) : null;
  const sku = vendorName === "MyActuator" ? (/^(RMD|EPS)-/.test(a.model) ? a.model : (a.variant ?? a.model).split(" / ")[0]) : dm ? dm[1] : a.model;
  // HEBI and Encos "variants" in the research are researcher notes, not product variants
  const variant = vendorName === "MyActuator" || NO_VARIANT.has(vendorName) ? null : dm ? (dm[2] ?? a.variant ?? null) : (a.variant?.replace(/ \(.*$/, "") ?? null);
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
    const image = BOILER.test(cond) || IMAGE.test(cond);
    const text = cond.replace(BOILER, "").replace(FETCHED, "").replace(/^;\s*|;\s*$/g, "").trim();
    const src = sourceKey(f);
    if (image) sources[src].extraction = "image";
    const conditions = {};
    const volt = text.match(/(?:at|=)\s*(\d+(?:\.\d+)?)\s*V\b/i) ?? text.match(/(\d+(?:\.\d+)?)\s*V version/i);
    if (extra.side) conditions.side = extra.side;
    if (volt && !/voltage/.test(key)) conditions.voltage_v = Number(volt[1]);
    const amp = text.match(/(?:,|current)\s*(\d+(?:\.\d+)?)\s*A(rms)?\b/);
    if (amp && /torque/.test(key)) conditions.current_a = Number(amp[1]);
    const rpm = text.match(/at (\d+(?:\.\d+)?)\s*rpm/i) ?? f.vendor_term.match(/\((\d+(?:\.\d+)?)\s*rpm\)/i);
    if (rpm) conditions.speed_rpm = Number(rpm[1]);
    const dur = text.match(/stall time (\d+(?:\.\d+)?)\s*s\b/i) ?? (/torque/.test(key) ? f.vendor_term.match(/(\d+(?:\.\d+)?)\s*s(?:ec)?\b/i) : null);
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
    // bilingual labels like "额定扭矩(Rated torque)": match on the English in the last parentheses
    const english = /[一-鿿]/.test(f.vendor_term) ? f.vendor_term.match(/\(([^()]*[a-z][^()]*)\)?\s*$/i) : null;
    const term = (german ? german[1].replace(/^output /, "") : english ? english[1] : f.vendor_term.split(" / ")[0]).trim();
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
      if (BOILER.test(cond) || IMAGE.test(cond)) sources[src].extraction = "image";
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
    if (target === "voltage" && n.length === 2 && /\d\s*(-|~|–|to)\s*\d/.test(String(f.value))) {
      push("voltage_min_v", n[0], f, { note: stated, side });
      // "24-48V": the dash is a range, not a minus sign
      push("voltage_max_v", Math.abs(n[1]), f, { note: stated, side });
      continue;
    }
    if (target === "timed_torque") {
      const key = /^stall/i.test(term) ? "stall_torque_nm" : "peak_torque_nm";
      if (n.length !== 1 || convert(key, f.unit) !== 1) { bump(vendorName, "timed torque unparsed", f); continue; }
      push(key, n[0], f, { note: stated, side });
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
    const converted = factor === "pow2" ? 2 ** value : factor === "per60" ? 10 / value : value * factor;
    push(target, converted, f, { note: stated, side });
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

// Two modes:
//   --seed            the original one-off import; refuses if data/actuators/ has records
//   --new <files...>  add NEW records from raw research files; never touches an existing file
const newIdx = process.argv.indexOf("--new");
const newFiles = newIdx >= 0 ? process.argv.slice(newIdx + 1) : null;
const existing = existsSync(join(repo, "data", "actuators")) && readdirSync(join(repo, "data", "actuators")).length > 0;
if (!newFiles && (existing || !process.argv.includes("--seed"))) {
  console.error("convert.mjs would overwrite data/actuators/.");
  console.error("Add new records with `node research/convert.mjs --new research/raw-new/<file>.json`,");
  console.error("or merge importer output into existing records with `node research/apply.mjs`.");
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

const inputs = newFiles
  ? newFiles.flatMap((f) => [JSON.parse(readFileSync(f, "utf8"))].flat())
  : readdirSync(rawDir)
      .filter((f) => f.endsWith(".json"))
      .map((f) => JSON.parse(readFileSync(join(rawDir, f), "utf8")));
// "Encos (南京因克斯智能科技有限公司)" -> "Encos"; the legal name belongs in the vendor record
for (const raw of inputs) raw.vendor = raw.vendor.replace(/\s*\([^)]*[一-鿿][^)]*\)/, "");
// a model listed more than once (e.g. 7.4 V and 12 V versions) gets its variant in the file name
const modelCount = {};
for (const raw of inputs) for (const a of raw.actuators) modelCount[`${raw.vendor}|${a.model}`] = (modelCount[`${raw.vendor}|${a.model}`] ?? 0) + 1;
for (const raw of inputs) {
  for (const a of raw.actuators) {
    const built = build(raw.vendor, a);
    const { doc, counts } = built;
    let id = built.id;
    if (newFiles && a.variant && modelCount[`${raw.vendor}|${a.model}`] > 1) {
      id = `${id}-${slugify(a.variant)}`;
      doc.id = id;
    }
    if (newFiles && existsSync(join(repo, "data", "actuators", `${id}.yaml`))) {
      console.log(`${id}\tskipped: record exists (edit it by hand or with apply.mjs)`);
      continue;
    }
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
