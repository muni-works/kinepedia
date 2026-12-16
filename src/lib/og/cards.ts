// What each page's link-preview card says, keyed by the page's address. Built from the same data
// and the same preview builders the pages and hover cards use (lib/card), so a card never shows a
// number the page doesn't. A page with no entry here (the 404 page) borrows the home page's card.
import { createHash } from "node:crypto";
import { SITE } from "../site";
import { robots, TYPE_LABEL, AVAILABILITY_LABEL } from "../robots";
import { teleop, teleopPic, fullName, TELEOP_TYPE, STATUS_LABEL as TELEOP_STATUS } from "../teleop";
import { actuators, vendors, parts, vendorSlug, shortVendor } from "../data";
import { PART_KINDS, robotsOf as partRobots, guidePlain } from "../parts";
import { allPreviews } from "../card";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { robotPic, actuatorPic, partPic, handPic, driverPic, onWhite, type Pic } from "../pics";
import { tagsOf } from "../tags";
import { GUIDES, GUIDE_CATEGORIES } from "../guides";
import { published, intro } from "../topics";
import { TERMS, TERM_TOPICS } from "../glossary";
import { DISCLOSURE } from "../affiliate";
import { AI_PAGE } from "../ai";
import { hands, handName, handModel, HAND_KIND_LABEL } from "../hands";
import { drivers, driverName, driverModel, DRIVER_KIND_LABEL } from "../drivers";
import { robotHref, actuatorHref, handHref, driverHref, vendorHref, partHref, partsHref, guideHref, termHref, topicHref, ogHref, teleopHref, TELEOP, SUPPLIERS, supplierHref } from "../routes";
import { suppliers, graphCounts } from "../suppliers";
import { papers, recordOf, plainTitle, paperHref } from "../papers";
import { vsPairs, vsSummary, vsHref, shortPair } from "../vs";

export type Card = {
  /** the page's address */
  path: string;
  /** where the page sits, after the wordmark: "robots", "learn / glossary" */
  kicker: string;
  /** a line above the title: the maker, the kind of thing */
  eyebrow?: string;
  title: string;
  lede?: string;
  /** set the title in the serif, for reading pages (guides, terms, about) */
  serif?: boolean;
  formula?: string;
  /** up to four, as the page's own preview card has them; empty ones are left out */
  specs?: { k: string; v: string; u: string }[];
  /** one picture, on the right */
  pic?: Pic | null;
  /** or up to six, in a grid on the right */
  mosaic?: Pic[];
  /** the picture panel's ground, when it isn't the paper */
  mediaGround?: string;
  /** how many sources the record cites, shown in the corner */
  sources?: number;
  /** what the picture shows, for og:image:alt */
  alt: string;
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const dot = (...xs: (string | undefined | null | false)[]) => xs.filter(Boolean).join(" · ");
const some = <T>(xs: (T | null | undefined)[], n = 6) => xs.filter((x): x is T => !!x).slice(0, n);
const englishName = (name: string) => name.replace(/\s*[(（][^)）]*[)）]$/, "");
/** the first sentence or two, short enough for a card */
const lead = (s: string, max = 190) => {
  const plain = guidePlain(s).replace(/\s+/g, " ").trim();
  if (plain.length <= max) return plain;
  const cut = plain.slice(0, max);
  const stop = cut.lastIndexOf(". ");
  return stop > 60 ? cut.slice(0, stop + 1) : `${cut.slice(0, cut.lastIndexOf(" "))}…`;
};

/** robots with a photo: humanoids, then quadrupeds, then the rest; one per maker before any second */
const RANK: Record<string, number> = { humanoid: 0, quadruped: 1 };
const robotPics = (n = 6) => {
  // clean white-ground shots before scenes, so a grid reads calm
  const score = (r: (typeof robots)[number]) => (RANK[r.record!.type] ?? 2) * 2 + (onWhite(robotPic(r.slug)!) ? 0 : 1);
  const ranked = robots.filter((r) => robotPic(r.slug)).sort((x, y) => score(x) - score(y));
  const seen = new Set<string>();
  const first = ranked.filter((r) => !seen.has(r.record!.vendor) && seen.add(r.record!.vendor));
  return some([...first, ...ranked.filter((r) => !first.includes(r))].map((r) => robotPic(r.slug)), n);
};
const actuatorPics = (list = actuators, n = 6) => {
  // one per vendor first, so a grid isn't six of one maker's family
  const seen = new Set<string>();
  const first = list.filter((a) => actuatorPic(a.id) && !seen.has(vendorSlug(a)) && seen.add(vendorSlug(a)));
  const rest = list.filter((a) => actuatorPic(a.id) && !first.includes(a));
  return some([...first, ...rest].map((a) => actuatorPic(a.id)), n);
};
const partPics = (list: typeof parts, n = 6) => some([...list.filter((p) => p.photo?.kind !== "logo"), ...list.filter((p) => p.photo?.kind === "logo")].map(partPic), n);
/** the picture of whatever page an address points at, for guides that list the pages they explain */
const picOfPath = (path: string): Pic | null => {
  const r = robots.find((x) => robotHref(x.slug) === path);
  if (r) return robotPic(r.slug);
  const a = actuators.find((x) => actuatorHref(x.id) === path);
  if (a) return actuatorPic(a.id);
  const p = parts.find((x) => partHref(x.id) === path);
  if (p) return partPic(p);
  const k = PART_KINDS.find((x) => partsHref(x.kind) === path);
  if (k) return partPics(parts.filter((x) => x.kind === k.kind), 1)[0] ?? null;
  return null;
};

/** the card fonts are Plex's Latin and Greek: a name's CJK form (in brackets, or standing alone)
 *  is left to the page, so the card shows no blank where a glyph is missing */
const CJK = /[\u3000-\u303f\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af\uff00-\uffef]/;
const strip = (s: string) => s.replace(/\s*[(（][^)）]*[)）]/g, (m) => (CJK.test(m) ? "" : m)).replace(new RegExp(`\\s*${CJK.source}+`, "g"), "").trim();
const latin = (c: Card): Card => ({ ...c, title: strip(c.title), eyebrow: c.eyebrow && strip(c.eyebrow), lede: c.lede && strip(c.lede), alt: strip(c.alt) });

const build = (): Map<string, Card> => {
  const previews = allPreviews();
  const cards: Card[] = [];
  const counts = `${robots.length} robots, ${actuators.length} actuators and ${parts.length} parts, with a source for every value.`;

  // ---------- front page and tables ----------
  const home = [...robotPics(4), ...actuatorPics(actuators, 2)];
  cards.push({ path: "/", kicker: "an open database", serif: true, title: "What robots are made of.", lede: counts, mosaic: home, alt: "Robots and actuators on record at Kinepedia" });
  cards.push({
    path: "/robots/",
    kicker: "robots",
    title: "Robots, with the parts they're built from",
    lede: `${robots.length} robots, from humanoids on sale to research legs and arms: price, size, joints and actuators, each with its source.`,
    mosaic: robotPics(),
    alt: "Robots on record at Kinepedia",
  });
  cards.push({
    path: "/actuators/",
    kicker: "actuators",
    title: "Robotic actuators, compared",
    lede: `${actuators.length} actuators from ${new Set(actuators.map(vendorSlug)).size} vendors: torque, speed, mass and price, normalized, with a source for every value.`,
    mosaic: actuatorPics(),
    alt: "Actuators on record at Kinepedia",
  });
  cards.push({
    path: "/vendors/",
    kicker: "vendors",
    title: "The makers of robots and their actuators",
    lede: `${vendors.length} vendors, with where they are, when they started and what they make.`,
    mosaic: [...robotPics(3), ...actuatorPics(actuators, 3)],
    alt: "Products from vendors on record at Kinepedia",
  });
  cards.push({
    path: SUPPLIERS,
    kicker: "suppliers",
    title: "Who supplies the robots",
    lede: `${suppliers().length} companies named in ${graphCounts().named} robots' supply chains, by how many robots they reach, each line sourced and graded.`,
    mosaic: robotPics(4),
    alt: "Robots whose suppliers are on record at Kinepedia",
  });
  for (const x of suppliers()) {
    const names = [...new Set(x.supplies.map((y) => y.robotName))];
    cards.push({
      path: supplierHref(x.slug),
      kicker: "suppliers",
      eyebrow: "Supplier",
      title: x.name,
      lede: `Supplies the ${names.join(", ")}.`,
      specs: [
        { k: "Robots", v: String(x.robots.length), u: "" },
        { k: "Sourced lines", v: String(x.supplies.length), u: "" },
      ],
      alt: "",
    });
  }
  cards.push({
    path: "/papers/",
    kicker: "papers",
    title: "Robot hardware in research papers",
    lede: "New arXiv robotics papers each day, matched to the robots, hands and parts they use, with what each paper says it did with them.",
    mosaic: robotPics(4),
    alt: "Robots named in research papers",
  });
  // the card fonts have no Greek: "Kin-Π" → "Kin-Pi" on the card (the page keeps the letter)
  const GREEK: Record<string, string> = { Π: "Pi", π: "pi", Ψ: "Psi", ψ: "psi", ζ: "zeta", λ: "lambda", α: "alpha", β: "beta", μ: "mu", Δ: "Delta", δ: "delta", σ: "sigma", Σ: "Sigma", θ: "theta", φ: "phi", Φ: "Phi", ω: "omega", Ω: "Omega", ε: "epsilon", ρ: "rho", τ: "tau" };
  const latinGreek = (t: string) => t.replace(/[\u0370-\u03ff]/g, (c) => GREEK[c] ?? c);
  for (const p of papers) {
    const named = p.matches.filter((m) => recordOf(m.record));
    if (!named.length) continue;
    const used = named.filter((m) => m.grade === "hardware");
    const list = (used.length ? used : named).map((m) => recordOf(m.record)!.name);
    const robot = named.map((m) => m.record).find((k) => k.startsWith("robot:"));
    const slug = robot ? robot.slice(6).replace("/", "-") : null;
    cards.push({
      path: paperHref(p.id),
      kicker: "papers",
      eyebrow: `arXiv ${p.id} · ${p.date.slice(0, 4)}`,
      title: latinGreek(plainTitle(p.title)),
      lede: `${used.length ? "Runs on" : "Names"} the ${list.join(", ")}.`,
      pic: slug ? robotPic(slug) : null,
      alt: "",
    });
  }
  for (const k of PART_KINDS) {
    const list = parts.filter((p) => p.kind === k.kind);
    cards.push({ path: partsHref(k.kind), kicker: k.kind, title: `${k.title} in robots`, lede: lead(k.lede, 170), mosaic: partPics(list), alt: `${k.title} on record at Kinepedia` });
  }
  cards.push({ path: "/compare/", kicker: "compare", title: "Compare actuators side by side", lede: "Torque, speed, mass, price and every sourced spec, in one table.", mosaic: actuatorPics(actuators, 4), alt: "Actuators to compare" });
  cards.push({ path: "/compare/robots/", kicker: "compare", title: "Compare robots side by side", lede: "Price, height, mass, joints, payload, run time and every sourced spec, in one table.", mosaic: robotPics(4), alt: "Robots to compare" });
  cards.push({ path: "/build/", kicker: "build", title: "Price a robot's parts", lede: "Pick joints, actuators, drivers, hands, a computer and sensors, and add up their sourced prices. A parts bill, not a robot's cost.", mosaic: actuatorPics(actuators.filter((a) => a.prices?.length), 4), alt: "Actuators to build a robot from" });
  cards.push({ path: "/changes/", kicker: "changes", title: "Every change to the records, dated", lede: "Each spec, price, availability and source change, with what the value was before.", alt: "" });
  cards.push({ path: "/learn/", kicker: "learn", serif: true, title: "Learn how robots are built", lede: "What a robot is made of, how to choose one, and how to choose its parts, from the records on this site.", alt: "" });
  cards.push({ path: "/learn/glossary/", kicker: "learn / glossary", serif: true, title: "Glossary", lede: `${TERMS.length} terms for robots and their parts, from back-drivability to torque density, in a sentence each.`, alt: "" });
  cards.push({ path: "/about/", kicker: "about", serif: true, title: `About ${SITE.name}`, lede: "What is on record here, where each value comes from, and how to ask for a fix or for something that is missing.", alt: "" });
  cards.push({ path: DISCLOSURE, kicker: "about", serif: true, title: "Affiliate links", lede: `How ${SITE.name} makes money from buy links, and what that never changes.`, alt: "" });
  cards.push({ path: AI_PAGE, kicker: "about", serif: true, title: `${SITE.name} for AI assistants`, lede: "Connect the MCP server, or read llms.txt and the JSON every record has, and cite the source of each value.", alt: "" });

  // ---------- guides, terms and lists ----------
  const cat = new Map(GUIDE_CATEGORIES.map((c) => [c.key, c.title]));
  for (const g of GUIDES) {
    const pics = some((g.about ?? []).map(picOfPath), 4);
    cards.push({ path: guideHref(g.slug), kicker: "learn", eyebrow: cat.get(g.category), serif: true, title: g.title, lede: lead(g.description, 150), mosaic: pics.length >= 2 ? pics : undefined, alt: pics.length >= 2 ? `Parts and robots the guide covers` : "" });
  }
  const topic = new Map(TERM_TOPICS.map((t) => [t.key, t.title]));
  for (const t of TERMS) {
    cards.push({ path: termHref(t.slug), kicker: "learn / glossary", eyebrow: topic.get(t.topic), serif: true, title: t.term, formula: t.formula, lede: lead(t.text, t.formula ? 140 : 200), alt: "" });
  }
  for (const t of published) {
    const items = actuators.filter(t.match);
    cards.push({ path: topicHref(t.slug), kicker: "actuators", title: t.title, lede: intro(t, items), mosaic: actuatorPics(items), alt: `${t.title} on record at Kinepedia` });
  }

  // ---------- records ----------
  for (const v of vendors) {
    const p = previews[vendorHref(v.slug)];
    const theirRobots = robots.filter((r) => r.vendor === v.slug);
    const theirActuators = actuators.filter((a) => vendorSlug(a) === v.slug);
    const theirTeleop = teleop.filter((t) => t.id.split("/")[0] === v.slug);
    const pics = some([...theirRobots.map((r) => robotPic(r.slug)), ...theirActuators.map((a) => actuatorPic(a.id)), ...theirTeleop.map(teleopPic)], 6);
    cards.push({
      path: vendorHref(v.slug),
      kicker: "vendors",
      eyebrow: dot(theirRobots.length ? "Robot maker" : null, theirActuators.length ? "Actuator maker" : null, theirTeleop.length ? "Teleop maker" : null) || "Vendor",
      title: englishName(v.name),
      // "Atlanta, United States" is too long for a phone-sized card
      specs: p?.specs.map((x) => ({ ...x, v: x.v.replace(/United States$/, "US").replace(/United Kingdom$/, "UK") })),
      mosaic: pics.length >= 2 ? pics : undefined,
      pic: pics.length === 1 ? pics[0] : undefined,
      alt: pics.length ? `Products by ${englishName(v.name)}` : "",
    });
  }
  for (const r of robots) {
    const rec = r.record!;
    const p = previews[robotHref(r.slug)];
    const pic = robotPic(r.slug);
    cards.push({
      path: robotHref(r.slug),
      kicker: "robots",
      eyebrow: cap(dot(TYPE_LABEL[rec.type] ?? rec.type, AVAILABILITY_LABEL[rec.availability.status])),
      title: p?.title ?? r.name,
      sources: Object.keys(rec.sources ?? {}).length,
      specs: p?.specs,
      pic,
      alt: pic ? `${shortVendor(rec.vendor)} ${r.name}` : "",
    });
  }
  cards.push({
    path: "/hands/",
    kicker: "hands",
    title: "Hands and grippers",
    lede: `${hands.length} robot hands and grippers: fingers, actuated and total joints, force, mass, price and the robots they fit, each with its source.`,
    mosaic: some(hands.map((h) => handPic(h.id))),
    alt: "Hands and grippers on record at Kinepedia",
  });
  cards.push({ path: "/compare/hands/", kicker: "compare", title: "Compare hands and grippers", lede: "Price, joints, fingertip and grip force, mass and every sourced spec, in one table.", mosaic: some(hands.map((h) => handPic(h.id)), 4), alt: "Hands to compare" });
  for (const h of hands) {
    const p = previews[handHref(h.id)];
    const pic = handPic(h.id);
    const full = p?.title ?? handName(h);
    cards.push({
      path: handHref(h.id),
      kicker: `hands / ${h.id.split("/")[0]}`,
      ...(full.length > 22 ? { eyebrow: dot(shortVendor(h.vendor), HAND_KIND_LABEL[h.kind]), title: handModel(h) } : { eyebrow: cap(dot(HAND_KIND_LABEL[h.kind], AVAILABILITY_LABEL[h.availability.status])), title: full }),
      sources: Object.keys(h.sources).length,
      specs: p?.specs,
      pic,
      alt: pic ? handName(h) : "",
    });
  }
  cards.push({
    path: "/drivers/",
    kicker: "drivers",
    title: "Motor drivers",
    lede: `${drivers.length} motor drivers, from open-source FOC boards to industrial servo drives: voltage, current, buses, control loops, price and the actuators and robots they run, each with its source.`,
    mosaic: some(drivers.map((d) => driverPic(d.id))),
    alt: "Motor drivers on record at Kinepedia",
  });
  cards.push({ path: "/compare/drivers/", kicker: "compare", title: "Compare motor drivers", lede: "Price, voltage, continuous and peak current, buses, loop rates and every sourced spec, in one table.", mosaic: some(drivers.map((d) => driverPic(d.id)), 4), alt: "Motor drivers to compare" });
  for (const d of drivers) {
    const p = previews[driverHref(d.id)];
    const pic = driverPic(d.id);
    const full = p?.title ?? driverName(d);
    cards.push({
      path: driverHref(d.id),
      kicker: `drivers / ${d.id.split("/")[0]}`,
      ...(full.length > 22 ? { eyebrow: dot(shortVendor(d.vendor), DRIVER_KIND_LABEL[d.kind]), title: driverModel(d) } : { eyebrow: cap(dot(DRIVER_KIND_LABEL[d.kind], AVAILABILITY_LABEL[d.availability.status])), title: full }),
      sources: Object.keys(d.sources).length,
      specs: p?.specs,
      pic,
      alt: pic ? driverName(d) : "",
    });
  }
  cards.push({
    path: TELEOP,
    kicker: "teleop",
    title: "Gloves, leader arms and headsets for driving robots",
    lede: `${teleop.length} devices people drive robots and record their training data with, and the hands and robots each one drives, with a source for every value.`,
    mosaic: some(teleop.map(teleopPic), 6),
    alt: "Teleop devices on record at Kinepedia",
  });
  for (const t of teleop) {
    const p = previews[teleopHref(t.id)];
    const pic = teleopPic(t);
    cards.push({ path: teleopHref(t.id), kicker: "teleop", eyebrow: cap(dot(TELEOP_TYPE[t.type], TELEOP_STATUS[t.availability.status])), title: p?.title ?? fullName(t), sources: Object.keys(t.sources).length, specs: p?.specs, pic, alt: pic ? fullName(t) : "" });
  }
  for (const a of actuators) {
    const p = previews[actuatorHref(a.id)];
    const pic = actuatorPic(a.id);
    cards.push({
      path: actuatorHref(a.id),
      kicker: `actuators / ${vendorSlug(a)}`,
      // a long full name ("MyActuator RMD-X4-P36-36-E-L") moves its maker up to the eyebrow
      ...(() => {
        const tags = tagsOf(a).map((t) => t.label).filter((l) => !/not stated|unknown/i.test(l)).slice(0, 3);
        const full = p?.title ?? `${a.vendor} ${a.model}`;
        const model = `${a.model}${a.variant ? ` ${a.variant}` : ""}`;
        return full.length > 22 ? { eyebrow: dot(shortVendor(a.vendor), ...tags), title: model } : { eyebrow: cap(dot("Actuator", ...tags)), title: full };
      })(),
      sources: Object.keys(a.sources).length,
      specs: p?.specs,
      pic,
      alt: pic ? `${a.vendor} ${a.model}` : "",
    });
  }
  const one = new Map(PART_KINDS.map((k) => [k.kind, k.one]));
  for (const x of parts) {
    const pic = partPic(x);
    const carried = partRobots(x).length;
    cards.push({
      path: partHref(x.id),
      kicker: x.kind,
      eyebrow: cap(dot(x.maker ? shortVendor(x.maker) : null, x.generic ? `a kind of ${one.get(x.kind)}` : one.get(x.kind))),
      title: x.name,
      lede: x.about ? lead(x.about, 150) : undefined,
      specs: carried ? [{ k: "In robots on record", v: String(carried), u: "" }] : undefined,
      pic,
      alt: pic ? x.name : "",
    });
  }
  // comparison pages (lib/vs): both pictures side by side, and the first lines of "What's different"
  for (const p of vsPairs()) {
    const pics = some([p.a.pic, p.b.pic]);
    cards.push({
      path: vsHref(p.slug),
      kicker: `compare / ${p.a.kind}s`,
      title: shortPair(p),
      lede: lead(vsSummary(p).slice(1, 3).join(" "), 150),
      ...(pics.length === 2 ? { mosaic: pics } : { pic: pics[0] ?? null }),
      alt: pics.length ? `${p.a.name} and ${p.b.name}` : "",
    });
  }
  return new Map(cards.map((c) => [c.path, latin(c)]));
};

let memo: Map<string, Card> | null = null;
export const cards = () => (memo ??= build());

/** the card for a page, or the home page's when it has none */
export const cardFor = (path: string): Card => cards().get(path) ?? cards().get("/")!;

/** the drawing's own code: a change to it redraws every card and changes every card's address */
const DRAWING = readFileSync(join(process.cwd(), "src/lib/og/render.ts"), "utf8");
/** a short key for a card's content and drawing: the render cache's file name, and the ?v= on its address */
export const cardKey = (card: Card) => createHash("sha256").update(DRAWING).update(JSON.stringify(card)).digest("hex").slice(0, 12);

/** the image for a page's link preview, with a content key so scrapers refetch it when it changes */
export const ogImageFor = (path: string) => {
  const card = cardFor(path);
  return { href: `${ogHref(card.path)}?v=${cardKey(card)}`, alt: card.alt || `${card.title} | ${SITE.name}` };
};
