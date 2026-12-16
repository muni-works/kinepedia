// Papers that name the hardware on Kinepedia (docs/papers.md).
//
//   npm run papers                         harvest arXiv cs.RO since the newest paper on file (two
//                                          days of overlap), match, write data/papers/
//   npm run papers -- --days 90            the last 90 days instead
//   npm run papers -- --from 2026-09-16 --until 2026-12-15
//   npm run papers -- --cached             reuse cached harvest pages (while editing the matcher)
//   npm run papers -- --report r.md        a markdown report: counts, leads, samples to grade
//   npm run papers -- --sample s.tsv       every match as a row, for grading precision by hand
//   npm run papers -- --dry                match and report, write nothing under data/
//
// Source: arXiv's OAI-PMH interface (oaipmh.arxiv.org), format arXivRaw, set cs:cs:RO, which carries cross-lists
// into cs.RO too. It is arXiv's channel for harvesting metadata; its host has no robots.txt
// rule against it, unlike export.arxiv.org (the search API), whose robots.txt disallows all. Every
// request goes through the shared fetcher (its user agent, robots.txt, pacing) plus a 3 s gap,
// as arXiv's API terms ask. Metadata is CC0; we keep the id, title, first authors, date,
// categories and, per match, the one abstract sentence that names the record. We link out to
// arXiv for the rest and never republish abstracts.
//
// Matching never creates a record. Hardware named in a paper that isn't on file goes to
// data/papers/leads.yaml for a person.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { parse, stringify } from "yaml";
// @ts-expect-error plain JS module
import { get, blockedHosts } from "./fetch/fetcher.mjs";

const root = join(dirname(new URL(import.meta.url).pathname), "..");
const OUT = join(root, "data/papers");
const OAI = "https://oaipmh.arxiv.org/oai";
const SET = "cs:cs:RO";
const GAP_MS = 3000;

const { values: args } = parseArgs({
  options: {
    days: { type: "string" },
    from: { type: "string" },
    until: { type: "string" },
    cached: { type: "boolean", default: false },
    report: { type: "string" },
    sample: { type: "string" },
    dry: { type: "boolean", default: false },
  },
});

// ---------- harvest ----------

export type Raw = { id: string; created: string; title: string; authors: string[]; categories: string[]; abstract: string; comments?: string; doi?: string; journal?: string };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const unxml = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
const tag = (xml: string, name: string) => {
  const m = xml.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`));
  return m ? unxml(m[1]) : undefined;
};

const parseRecords = (xml: string): Raw[] =>
  [...xml.matchAll(/<record>([\s\S]*?)<\/record>/g)].flatMap(([, rec]) => {
    if (/<header status="deleted"/.test(rec)) return [];
    const id = tag(rec, "id");
    // arXivRaw lists every version with its date; a paper is dated by its first. (The plain arXiv
    // format's <created> can be a later version's date: a 2011 paper showed up as 2026.)
    const v1 = rec.match(/<version version="v1">\s*<date>([^<]+)<\/date>/)?.[1];
    const created = v1 ? new Date(v1).toISOString().slice(0, 10) : undefined;
    const title = tag(rec, "title");
    const abstract = tag(rec, "abstract");
    if (!id || !created || !title || !abstract) return [];
    // one string in arXivRaw: "A. One, B. Two and C. Three", sometimes with "(1) (2)" affiliations
    const authors = (tag(rec, "authors") ?? "")
      .replace(/\s*\([^)]*\)/g, "")
      .split(/\s*,\s*(?:and\s+)?|\s+and\s+/)
      .map((a) => a.trim())
      .filter(Boolean);
    return [{ id, created, title, authors, categories: (tag(rec, "categories") ?? "").split(" ").filter(Boolean), abstract, comments: tag(rec, "comments"), doi: tag(rec, "doi"), journal: tag(rec, "journal-ref") }];
  });

/** every cs.RO record whose metadata changed between from and until, by OAI datestamp */
const harvest = async (from: string, until: string): Promise<Raw[]> => {
  const out: Raw[] = [];
  let url = `${OAI}?verb=ListRecords&metadataPrefix=arXivRaw&set=${encodeURIComponent(SET)}&from=${from}&until=${until}`;
  for (let page = 1; ; page++) {
    const res = await get(url, { maxAge: args.cached ? Infinity : 0 });
    if (!res.ok) throw new Error(`harvest: ${res.status} ${res.skipped ?? ""} at page ${page} (${url})`);
    const recs = parseRecords(res.body);
    out.push(...recs);
    const token = res.body.match(/<resumptionToken[^>]*>([^<]+)<\/resumptionToken>/)?.[1];
    process.stderr.write(`page ${page}: ${recs.length} records${res.cached ? " (cached)" : ""}\n`);
    if (!token) break;
    url = `${OAI}?verb=ListRecords&resumptionToken=${encodeURIComponent(unxml(token))}`;
    if (!res.cached) await sleep(GAP_MS);
  }
  return out;
};

// ---------- the lexicon, from the records ----------

type Kind = "robot" | "actuator" | "hand" | "driver" | "teleop" | "part";
type Rec = { key: string; kind: Kind; id: string; vendor: string; model: string; variant?: string | null; aliases: string[] };

const yamlUnder = (dir: string): string[] =>
  existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? yamlUnder(join(dir, e.name)) : e.name.endsWith(".yaml") ? [join(dir, e.name)] : [])) : [];

const SHORT_SRC = readFileSync(join(root, "src/lib/data.ts"), "utf8");
const SHORT = Object.fromEntries([...SHORT_SRC.matchAll(/^\s+"([^"]+)": "([^"]+)",$/gm)].map(([, k, v]) => [k, v]));
/** as src/lib/data.ts shortVendor */
const shortVendor = (name: string) => SHORT[name] ?? name.replace(/\s*[(（][^)）]*[)）]$/, "").replace(/\s+Robotics$/i, "");

const config = parse(readFileSync(join(root, "scripts/papers/config.yaml"), "utf8")) as {
  aliases: Record<string, string[]>;
  bare: string[];
  never_bare: string[];
  skip_parts: string[];
  makers: string[];
  exclude: string[];
};

const records: Rec[] = [];
for (const [kind, dir] of [
  ["robot", "robots"],
  ["actuator", "actuators"],
  ["hand", "hands"],
  ["driver", "drivers"],
  ["teleop", "teleop"],
] as const)
  for (const f of yamlUnder(join(root, "data", dir))) {
    const d = parse(readFileSync(f, "utf8"));
    records.push({ key: `${kind}:${d.id}`, kind, id: d.id, vendor: d.vendor, model: String(d.model), variant: d.variant, aliases: d.aliases ?? [] });
  }
for (const f of yamlUnder(join(root, "data/parts"))) {
  const d = parse(readFileSync(f, "utf8"));
  if (d.generic || !d.maker || config.skip_parts.includes(d.kind)) continue;
  records.push({ key: `part:${d.id}`, kind: "part", id: d.id, vendor: d.maker, model: String(d.name), aliases: d.aliases ?? [] });
}
const byKey = new Map(records.map((r) => [r.key, r]));
for (const k of [...Object.keys(config.aliases), ...config.bare, ...config.never_bare]) if (!byKey.has(k)) console.warn(`config: no record ${k}`);

const norm = (s: string) => s.toLowerCase().replace(/\+/g, " plus").replace(/[^a-z0-9]+/g, " ").trim();
/** a family: records of one maker sharing a model name, told apart only by variant */
const familyOf = (r: Rec) => `${r.kind}:${norm(shortVendor(r.vendor))}|${norm(r.model)}`;
const families = new Map<string, Rec[]>();
for (const r of records) families.set(familyOf(r), [...(families.get(familyOf(r)) ?? []), r]);
/** bare model → how many families use it */
const bareCount = new Map<string, number>();
for (const fam of families.values()) bareCount.set(norm(fam[0].model), (bareCount.get(norm(fam[0].model)) ?? 0) + 1);

const words = new Set(existsSync("/usr/share/dict/words") ? readFileSync("/usr/share/dict/words", "utf8").split("\n").map((w) => w.toLowerCase()) : []);

/** vendor names as they appear in prose: "Unitree Robotics" → Unitree Robotics, Unitree */
const vendorNames = (v: string) => {
  const base = v.replace(/\s*[(（][^)）]*[)）]$/, "");
  const short = shortVendor(v);
  const stripped = base.replace(/\s+(Robotics|Robot|Technology|Technologies|Inc\.?|Co\.?,? Ltd\.?|AI|Intelligence|Dynamics)$/i, "");
  const names = [...new Set([base, short, stripped].filter((s) => s.length >= 3))];
  // a short maker name ("1X") is kept whole: never an empty list, which would match anything
  return names.length ? names : [base];
};

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/[\s-]+/g, "[\\s-]?");
// a name ends where a word ends, and not before "-2" (H1-2 is another robot than H1) unless the
// rest is a DoF count ("G1-29DoF")
const END = "(?![\\w/])(?!\\.\\d)(?!\\s[A-Z0-9](?![\\w.]))(?!-(?!\\d+\\s?-?DoF)\\w)";
const START = "(?<![\\w/-])";

type Rule = { needle: string; re: RegExp; fam: string; how: "full" | "alias" | "bare"; needVendor?: RegExp; variantRe?: Map<string, RegExp> };
const rules: Rule[] = [];
for (const [fam, recs] of families) {
  const r0 = recs[0];
  const vnames = vendorNames(r0.vendor);
  const vre = new RegExp(`${START}(${vnames.map(esc).join("|")})(?![\\w])`, "i");
  const model = r0.model;
  // a cheap test before the regexes: the longest run of letters and digits in the model name
  const needle = (model.toLowerCase().match(/[a-z0-9]+/g) ?? [""]).sort((a, b) => b.length - a.length)[0];
  // variant names, to narrow a family when the text says which: "Go2 Pro", "Allegro Hand V4"
  const variantRe = new Map<string, RegExp>();
  for (const r of recs) if (r.variant) variantRe.set(r.key, new RegExp(`${START}${esc(model)}[\\s-]?${esc(String(r.variant))}${END}`, "i"));
  const full = vnames.map((v) => `${esc(v)}(?:'s)?[\\s-]+${esc(model)}`);
  rules.push({ needle, re: new RegExp(`${START}(?:${full.join("|")})${END}`, "i"), fam, how: "full", variantRe });
  const aliases = [...new Set(recs.flatMap((r) => [...r.aliases.filter((a) => a.length >= 5 && !/[()]/.test(a)), ...(config.aliases[r.key] ?? [])]))];
  if (aliases.length) rules.push({ needle: "", re: new RegExp(`${START}(?:${aliases.map(esc).join("|")})${END}`, "i"), fam, how: "alias", variantRe });
  // the bare model: only when no other family shares it, and either listed in config.bare or
  // the vendor is named somewhere in the same abstract. Case as the record writes it.
  if (recs.some((r) => config.never_bare.includes(r.key))) continue;
  if ((bareCount.get(norm(model)) ?? 0) > 1 && !recs.some((r) => config.bare.includes(r.key))) continue;
  if (model.replace(/[\s-]/g, "").length < 4 && !recs.some((r) => config.bare.includes(r.key))) continue;
  const listed = recs.some((r) => config.bare.includes(r.key));
  const plainWord = words.has(model.toLowerCase());
  if (!listed && plainWord && r0.kind !== "robot") continue;
  // a name that is its own brand needs no maker beside it: six characters or more, with a digit
  // or a second word, and a word no dictionary has ("Jetson AGX Orin", "RealSense D435i"); not
  // "Series 1" or "Gemini 2", which are words and a number
  const tokens = model.split(/[\s-]+/);
  const branded = model.length >= 6 && (/\d/.test(model) || tokens.length > 1) && tokens.some((t) => /[a-z]/i.test(t) && !words.has(t.toLowerCase()) && !/^\d/.test(t) && t.length >= 3);
  rules.push({ needle, re: new RegExp(`${START}${esc(model)}${END}`), fam, how: "bare", needVendor: listed || branded ? undefined : vre, variantRe });
}

// ---------- matching ----------

export type Grade = "hardware" | "simulation" | "mention";
type Match = { key: string; grade: Grade; how: Rule["how"]; quote: string; variant_stated: boolean };

const sentences = (text: string) => text.split(/(?<=[.!?])\s+(?=[A-Z(\d$\\])/);
/** each sentence with where it starts in the text */
const spansOf = (text: string) => {
  const out: { s: string; at: number }[] = [];
  let at = 0;
  for (const s of sentences(text)) {
    at = text.indexOf(s, at);
    out.push({ s, at });
    at += s.length;
  }
  return out;
};

// What the sentence naming the record says about it. Read only the one sentence: the grade must
// stand on the quote we print beside it.
const HW = new RegExp(
  [
    "real[- ]world",
    "real[- ]robot",
    "real[- ]hardware",
    "(?:a|an|the|our|two|both) real\\b(?![- ]time)",
    "physical",
    "hardware",
    "deploy(?:ed|ing|ment|s)?",
    "on[- ]?board",
    "in the real",
    "experiments? (?:on|with|using)",
    "conducted (?:on|with|using)",
    "validat\\w+",
    "verif(?:y|ied|ies) \\w+ (?:on|with)",
    "tested",
    "trials?",
    "rollouts?",
    "demonstrat\\w+ (?:\\w+ ){0,2}(?:on|with|using)",
    "we (?:use|employ|build on|adopt)",
    "platform",
    "zero[- ]shot",
    "sim-?to-?real",
    "teleoperat\\w+",
    "collected (?:on|with|using)",
    "equipped with",
    "mounted on",
    "integrat\\w+",
    "combin\\w+",
    "runs? (?:on|at|onboard)",
    "running on",
    "implemented on",
    "laps?",
    "outdoors?",
    "perform(?:s|ed|ing)?",
    "operat(?:e|es|ed|ing)",
    "controlling",
    "evaluat\\w+ (?:\\S+ ){0,4}on",
    "measur\\w+ (?:\\S+ ){0,4}on",
    "indoors?",
  ].join("|"),
  "i",
);
const HW_RE = new RegExp(`\\b(?:${HW.source})\\b`, "i");
// simulators, and the benchmarks that are simulated: a result "on LIBERO" is a simulated one
const SIM = /\b(simulat\w*|MuJoCo|Isaac\s?(?:Gym|Sim|Lab)|in sim\b|virtual|digital twin|PyBullet|Gazebo|emulated|LIBERO(?:-\w+)?|RoboTwin|SimplerEnv|SIMPLE|RoboCasa\d*|ManiSkill\d*|CALVIN|Meta-?World|BEHAVIOR|Habitat|VLN-CE|RMBench|RoboMME|HumanoidArena|BiGym|RLBench|physics-based)\b/i;
const REAL = /\b(real[- ]world|real[- ]robot|physical|hardware|deploy\w*|(?:a|an|the|our) real\b(?![- ]time))/i;

/** sentence: where the record is named; at: the name's offset in it */
const grade = (sentence: string, at: number): Grade => {
  const before = sentence.slice(Math.max(0, at - 40), at);
  const after = sentence.slice(at, at + 80);
  // "a simulated Unitree G1", "the Go2 in simulation": the simulation is about this record
  const simHere = (/simulat\w*\s+(?:\S+\s+){0,3}$/i.test(before) && !/simulat\w*,? and (?:on|with|using)\s/i.test(before)) || /emulated\s+(?:\S+\s+){0,2}$/i.test(before) || /^\S+(?:\s+\S+){0,4}\s+in (?:simulation|MuJoCo|Isaac)/i.test(after);
  if (simHere && !REAL.test(sentence)) return "simulation";
  if (HW_RE.test(sentence)) return SIM.test(sentence) && !REAL.test(sentence) && simHere ? "simulation" : "hardware";
  // "On a Boston Dynamics Spot, EARN doubles ...", "Using a Spot with four cameras, we ..."
  if (/^(?:on|using|with) (?:(?:a|an|the|our)\s+)?(?:\S+\s+){0,3}$/i.test(sentence.slice(0, at)) && !SIM.test(sentence)) return "hardware";
  // a number measured on a computer: "16 Hz on an NVIDIA Jetson Orin", "25 ms on a Jetson Orin NX"
  if (/\d.*\bon (?:an? |the )?(?:NVIDIA |embedded |onboard )?$/i.test(before) && !simHere) return "hardware";
  if (SIM.test(sentence)) return "simulation";
  return "mention";
};

const RANK = { hardware: 2, simulation: 1, mention: 0 } as const;
const matchPaper = (p: Raw): Match[] => {
  const text = `${p.title}. ${p.abstract}`;
  const sents = spansOf(text);
  const lower = text.toLowerCase();
  // every place each rule names something, as [start, end) in the text
  const hits: { rule: Rule; start: number; end: number }[] = [];
  for (const rule of rules) {
    if (rule.needle && !lower.includes(rule.needle)) continue;
    if (rule.needVendor && !rule.needVendor.test(text)) continue;
    for (const m of text.matchAll(new RegExp(rule.re.source, rule.re.flags.replace("g", "") + "g"))) hits.push({ rule, start: m.index!, end: m.index! + m[0].length });
  }
  const out = config.exclude.flatMap((x) => [...text.matchAll(new RegExp(x, "gi"))].map((m) => [m.index!, m.index! + m[0].length]));
  // where two names overlap, the one that runs further wins: "Jetson Orin NX" is the NX's, not
  // also the plain Jetson Orin's; "NVIDIA Jetson Orin AGX" is the AGX's
  const beats = (o: (typeof hits)[number], h: (typeof hits)[number]) =>
    o.rule.fam !== h.rule.fam && o.start < h.end && h.start < o.end && (o.end > h.end || (o.end === h.end && o.start < h.start));
  const kept = hits.filter((h) => !hits.some((o) => beats(o, h)) && !out.some(([a, b]) => a <= h.start && b >= h.end));
  const found = new Map<string, Match>();
  for (const h of kept) {
    const fam = families.get(h.rule.fam)!;
    const sent = [...sents].reverse().find((x) => x.at <= h.start) ?? { s: text, at: 0 };
    // narrow to the variants the text names; else every record of the family, variant not stated
    const named = fam.filter((r) => h.rule.variantRe?.get(r.key)?.test(text));
    const targets = named.length ? named : fam;
    const g = grade(sent.s, h.start - sent.at);
    const howRank = { full: 2, alias: 1, bare: 0 };
    for (const r of targets) {
      const prev = found.get(r.key);
      if (!prev || RANK[g] > RANK[prev.grade] || (RANK[g] === RANK[prev.grade] && howRank[h.rule.how] > howRank[prev.how]))
        found.set(r.key, { key: r.key, grade: g, how: h.rule.how, quote: sent.s.trim(), variant_stated: named.length > 0 || (fam.length === 1 && !r.variant) });
    }
  }
  return [...found.values()];
};

// ---------- discovery: named hardware with no record ----------

const MAKERS = [...new Set([...config.makers, ...records.filter((r) => r.kind !== "part").flatMap((r) => vendorNames(r.vendor))])].sort((a, b) => b.length - a.length);
const makerRe = new RegExp(`${START}(${MAKERS.map(esc).join("|")})(?:'s)?[\\s-]+((?:[A-Z][\\w+.]*-?\\d[\\w+.-]*|[A-Z]{2,}[\\w-]*\\d*|[A-Z][a-z]+[\\s-]\\d[\\w-]*)(?:[\\s-](?:Pro|Plus|Max|Ultra|EDU|Mini|Lite|\\d+[\\w-]*))?)`, "g");
// a model-number name just before a hardware noun: "the GR-2 humanoid", "a UR5e arm"
const nounRe = /(?<![\w-])((?:[A-Z][A-Za-z]*-?\d+[A-Za-z0-9.-]*)|(?:[A-Z]{2,}\d*[A-Za-z]*))[\s-](humanoid|quadruped|robot dog|robotic arm|robot arm|manipulator|dexterous hand|robotic hand|gripper|exoskeleton)s?\b/g;
const NOT_HW = new Set(["LLM", "VLM", "VLA", "RL", "IL", "AI", "MPC", "DoF", "DOF", "3D", "2D", "6D", "RGB", "RGBD", "RGB-D", "LiDAR", "IMU", "GPU", "CPU", "API", "ROS", "ROS2", "SLAM", "UAV", "UGV", "AGV", "EMG", "EEG", "HRI", "PPO", "SAC", "CNN", "MLP", "GNN", "MDP", "POMDP", "SE", "SO", "TCP", "FSM", "QP", "WBC", "IK", "FK", "CoM", "ZMP", "PD", "PID", "DRL", "GAN", "VAE", "VR", "AR", "XR", "HMD", "US", "EU", "UK", "NASA", "MIT", "CMU", "ETH", "UAVs", "VLAs", "LLMs", "VLMs"]);

type Lead = { name: string; how: "maker" | "noun"; paper: string; quote: string };
const leadsOf = (p: Raw, matched: Match[]): Lead[] => {
  const text = `${p.title}. ${p.abstract}`;
  const sents = sentences(text);
  const covered = (s: string) => rules.some((r) => (!r.needle || s.toLowerCase().includes(r.needle)) && r.re.test(s) && (!r.needVendor || r.needVendor.test(text)));
  const out: Lead[] = [];
  for (const m of text.matchAll(makerRe)) {
    const name = `${m[1]} ${m[2]}`.replace(/[.,;:]+$/, "");
    if (covered(name) || NOT_HW.has(m[2])) continue;
    out.push({ name, how: "maker", paper: p.id, quote: sents.find((s) => s.includes(m[0])) ?? "" });
  }
  for (const m of text.matchAll(nounRe)) {
    // a bare name some record already has ("G1": Unitree's or Galbot's?) is not new hardware
    if (NOT_HW.has(m[1]) || bareCount.has(norm(m[1])) || covered(m[1]) || /^\d/.test(m[1])) continue;
    out.push({ name: m[1], how: "noun", paper: p.id, quote: sents.find((s) => s.includes(m[0])) ?? "" });
  }
  void matched;
  return out;
};

// ---------- what goes on file ----------

export type Paper = {
  id: string;
  date: string;
  title: string;
  authors: string[];
  more_authors?: number;
  categories: string[];
  doi?: string;
  venue?: string;
  matches: { record: string; grade: Grade; quote: string; variant_stated?: false }[];
};

const MAX_AUTHORS = 3;
const toPaper = (p: Raw, ms: Match[]): Paper => ({
  id: p.id,
  date: p.created,
  title: p.title,
  authors: p.authors.slice(0, MAX_AUTHORS),
  ...(p.authors.length > MAX_AUTHORS ? { more_authors: p.authors.length - MAX_AUTHORS } : {}),
  categories: p.categories,
  ...(p.doi ? { doi: p.doi } : {}),
  ...(p.journal ? { venue: p.journal } : {}),
  matches: ms
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((m) => ({ record: m.key, grade: m.grade, quote: m.quote, ...(m.variant_stated ? {} : { variant_stated: false as const }) })),
});

const monthFile = (month: string) => join(OUT, `${month}.yaml`);
const readMonth = (month: string): Paper[] => (existsSync(monthFile(month)) ? (parse(readFileSync(monthFile(month), "utf8")) ?? []) : []);
const onFile = () => (existsSync(OUT) ? readdirSync(OUT).filter((f) => /^\d{4}-\d{2}\.yaml$/.test(f)).sort() : []);

const day = (d: Date) => d.toISOString().slice(0, 10);
const today = day(new Date());
const window = (): [string, string] => {
  const until = args.until ?? today;
  if (args.from) return [args.from, until];
  if (args.days) return [day(new Date(Date.parse(until) - Number(args.days) * 864e5)), until];
  // since the newest paper on file, with two days of overlap, so a missed run heals itself
  const files = onFile();
  const newest = files.length ? readMonth(files.at(-1)!.slice(0, 7)).reduce((m, p) => (p.date > m ? p.date : m), "") : "";
  if (!newest) return [day(new Date(Date.parse(until) - 7 * 864e5)), until];
  return [day(new Date(Date.parse(newest) - 2 * 864e5)), until];
};

// ---------- run ----------

const [from, until] = window();
process.stderr.write(`harvesting ${SET} ${from} → ${until}\n`);
const raw = await harvest(from, until);
// a paper is dated by its first version; an old paper revised in the window is skipped
const fresh = [...new Map(raw.filter((p) => p.created >= from && p.created <= until).map((p) => [p.id, p])).values()];
process.stderr.write(`${raw.length} records, ${fresh.length} first posted in the window\n`);

const results = fresh.map((p) => ({ p, ms: matchPaper(p) }));
const hits = results.filter((r) => r.ms.length);
const leads = results.flatMap((r) => leadsOf(r.p, r.ms));

if (!args.dry) {
  mkdirSync(OUT, { recursive: true });
  const byMonth = new Map<string, Paper[]>();
  for (const { p, ms } of hits) byMonth.set(p.created.slice(0, 7), [...(byMonth.get(p.created.slice(0, 7)) ?? []), toPaper(p, ms)]);
  for (const [month, list] of byMonth) {
    const keep = readMonth(month).filter((p) => !list.some((q) => q.id === p.id));
    const all = [...keep, ...list].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    writeFileSync(monthFile(month), `# Papers on arXiv (cs.RO and cross-lists) that name hardware on Kinepedia. Written by\n# scripts/papers.ts (docs/papers.md); edit a match's grade by hand if the script got it wrong.\n${stringify(all, { lineWidth: 0 })}`);
  }
  // leads: merged with what's on file; a person sets status (new, added, ignore)
  const leadFile = join(OUT, "leads.yaml");
  type LeadRow = { name: string; status: "new" | "added" | "ignore"; papers: string[]; quote: string };
  const prev: LeadRow[] = existsSync(leadFile) ? (parse(readFileSync(leadFile, "utf8")) ?? []) : [];
  // one row per name, case aside ("Unitree GO1" is "Unitree Go1")
  const rows = new Map(prev.map((l) => [l.name.toLowerCase(), l]));
  for (const l of leads) {
    const row = rows.get(l.name.toLowerCase()) ?? { name: l.name, status: "new" as const, papers: [], quote: l.quote };
    if (!row.papers.includes(l.paper)) row.papers.push(l.paper);
    rows.set(l.name.toLowerCase(), row);
  }
  const sorted = [...rows.values()].sort((a, b) => b.papers.length - a.papers.length || a.name.localeCompare(b.name));
  writeFileSync(leadFile, `# Hardware named in papers that has no record (scripts/papers.ts). Never turned into records by a\n# script: a person reads the paper and sets status to added (a record now exists) or ignore.\n${stringify(sorted, { lineWidth: 0 })}`);
}

// ---------- report and grading sheet ----------

const count = <T,>(xs: T[], f: (x: T) => string) => {
  const m = new Map<string, number>();
  for (const x of xs) m.set(f(x), (m.get(f(x)) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
};
const allMatches = hits.flatMap(({ p, ms }) => ms.map((m) => ({ p, m })));

if (args.sample) {
  const rows = ["paper\trecord\thow\tgrade\tvariant_stated\ttitle\tquote", ...allMatches.map(({ p, m }) => [p.id, m.key, m.how, m.grade, m.variant_stated, p.title, m.quote].join("\t"))];
  // and the papers with no match, to look for misses
  rows.push("", "unmatched\t\t\t\t\ttitle\tabstract", ...results.filter((r) => !r.ms.length).map(({ p }) => [p.id, "", "", "", "", p.title, p.abstract].join("\t")));
  writeFileSync(args.sample, rows.join("\n"));
}

const leadCounts = new Map<string, Set<string>>();
for (const l of leads) leadCounts.set(l.name, (leadCounts.get(l.name) ?? new Set()).add(l.paper));
const report = [
  `# Papers ${from} → ${until}`,
  "",
  `${fresh.length} cs.RO papers first posted in the window; ${hits.length} name a record (${allMatches.length} matches).`,
  "",
  "| grade | matches |",
  "|---|---|",
  ...count(allMatches, (x) => x.m.grade).map(([g, n]) => `| ${g} | ${n} |`),
  "",
  "| rule | matches |",
  "|---|---|",
  ...count(allMatches, (x) => x.m.how).map(([g, n]) => `| ${g} | ${n} |`),
  "",
  "## Records by papers",
  "",
  "| record | papers | hardware |",
  "|---|---|---|",
  ...count(allMatches, (x) => x.m.key)
    .slice(0, 60)
    .map(([k, n]) => `| ${k} | ${n} | ${allMatches.filter((x) => x.m.key === k && x.m.grade === "hardware").length} |`),
  "",
  "## Leads: named hardware with no record",
  "",
  "| name | papers |",
  "|---|---|",
  ...[...leadCounts.entries()]
    .sort((a, b) => b[1].size - a[1].size)
    .filter(([, s]) => s.size >= 2)
    .slice(0, 80)
    .map(([n, s]) => `| ${n} | ${s.size} |`),
  "",
  blockedHosts().length ? `Refused: ${JSON.stringify(blockedHosts())}` : "",
].join("\n");
if (args.report) writeFileSync(args.report, report);
else console.log(report);
