// Affiliate links, added at build time and never stored in the records. Records keep the clean
// store URL they were read from; when a store's program has approved the site and its ID is filled
// in below, the outgoing buy link gets the program's tag, rel="sponsored" and an "affiliate" label
// pointing at the disclosure page, and the store is listed there. Payment also orders the stores
// and picks the buy button's default (highest commission first, lib/product listings), which the
// disclosure page says; it never changes which facts or prices are shown (docs/affiliates.md has
// the programs, how to join them and where each ID comes from).
//
// Every program we might join is listed with its ID left empty, and an empty ID means the store
// does not pay us: its links stay exactly as they are, unlabelled, and the disclosure page leaves
// it out. To turn one on, paste the ID from the program's dashboard into `id` (and check `param` or
// `template` against the link the dashboard builds). `paying` below is the one test, used by the
// links and the disclosure page alike, so the two can't disagree.

/** how a program's links are built from a clean store URL */
export type Tag =
  /** a query parameter added to any page of the store: ?<param>=<id> */
  | { kind: "param"; param: string; id: string }
  /** a tracking redirect that takes the store URL: {id} is the ID as given, {url} the URL-encoded store URL */
  | { kind: "redirect"; template: string; id: string }
  /** links the dashboard makes one by one and that can't be built: clean store URL → tracking link */
  | { kind: "links"; links: Record<string, string> };

export type Affiliate = {
  /** the store, as readers know it */
  name: string;
  /** the program and the network it runs on, for the disclosure page */
  program: string;
  /** the commission as the program states it, for the disclosure page */
  rate: string;
  /** the commission as a number, percent, for ordering listings; pctFor overrides it per record id */
  pct?: number;
  pctFor?: Record<string, number>;
  tag: Tag;
  /** a sentence the program requires on the site (Amazon's), shown on the disclosure page while the program is on */
  statement?: string;
};

// The programs, from docs/affiliates.md (read 2026-12-10). A `param` left empty is one no public page
// names: take it from the link the dashboard builds. Rates are the programs' own words.
const seeed: Affiliate = {
  name: "Seeed Studio",
  program: "Seeed Studio affiliate program (in-house)",
  rate: "3%",
  pct: 3,
  tag: { kind: "param", param: "", id: "" },
};
const openelab: Affiliate = {
  name: "OpenELAB",
  program: "OpenELAB affiliate program (UpPromote)",
  rate: "5%",
  pct: 5,
  tag: { kind: "param", param: "sca_ref", id: "" },
};
const knoxlabs: Affiliate = {
  name: "Knoxlabs",
  program: "Knoxlabs affiliate program (GoAffPro)",
  rate: "as agreed",
  tag: { kind: "param", param: "ref", id: "" },
};
const wowrobo: Affiliate = {
  name: "WowRobo",
  program: "WowRobo affiliate program (UpPromote)",
  rate: "as agreed",
  tag: { kind: "param", param: "sca_ref", id: "" },
};
const ozrobotics: Affiliate = {
  name: "OzRobotics",
  program: "OzRobotics affiliate program (in-house)",
  rate: "5%",
  pct: 5,
  tag: { kind: "param", param: "", id: "" },
};
const dfrobot: Affiliate = {
  name: "DFRobot",
  program: "DFRobot affiliate program (in-house)",
  rate: "3–8%",
  tag: { kind: "param", param: "", id: "" },
};
const sparkfun: Affiliate = {
  name: "SparkFun",
  program: "SparkFun affiliate program (in-house)",
  rate: "10% on SparkFun Original products",
  tag: { kind: "param", param: "", id: "" },
};
// Impact: id is the whole tracking link the dashboard gives, https://<domain>/c/<account>/<ad>/<campaign>; u= deep-links it
const logitech: Affiliate = {
  name: "Logitech",
  program: "Logitech affiliate program (Impact)",
  rate: "4–10%",
  tag: { kind: "redirect", template: "{id}?u={url}", id: "" },
};
// Amazon: link only, never an Amazon price (its rules allow prices only from its API, timestamped); one tag per marketplace
const amazon: Affiliate = {
  name: "Amazon",
  program: "Amazon Associates",
  rate: "1–4% by category",
  tag: { kind: "param", param: "tag", id: "" },
  statement: "As an Amazon Associate I earn from qualifying purchases.",
};
// AliExpress Portals makes s.click.aliexpress.com links one product at a time: add each as clean URL → tracking link
const aliexpress: Affiliate = {
  name: "AliExpress",
  program: "AliExpress Portals",
  rate: "by category",
  tag: { kind: "links", links: {} },
};
// GRID: used humanoid robots, Los Angeles. No public program: a deal with the founder, who knows the
// owner. Code "muni"; ?ref= is our guess at the parameter until GRID confirms how it tracks.
const grid: Affiliate = {
  name: "GRID",
  program: "GRID referral agreement (direct; the founder knows Kinepedia's owner)",
  rate: "2–3% on the Unitree R1; 5% on the G1 and other models and brands",
  pct: 5,
  pctFor: { "unitree/r1": 2.5 },
  tag: { kind: "param", param: "ref", id: "muni" },
};

/** store host (subdomains match) → its program. IDs empty: nothing is tagged until one is filled in. */
export const AFFILIATES: Record<string, Affiliate> = {
  "seeedstudio.com": seeed,
  "openelab.io": openelab,
  "openelab.com": openelab,
  "knoxlabs.com": knoxlabs,
  "shop.wowrobo.com": wowrobo,
  "ozrobotics.com": ozrobotics,
  "dfrobot.com": dfrobot,
  "sparkfun.com": sparkfun,
  "logitech.com": logitech,
  "amazon.com": amazon,
  "aliexpress.com": aliexpress,
  "grid.auction": grid,
};

export const DISCLOSURE = "/about/affiliate-links/";

/** whether a program pays us: its ID and link format are both filled in (for hand-made links, at least one link) */
export const paying = (a: Affiliate) => {
  const t = a.tag;
  if (t.kind === "links") return Object.keys(t.links).length > 0;
  return (
    t.id.trim() !== "" &&
    (t.kind === "param" ? t.param.trim() !== "" : t.template.includes("{url}"))
  );
};

/** the stores that pay us, for the disclosure page: one row per program, with every host it covers */
export const payingStores = () =>
  [...new Set(Object.values(AFFILIATES))]
    .filter(paying)
    .map((a) => ({
      ...a,
      host: Object.keys(AFFILIATES)
        .filter((h) => AFFILIATES[h] === a)
        .join(", "),
    }))
    .sort((x, y) => x.name.localeCompare(y.name));

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

/** the program for a URL's store, if it pays us: the host or any parent domain listed in AFFILIATES */
export const affiliateFor = (url: string): Affiliate | undefined => {
  const labels = hostOf(url).split(".");
  for (let i = 0; i < labels.length - 1; i++) {
    const hit = AFFILIATES[labels.slice(i).join(".")];
    if (hit) return paying(hit) ? hit : undefined;
  }
  return undefined;
};

/** the tracking link for a store URL, or undefined when the program can't tag it */
const tagged = (url: string, tag: Tag): string | undefined => {
  if (tag.kind === "links") return tag.links[url];
  if (tag.kind === "redirect")
    return tag.template
      .replace("{id}", tag.id.trim())
      .replace("{url}", encodeURIComponent(url));
  const u = new URL(url);
  u.searchParams.set(tag.param.trim(), tag.id.trim());
  return u.toString();
};

/** an outgoing buy link: the store URL with its affiliate tag when the store pays us, and whether it is sponsored */
export const affiliateLink = (
  url: string,
): { href: string; sponsored: boolean } => {
  const a = affiliateFor(url);
  const href = a && tagged(url, a.tag);
  return href ? { href, sponsored: true } : { href: url, sponsored: false };
};

/** what a store pays us on a record, percent; 0 when it doesn't pay (or states no number) */
export const commissionFor = (url: string, recordId?: string): number => {
  const a = affiliateFor(url);
  if (!a) return 0;
  return (recordId && a.pctFor?.[recordId]) ?? a.pct ?? 0;
};

/** rel for an outgoing store link */
export const storeRel = (sponsored: boolean) =>
  sponsored ? "sponsored noopener" : "noopener nofollow";
