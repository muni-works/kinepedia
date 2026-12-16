// /llms-full.txt: /llms.txt, then every record on one line with its summary, page and JSON. lib/llms.
import type { APIRoute } from "astro";
import { llmsFullTxt } from "../lib/llms";

export const GET: APIRoute = () => new Response(llmsFullTxt(), { headers: { "content-type": "text/plain; charset=utf-8" } });
