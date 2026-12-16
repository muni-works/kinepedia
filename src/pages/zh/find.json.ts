// The zh edition's find index: the same entries, each address moved into /zh/ where the page has a zh
// copy, so a search on a zh page stays in the zh edition (the middleware only rewrites HTML).
import type { APIRoute } from "astro";
import { findEntries } from "../find.json";
import { hasZh, zhPath } from "../../lib/editions";

export const GET: APIRoute = () =>
  new Response(JSON.stringify(findEntries().map((e) => (hasZh(e.h) ? { ...e, h: zhPath(e.h) } : e))), { headers: { "content-type": "application/json" } });
