// Affiliate links, added at build time and never stored in the records. Records keep the clean
// store URL they were read from; when a store in AFFILIATES pays us for referrals, the outgoing
// buy link gets the store's tag, rel="sponsored" and a "paid link" label pointing at the
// disclosure page. Nothing else changes: payment never decides sort order, which listing gets the
// big button, or which facts are shown (docs/affiliates.md).
//
// Empty until a program approves the site. To add one, give the store's host (subdomains match)
// and how its links are tagged, exactly as the program's dashboard says:
//   "seeedstudio.com": { name: "Seeed Studio", program: "Seeed Creator & Affiliate Program", rate: "3% base", tag: { param: "sensecap_affiliate", value: "…" } },
//   "openelab.io": { name: "OpenELAB", program: "OpenELAB affiliate program (UpPromote)", rate: "5%", tag: { param: "sca_ref", value: "…" } },
// The `param` names above are placeholders: use the ones the dashboard gives.

export type Affiliate = {
  /** the store, as readers know it */
  name: string;
  /** the program and the network it runs on, for the disclosure page */
  program: string;
  /** the commission as the program states it, for the disclosure page */
  rate: string;
  /** a query parameter added to the store URL */
  tag: { param: string; value: string };
};

export const AFFILIATES: Record<string, Affiliate> = {};

export const DISCLOSURE = "/about/affiliate-links/";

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
    if (hit) return hit;
  }
  return undefined;
};

/** an outgoing buy link: the store URL with its affiliate tag when the store pays us, and whether it is sponsored */
export const affiliateLink = (url: string): { href: string; sponsored: boolean } => {
  const a = affiliateFor(url);
  if (!a) return { href: url, sponsored: false };
  const u = new URL(url);
  u.searchParams.set(a.tag.param, a.tag.value);
  return { href: u.toString(), sponsored: true };
};

/** rel for an outgoing store link */
export const storeRel = (sponsored: boolean) => (sponsored ? "sponsored noopener" : "noopener nofollow");
