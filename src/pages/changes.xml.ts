// The change log as an Atom feed: the newest events, one entry each, linked to the record's page.
// Entry ids are built from the event itself, so they stay put as the log grows.
import type { APIRoute } from "astro";
import { newest, recordOf, sentence, sourceOf, type HistoryEvent } from "../lib/changes";
import { SITE } from "../lib/site";
import { CHANGES, CHANGES_FEED } from "../lib/routes";

const LIMIT = 50;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// FNV-1a over the event's JSON: a short stable id
const hash = (s: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, "0");
};
const entryId = (e: HistoryEvent) => `tag:${SITE.domain},${e.date}:change/${e.kind}/${e.id}/${hash(JSON.stringify(e))}`;

export const GET: APIRoute = ({ site }) => {
  const list = newest().slice(0, LIMIT);
  const abs = (p: string) => new URL(p, site).href;
  const updated = list[0] ? `${list[0].date}T00:00:00Z` : "1970-01-01T00:00:00Z";
  const entries = list.map((e) => {
    const rec = recordOf(e.kind, e.id);
    const src = sourceOf(e);
    const text = `${sentence(e)}.${src ? ` Source: ${src}` : ""}`;
    return `  <entry>
    <id>${esc(entryId(e))}</id>
    <title>${esc(`${rec.name}: ${sentence(e)}`)}</title>
    <updated>${e.date}T00:00:00Z</updated>
    <link href="${esc(abs(rec.href ?? CHANGES))}" />
    <category term="${e.kind}" />
    <summary>${esc(text)}</summary>
  </entry>`;
  });
  const xml = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <id>${esc(abs(CHANGES))}</id>
  <title>${esc(`${SITE.name}: changes to the records`)}</title>
  <subtitle>Every sourced spec, price and availability value that was added, changed or removed.</subtitle>
  <link rel="self" href="${esc(abs(CHANGES_FEED))}" />
  <link href="${esc(abs(CHANGES))}" />
  <author><name>${esc(SITE.steward)}</name></author>
  <updated>${updated}</updated>
${entries.join("\n")}
</feed>
`;
  return new Response(xml, { headers: { "content-type": "application/atom+xml; charset=utf-8" } });
};
