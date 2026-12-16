// The index of every record's JSON (lib/ai): kind, id, name, maker, aliases, a one-line summary,
// the page and the JSON file. What an assistant reads first, and what the MCP server searches.
import type { APIRoute } from "astro";
import { CITE, LICENSE, indexEntry, records } from "../lib/ai";
import { SITE } from "../lib/site";

export const GET: APIRoute = () =>
  new Response(
    JSON.stringify({
      name: SITE.name,
      url: SITE.url,
      description: SITE.tagline,
      license: LICENSE,
      cite: CITE,
      count: records().length,
      records: records().map(indexEntry),
    }),
    { headers: { "content-type": "application/json; charset=utf-8" } },
  );
