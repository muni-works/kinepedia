// /llms.txt (llmstxt.org): what the site is, the licence, how to cite, the lists and the JSON. lib/llms.
import type { APIRoute } from "astro";
import { llmsTxt } from "../lib/llms";

export const GET: APIRoute = () => new Response(llmsTxt(), { headers: { "content-type": "text/plain; charset=utf-8" } });
