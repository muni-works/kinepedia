// The sitemap, built from the same data the pages are: every section, vendor, actuator,
// guide and generated list.
import type { APIRoute } from "astro";
import { actuators, vendors } from "../lib/data";
import { GUIDES } from "../lib/guides";
import { published } from "../lib/topics";

export const GET: APIRoute = ({ site }) => {
  const paths = [
    "/",
    "/vendors/",
    "/robots/",
    "/compare/",
    "/learn/",
    "/learn/glossary/",
    ...GUIDES.map((g) => `/learn/${g.slug}/`),
    ...published.map((t) => `/actuators/${t.slug}/`),
    ...vendors.map((v) => `/a/${v.slug}/`),
    ...actuators.map((a) => `/a/${a.id}/`),
  ];
  const urls = paths.map((p) => `  <url><loc>${new URL(p, site).href}</loc></url>`).join("\n");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, {
    headers: { "content-type": "application/xml" },
  });
};
