import { robots } from "../lib/robots";
import { hands } from "../lib/hands";
import { drivers } from "../lib/drivers";
import { teleop } from "../lib/teleop";
import { robotHref, actuatorHref, handHref, driverHref, guideHref, topicHref, vendorHref, termHref, partHref, partsHref, teleopHref, TELEOP, BUILD, SUPPLY_MAP } from "../lib/routes";
import { PART_KINDS } from "../lib/parts";
import { DISCLOSURE } from "../lib/affiliate";
import { AI_PAGE } from "../lib/ai";
// The sitemap, built from the same data the pages are: every section, vendor, actuator,
// robot, part, guide and generated list.
import type { APIRoute } from "astro";
import { actuators, vendors, parts } from "../lib/data";
import { GUIDES } from "../lib/guides";
import { published } from "../lib/topics";
import { TERMS } from "../lib/glossary";
import { suppliers } from "../lib/suppliers";
import { SUPPLIERS, supplierHref, PAPERS } from "../lib/routes";
import { papers, paperHref, recordOf } from "../lib/papers";
import { hasZh, zhPath } from "../lib/editions";
import { vsPairs, vsHref } from "../lib/vs";

export const GET: APIRoute = ({ site }) => {
  const paths = [
    "/",
    "/actuators/",
    "/vendors/",
    SUPPLIERS,
    PAPERS,
    "/robots/",
    SUPPLY_MAP,
    "/hands/",
    "/drivers/",
    TELEOP,
    ...PART_KINDS.map((k) => partsHref(k.kind)),
    "/compare/",
    "/compare/hands/",
    "/compare/drivers/",
    BUILD,
    "/changes/",
    "/learn/",
    "/learn/glossary/",
    DISCLOSURE,
    AI_PAGE,
    ...GUIDES.map((g) => guideHref(g.slug)),
    ...TERMS.map((t) => termHref(t.slug)),
    ...published.map((t) => topicHref(t.slug)),
    ...vendors.map((v) => vendorHref(v.slug)),
    ...suppliers().map((s) => supplierHref(s.slug)),
    ...papers.filter((p) => p.matches.some((m) => recordOf(m.record))).map((p) => paperHref(p.id)),
    ...actuators.map((a) => actuatorHref(a.id)),
    ...robots.map((r) => robotHref(r.slug)),
    ...hands.map((h) => handHref(h.id)),
    ...drivers.map((d) => driverHref(d.id)),
    ...parts.map((x) => partHref(x.id)),
    ...teleop.map((t) => teleopHref(t.id)),
    ...vsPairs().map((p) => vsHref(p.slug)),
  ];
  // a page with a zh copy lists both, each naming the other (hreflang), and the zh copy is listed too
  const url = (p: string) => new URL(p, site).href;
  const alternates = (p: string) => (hasZh(p) ? `<xhtml:link rel="alternate" hreflang="en" href="${url(p)}"/><xhtml:link rel="alternate" hreflang="zh-CN" href="${url(zhPath(p))}"/>` : "");
  const urls = [...paths, ...paths.filter(hasZh).map(zhPath)]
    .map((p) => `  <url><loc>${url(p)}</loc>${alternates(p.replace(/^\/zh\//, "/"))}</url>`)
    .join("\n");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`, {
    headers: { "content-type": "application/xml" },
  });
};
