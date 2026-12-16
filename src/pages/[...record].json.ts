// One JSON file per record, beside its page: /robots/unitree-g1/ → /robots/unitree-g1.json,
// /actuators/robstride/rs03/ → /actuators/robstride/rs03.json. The record as it is in data/,
// each claim's source URL resolved, the canonical address, the licence and the records it links
// to both ways (lib/ai). Static: written at build time, read by assistants and the MCP server.
import type { APIRoute } from "astro";
import { records, type RecordDoc } from "../lib/ai";
import { SITE } from "../lib/site";

export function getStaticPaths() {
  return records().map((doc) => ({ params: { record: doc.json.slice(SITE.url.length + 1).replace(/\.json$/, "") }, props: { doc } }));
}

export const GET: APIRoute = ({ props }) =>
  new Response(JSON.stringify((props as { doc: RecordDoc }).doc), { headers: { "content-type": "application/json; charset=utf-8" } });
