// Every page's link-preview card, as a 1200 × 630 PNG at /og/<page path>.png (routes.ogHref).
// What each says is lib/og/cards; how it looks is lib/og/render.
import type { APIRoute, GetStaticPaths } from "astro";
import { cards } from "../../lib/og/cards";
import { renderCard, missingGlyphs } from "../../lib/og/render";
import { ogHref } from "../../lib/routes";

export const getStaticPaths = (() =>
  [...cards().values()].map((card) => ({
    params: { path: ogHref(card.path).replace(/^\/og\//, "").replace(/\.png$/, "") },
    props: { card },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const png = await renderCard(props.card);
  // a character no loaded font has would be drawn as nothing; say so rather than ship a gap
  const missing = missingGlyphs.get(props.card.path);
  if (missing) console.warn(`og: ${props.card.path} has characters the card fonts lack: ${[...missing].join(" ")}`);
  return new Response(new Uint8Array(png), { headers: { "content-type": "image/png" } });
};
