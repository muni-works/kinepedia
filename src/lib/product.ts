// What the two product pages (robots/[slug], actuators/[vendor]/[model]) share, worked out from
// records: the price block and store link, the version picker, the source list, downloads, the
// joint actuators of a robot and the neighbour tables. The pages only lay these out.
import type { Actuator, Price, RobotRecord, Source } from "./data";
import { actuators, shortVendor, vendorRecords } from "./data";
import { affiliateLink, commissionFor } from "./affiliate";
import { robots, type Robot } from "./robots";
import { headline, torqueDensity, fmt } from "./headline";
import { lowestPrice, lowestUsd, money } from "./price";
import { ATTRIBUTES, INTERFACES, SPEC_GROUPS, SPECS } from "./specs";
import { sourceNumbers, type SheetGroup, type SheetRow } from "./kit";
import { actuatorHref, robotHref, slugify, termHref } from "./routes";
import { TERMS } from "./glossary";
import { driverOfActuator } from "./drivers";
import plates from "../data/plates.json";
import type { PlateLink } from "./plate";
import { isZh, t } from "./i18n";

export const host = (url: string) => new URL(url).hostname.replace(/^www\./, "");

type Priced = { sources: Record<string, Source>; prices?: Price[]; used_prices?: Price[] };

/** the glossary page for a label, when one exists (lib/glossary TERMS) */
export const termFor = (label: string) => {
  const slug = slugify(label);
  return TERMS.some((t) => t.slug === slug) ? termHref(slug) : undefined;
};

// ---------- price ----------

export const STOCK: Record<string, string> = { in_stock: "in stock", out_of_stock: "out of stock", backorder: "backorder", preorder: "preorder", discontinued: "discontinued", unknown: "" };

/** the big price: the lowest listing (lib/price), who lists it and when it was read */
export const priceBlock = (rec: Priced) => {
  const p = lowestPrice(rec.prices);
  if (!p) return null;
  const s = rec.sources[p.source];
  return { amount: money(p.amount, p.currency), note: [p.config, p.seller ?? host(s.url), t("listed {date}", { date: s.retrieved })].filter(Boolean).join(" · ") };
};

/** configurations of one product sold side by side (storage, colour, kit), shown under the big price:
 * the headline seller's listings in the same currency, each with a short note naming its option.
 * Only where there are two or more and every note is short enough to be a label, not a caveat. */
export const priceOptions = (rec: Priced): { label: string; price: string; low: boolean }[] => {
  const p = lowestPrice(rec.prices);
  if (!p) return [];
  const seller = (x: NonNullable<Priced["prices"]>[number]) => x.seller ?? host(rec.sources[x.source].url);
  const same = (rec.prices ?? []).filter((x) => x.currency === p.currency && seller(x) === seller(p) && !x.quantity);
  if (same.length < 2 || same.some((x) => !x.note || x.note.length > 24)) return [];
  return [...same].sort((a, b) => a.amount - b.amount).map((x) => ({ label: x.note!, price: money(x.amount, x.currency), low: x === p }));
};

/** the vendor's own store listing, when one is on record: the lowest-priced listing whose source is the vendor */
/** where a person shops: a store's product page, not the product JSON (.js, .json) a price is quoted from */
export const shopHref = (url: string) => url.replace(/(\/products\/[^/?#]+)\.js(on)?(?=$|[?#])/, "$1");

/** the name a site goes by, without subdomain or suffix: shop.unitree.com, e-shop.robotis.co.jp and myactuator.us give unitree, robotis, myactuator */
const siteName = (url: string) => {
  const labels = host(url).split(".");
  const suffix = labels.length > 2 && /^(co|com|net|org|ac)$/.test(labels.at(-2)!) ? 2 : 1;
  return labels.at(-1 - suffix) ?? "";
};

/** a vendor-typed source is the vendor's own store only when it sits on one of the vendor's own sites (data/vendors links);
 *  a press release or a blog is the vendor's word but not a place to buy. With no vendor record on file, any vendor source counts. */
const onVendorSite = (rec: Priced & { id?: string }, url: string) => {
  const sites = vendorRecords[rec.id?.split("/")[0] ?? ""]?.links?.map((l) => siteName(l.url));
  return !sites?.length || sites.includes(siteName(url));
};

/** the page's buy button: a menu of every listing, new and used, in listings' order (the store paying
 *  us most first); the button itself goes to the first that can be ordered. A paid store's link is
 *  tagged (lib/affiliate) and says so. others: how many more listings the menu and "Where to buy" hold. */
export type BuyOption = { label: string; seller: string; config?: string; href: string; price: string; meta: string; sponsored?: boolean; used?: boolean };
export type Store = { label: string; href: string; sponsored?: boolean; via?: string; others?: number; options: BuyOption[] };
export const storeLink = (rec: Priced & { id?: string }, vendor: string): Store | null => {
  const all = allListings(rec);
  const best = all.find((l) => BUYABLE.has(l.availability));
  if (!best) return null;
  const label = (l: (typeof all)[number]) =>
    l.kind === "maker store" ? t("Buy at the {vendor} store ↗", { vendor: shortVendor(vendor) }) : t("Buy at {seller} ↗", { seller: l.seller });
  const options = all.map((l) => ({
    label: label(l),
    seller: l.seller,
    config: l.config,
    href: l.url,
    price: money(l.amount, l.currency),
    meta: [l.used && t("used"), l.newFrom && t("new from {price}", { price: l.newFrom }), t(l.kind), l.availability && t(STOCK[l.availability])].filter(Boolean).join(" · "),
    sponsored: l.sponsored,
    used: l.used,
  }));
  return { label: label(best), href: best.url, price: money(best.amount, best.currency), sponsored: best.sponsored, via: [best.config, best.used && t("used"), best.newFrom && t("new from {price}", { price: best.newFrom }), best.kind !== "maker store" && t(best.kind)].filter(Boolean).join(" · ") || undefined, others: all.length - 1, options, rows: all };
};

/** quick links beside the buy button: the maker's page for it, then its papers */
export type QuickLink = { label: string; href: string };
/** the maker's own page for the product: the first vendor source on one of the maker's sites,
 *  a store or product page before a docs site */
const officialPage = (rec: Priced & { id?: string }) => {
  // a PDF (a report, a datasheet) is a paper, not the product's page
  const own = Object.values(rec.sources).filter((s) => s.type === "vendor" && onVendorSite(rec, s.url) && !/\.pdf($|[?#])/i.test(s.url));
  const docs = (u: string) => /(^|\.)docs?\.|\/docs?\//.test(u.replace(/^https?:\/\//, ""));
  // a store's .js / .json product data reads well for checking, but people want the page
  const url = (own.find((s) => !docs(s.url)) ?? own[0])?.url;
  return url && shopHref(url);
};
export const robotLinks = (rec: RobotRecord): QuickLink[] => {
  const doc = (kind: string) => rec.documents?.find((d) => d.kind === kind && d.publisher !== "third_party") ?? rec.documents?.find((d) => d.kind === kind);
  const official = officialPage(rec);
  const manual = doc("manual");
  const sheet = doc("datasheet");
  const model = doc("model");
  return [
    official && { label: "Official page", href: official },
    manual && { label: "Manual", href: manual.url },
    sheet && { label: "Datasheet", href: sheet.url },
    model && { label: "3D model", href: model.url },
  ].filter((l): l is QuickLink => !!l);
};
export const actuatorLinks = (a: Actuator): QuickLink[] => {
  const official = officialPage(a);
  const cad = a.cad?.find((m) => m.publisher === "vendor") ?? a.cad?.[0];
  return [official && { label: "Official page", href: official }, cad && { label: "3D model", href: cad.url }].filter((l): l is QuickLink => !!l);
};

/** where a listing's link goes: the store's product page, tagged when the store pays us (lib/affiliate) */
const outLink = (url: string) => {
  const { href, sponsored } = affiliateLink(shopHref(url));
  return { url: href, sponsored };
};

/** whose listing it is: the maker's own store, a reseller, or the maker's price quoted off its stores (a press release, a blog) */
export type Seller = "maker store" | "reseller" | "announced price";
const sellerKind = (rec: Priced & { id?: string }, url: string, type: string): Seller =>
  type === "reseller" ? "reseller" : onVendorSite(rec, url) ? "maker store" : "announced price";

/** a listing that can be ordered now */
const BUYABLE = new Set([undefined, "in_stock", "preorder", "backorder", "unknown"]);

/** every listing, each with its source number, seller kind and commission (lib/affiliate): ones that
 *  can be ordered first, then the store paying us most, then dollars, then the cheapest. The order is
 *  the buy button's too, and the disclosure page says payment sets it. used: the second-hand units
 *  (used_prices) in place of the new ones */
export const listings = (rec: Priced & { id?: string }, { used = false } = {}) => {
  const numbers = sourceNumbers(rec.sources);
  return ((used ? rec.used_prices : rec.prices) ?? [])
    .map((p) => {
      const s = rec.sources[p.source];
      return { ...p, ...outLink(s.url), seller: p.seller ?? host(s.url), kind: sellerKind(rec, s.url, s.type), n: numbers.get(p.source), pct: commissionFor(shopHref(s.url), rec.id), used, newFrom: used ? newFrom(rec, p) : undefined };
    })
    .sort(byListing);
};
/** a used unit's comp: the lowest new price for the same configuration, in the same currency */
const newFrom = (rec: Priced, u: Price): string | undefined => {
  if (!u.config) return undefined;
  const same = (rec.prices ?? []).filter((p) => p.config === u.config && p.currency === u.currency);
  return same.length ? money(Math.min(...same.map((p) => p.amount)), u.currency) : undefined;
};

export type Listing = ReturnType<typeof listings>[number];

/** new and used listings together, in listings' order */
export const allListings = (rec: Priced & { id?: string }) => [...listings(rec), ...listings(rec, { used: true })].sort(byListing);
type Listed = { availability?: string; pct: number; currency: string; amount: number };
const byListing = (x: Listed, y: Listed) =>
  Number(!BUYABLE.has(x.availability)) - Number(!BUYABLE.has(y.availability)) ||
  y.pct - x.pct ||
  Number(x.currency !== "USD") - Number(y.currency !== "USD") ||
  x.currency.localeCompare(y.currency) ||
  x.amount - y.amount;

// ---------- versions ----------

export type Version = { label: string; href: string; price: string | null; stock: string; current: boolean };

/** generations in order: the plain model, then variants named for a year (Apollo 2023, the first
 *  Apollo), then the rest with their numbers read as numbers (Gen 2 before Gen 10, so before Apollo 2) */
const yearLed = (v?: string | null) => (v == null ? 0 : /^(19|20)\d\d\b/.test(v) ? 1 : 2);
const byVariant = (a: Versioned, b: Versioned) =>
  yearLed(a.variant) - yearLed(b.variant) || (a.variant ?? "").localeCompare(b.variant ?? "", "en", { numeric: true });
type Versioned ={ model: string; vendor: string; variant?: string | null; prices?: Price[] };
const versionsOf = <R extends Versioned>(me: R, all: R[], href: (r: R) => string, { unpriced = false } = {}): Version[] => {
  const sib = all.filter((r) => r.vendor === me.vendor && r.model === me.model);
  // a picker only where the records hold variants with prices of their own; with unpriced, wherever
  // there are siblings (a robot's generations: unpriced ones show a dot for a price)
  if ((unpriced ? sib : sib.filter((r) => lowestPrice(r.prices))).length < 2) return [];
  if (unpriced) sib.sort(byVariant);
  return sib.map((r) => {
    const p = lowestPrice(r.prices);
    return { label: `${r.model}${r.variant ? ` ${r.variant}` : ""}`, href: href(r), price: p ? money(p.amount, p.currency) : null, stock: p?.availability ? t(STOCK[p.availability]) : "", current: r === me };
  });
};
export const actuatorVersions = (a: Actuator) => versionsOf(a, actuators, (r) => actuatorHref(r.id));
export const robotVersions = (rec: RobotRecord) =>
  versionsOf(
    rec,
    robots.map((r) => r.record!),
    (r) => robotHref(robots.find((x) => x.record === r)!.slug),
    { unpriced: true },
  );

// ---------- sources ----------

export type SourceItem = { n: number; href: string; label: string; meta: string; image?: string };

/** the record's sources, numbered as the datasheet numbers them (file order) */
export const sourceList = (sources: Record<string, Source>): SourceItem[] =>
  Object.values(sources).map((s, i) => {
    const page = (s as Source & { page?: string }).page;
    const href = page ?? s.url;
    const label = href.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
    return { n: i + 1, href, label, meta: [t(s.type), s.extraction === "image" && t("read from an image"), t("read {date}", { date: s.retrieved })].filter(Boolean).join(" · "), image: page ? s.url : undefined };
  });

// ---------- datasheet extras ----------

/** an actuator's datasheet groups past lib/kit datasheet(): spec keys no group names, build attributes, interface */
export const actuatorExtras = (a: Actuator): SheetGroup[] => {
  const numbers = sourceNumbers(a.sources);
  const num = (key?: string) => {
    const n = key ? numbers.get(key) : undefined;
    return n ? { source: n, sourceHref: `#source-${n}` } : {};
  };
  const known = new Set(SPEC_GROUPS.flatMap((g) => g.keys));
  const other = Object.keys(a.specs).filter((k) => !known.has(k));
  const otherRows = other.flatMap((k): SheetRow[] => {
    const h = headline(a, k);
    const label = SPECS[k]?.label ?? k;
    return h ? [{ label, value: fmt(h.value), unit: SPECS[k]?.unit || undefined, term: termFor(label), ...num(h.claim.source) }] : [];
  });
  const build = Object.entries(a.attributes ?? {}).flatMap(([k, list]): SheetRow[] => (list[0] ? [{ label: ATTRIBUTES[k]?.label ?? k, value: list[0].value, term: termFor(ATTRIBUTES[k]?.label ?? k), ...num(list[0].source) }] : []));
  const transmission = a.transmission?.type && a.transmission.type !== "unknown" ? a.transmission : null;
  const driver = driverOfActuator(a);
  const iface: SheetRow[] = [
    ...(a.interfaces?.length ? [{ label: "Bus", value: a.interfaces.map((i) => INTERFACES[i] ?? i).join(", ") }] : []),
    ...(transmission ? [{ label: "Transmission", value: transmission.type.replace(/_/g, " "), ...num(transmission.source) }] : []),
    ...(driver ? [{ label: "Driver", value: driver.text, href: driver.href, ...num(a.driver!.source) }] : []),
  ];
  return [
    { title: "Other", rows: otherRows },
    { title: "Build", rows: build },
    { title: "Interface", rows: iface },
  ].filter((g) => g.rows.length);
};

// ---------- downloads ----------

type Download = { title: string; href: string; meta: string };
const FORMAT: Record<string, string> = { pdf: "PDF", urdf: "URDF", mjcf: "MJCF", step: "STEP" };

export const robotDownloads = (rec: RobotRecord): Download[] =>
  (rec.documents ?? []).map((d) => ({
    title: d.title,
    href: d.url,
    meta: [t(d.kind), FORMAT[d.format], d.publisher === "third_party" && t("third party"), d.login_required && t("sign-in"), host(d.url)].filter(Boolean).join(" · "),
  }));

export const actuatorDownloads = (a: Actuator): Download[] =>
  (a.cad ?? []).map((m) => ({
    title: t("{format} model", { format: m.format === "other" ? "3D" : m.format.toUpperCase() }),
    href: m.url,
    meta: [m.container && m.container !== "page" && t("in {container}", { container: m.container }), m.size, m.publisher !== "vendor" && t("third party"), m.login_required && t("sign-in"), host(m.url)].filter(Boolean).join(" · "),
  }));

// ---------- a robot's joint actuators ----------

type PlateEntry = { glb: string; links: PlateLink[]; source: { repo: string; path: string; commit: string; license: string; holder: string } };
export const plateOf = (slug: string) => (plates as unknown as Record<string, PlateEntry>)[slug];

// a joint, as sources name it, to the part of the model it points at: the left side, and the
// pitch link where a joint has several
const REGIONS: [RegExp, RegExp[]][] = [
  [/\bknee/i, [/^left_knee/i]],
  [/\bankle/i, [/^left_ankle_pitch/i, /^left_ankle/i]],
  [/\bhip/i, [/^left_hip_pitch/i, /^left_hip/i]],
  [/\bwaist|\btorso/i, [/^waist_pitch/i, /^waist_yaw/i, /^torso/i]],
  [/\bshoulder/i, [/^left_shoulder_pitch/i, /^left_shoulder/i]],
  [/\belbow/i, [/^left_elbow/i]],
  [/\bwrist/i, [/^left_wrist/i]],
  [/\bhead|\bneck/i, [/^head/i]],
];

type JointActuator = { id?: string; label: string; where?: string; source?: number; actuator?: Actuator };

/** the actuators a robot's sources name, from its own record and from actuator records that name it; one per actuator */
export const jointActuators = (robot: Robot): JointActuator[] => {
  const numbers = robot.record ? sourceNumbers(robot.record.sources) : new Map<string, number>();
  const named = [
    ...(robot.record?.actuators ?? []).map((x) => ({ id: x.actuator, label: x.label, where: x.where, source: numbers.get(x.source) })),
    ...robot.uses.map((u) => ({ id: u.id, label: u.actuator, where: u.where, source: undefined })),
  ];
  const seen = new Map<string, JointActuator>();
  for (const n of named) {
    const key = n.id ?? n.label;
    const had = seen.get(key);
    if (had) {
      had.where ??= n.where;
      continue;
    }
    seen.set(key, { ...n, actuator: n.id ? actuators.find((a) => a.id === n.id) : undefined });
  }
  return [...seen.values()];
};

/** One line of what a builder buys: an actuator a source ties to the robot, how many when the
 * source's quote says, and the lowest listed dollar price. Two revisions of one model that carry the same quote
 * (the source does not tell them apart) are one line with a price range. */
export type BuildLine = { options: { name: string; href?: string }[]; where?: string; count?: number; each?: [number, number]; subtotal?: [number, number] };
export type BuildList = { lines: BuildLine[]; total?: [number, number]; counted: number };
export const buildList = (robot: Robot): BuildList | null => {
  const listed = robot.record?.actuators ?? [];
  if (!robot.uses.length && !listed.length) return null;
  const priceOf = (id?: string): [number, number] | undefined => {
    const usd = id ? lowestUsd(actuators.find((a) => a.id === id)?.prices) : undefined;
    return usd === undefined ? undefined : [usd, usd];
  };
  // the robot's own record first: each actuator its sources list, with or without a record of its own
  const own = listed.map((x): BuildLine => {
    const a = x.actuator ? actuators.find((y) => y.id === x.actuator) : undefined;
    const each = priceOf(x.actuator);
    return {
      options: [{ name: a ? `${shortVendor(a.vendor)} ${a.model}${a.variant ? ` ${a.variant}` : ""}` : x.label, href: a ? actuatorHref(a.id) : undefined }],
      where: x.where,
      count: x.count,
      each,
      subtotal: x.count && each ? [each[0] * x.count, each[1] * x.count] : undefined,
    };
  });
  const ownIds = new Set(listed.flatMap((x) => (x.actuator ? [x.actuator] : [])));
  // then what actuator records say of the robot, where the robot's record does not already
  // one line per quote and model: revisions of one model that carry the same quote merge; two
  // models a single quote names ("uses DM4310 and DM4340") are two lines, both needed
  const model = (id: string) => {
    const a = actuators.find((x) => x.id === id);
    return a ? `${a.vendor} ${a.model}` : id;
  };
  const groups = new Map<string, typeof robot.uses>();
  for (const u of robot.uses.filter((u) => !ownIds.has(u.id))) {
    const key = `${u.quote}\n${model(u.id)}`;
    groups.set(key, [...(groups.get(key) ?? []), u]);
  }
  const used = [...groups.values()].map((all): BuildLine => {
    // where the source's count sits on one revision only (the one its quote names), that revision is the line
    const us = all.some((u) => u.count) ? all.filter((u) => u.count) : all;
    const usd = us.flatMap((u) => lowestUsd(actuators.find((a) => a.id === u.id)?.prices) ?? []);
    const each: [number, number] | undefined = usd.length ? [Math.min(...usd), Math.max(...usd)] : undefined;
    const count = us.every((u) => u.count === us[0].count) ? us[0].count : undefined;
    return { options: us.map((u) => ({ name: u.actuator, href: actuatorHref(u.id) })), where: us[0].where, count, each, subtotal: count && each ? [each[0] * count, each[1] * count] : undefined };
  });
  const lines = [...own, ...used];
  const summed = lines.filter((l) => l.subtotal);
  const total: [number, number] | undefined = summed.length ? [summed.reduce((n, l) => n + l.subtotal![0], 0), summed.reduce((n, l) => n + l.subtotal![1], 0)] : undefined;
  return { lines, total, counted: summed.length };
};

/** the named actuators the plate can point at a joint of: one card per actuator and joint part */
export const plateCallouts = (robot: Robot) => {
  const plate = plateOf(robot.slug);
  const drawn = plate?.links.filter((l) => l.drawn).map((l) => l.name) ?? [];
  const linkFor = (where?: string) => {
    if (!where) return undefined;
    for (const [said, parts] of REGIONS)
      if (said.test(where))
        for (const p of parts) {
          const hit = drawn.find((n) => p.test(n));
          if (hit) return hit;
        }
    return undefined;
  };
  const named = [
    ...(robot.record?.actuators ?? []).map((a) => ({ id: a.actuator, label: a.label, where: a.where })),
    ...robot.uses.map((u) => ({ id: u.id, label: u.actuator, where: u.where })),
  ];
  const seen = new Set<string>();
  return named.flatMap((n) => {
    const link = linkFor(n.where);
    const key = `${n.id ?? n.label}|${link}`;
    if (!link || seen.has(key)) return [];
    seen.add(key);
    return [{ ...n, link }];
  });
};

// ---------- neighbours ----------

/** robots of the same type nearest this one in dollar price, itself included, cheapest first */
export const nearestInPrice = (robot: Robot, n = 5) => {
  const me = lowestUsd(robot.record?.prices);
  if (me === undefined) return [];
  return robots
    .filter((r) => r.record?.type === robot.record?.type && lowestUsd(r.record?.prices) !== undefined)
    .map((r) => ({ r, usd: lowestUsd(r.record!.prices)! }))
    .sort((x, y) => Math.abs(Math.log(x.usd / me)) - Math.abs(Math.log(y.usd / me)) || Number(y.r === robot) - Number(x.r === robot))
    .slice(0, n)
    .sort((x, y) => x.usd - y.usd)
    .map((x) => x.r);
};

/** actuators nearest this one in torque density, itself included, densest first */
export const closestInDensity = (a: Actuator, n = 5) => {
  const me = torqueDensity(a)?.value;
  if (me === undefined) return [];
  return actuators
    .map((x) => ({ x, d: torqueDensity(x)?.value }))
    .filter((e): e is { x: Actuator; d: number } => e.d !== undefined)
    .sort((p, q) => Math.abs(Math.log(p.d / me)) - Math.abs(Math.log(q.d / me)) || Number(q.x === a) - Number(p.x === a))
    .slice(0, n)
    .sort((p, q) => q.d - p.d)
    .map((e) => e.x);
};

/** where an actuator's torque density ranks among every actuator with one, when in the top ten: "highest on record", "3rd highest on record" */
export const densityRank = (a: Actuator) => {
  const me = torqueDensity(a)?.value;
  if (me === undefined) return undefined;
  const rank = actuators.filter((x) => (torqueDensity(x)?.value ?? -1) > me).length + 1;
  if (rank === 1) return isZh() ? "记录中最高" : "highest on record";
  if (rank > 10) return undefined;
  if (isZh()) return `记录中第 ${rank} 高`;
  const suffix = rank % 100 >= 11 && rank % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[rank % 10] ?? "th";
  return `${rank}${suffix} highest on record`;
};


/** the robots an actuator is used in, one per robot: from its own used_in list and from robot records that name it; linked where the robot has a page */
export const usedIn = (a: Actuator) => {
  const byRobot = new Map<string, { robot: string; href?: string; where?: string }>();
  for (const u of a.used_in ?? []) {
    const had = byRobot.get(u.robot);
    if (had) {
      had.where ??= u.where;
      continue;
    }
    const r = robots.find((x) => x.uses.some((y) => y.id === a.id && y.url === u.url));
    byRobot.set(u.robot, { robot: u.robot, href: r ? robotHref(r.slug) : undefined, where: u.where });
  }
  for (const r of robots)
    for (const x of r.record?.actuators ?? []) {
      if (x.actuator !== a.id) continue;
      const href = robotHref(r.slug);
      const had = [...byRobot.values()].find((e) => e.href === href) ?? byRobot.get(r.name);
      if (had) {
        had.href ??= href;
        had.where ??= x.where;
        continue;
      }
      byRobot.set(r.name, { robot: `${shortVendor(r.record!.vendor)} ${r.name}`, href, where: x.where });
    }
  return [...byRobot.values()];
};
