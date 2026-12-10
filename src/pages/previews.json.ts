// The hover card's data: every actuator, robot, vendor and part page's preview (lib/card
// allPreviews), keyed by its address. Fetched by HoverCard the first time a link to a record is
// pointed at, so pages don't carry it.
import type { APIRoute } from "astro";
import { allPreviews } from "../lib/card";

export const GET: APIRoute = () => new Response(JSON.stringify(allPreviews()), { headers: { "content-type": "application/json" } });
