# Kinepedia for AI assistants: JSON, llms.txt and the MCP server

Three ways in, all read-only and built from the same records as the pages. The public page is
[/about/ai/](https://kinepedia.com/about/ai/) (`src/pages/about/ai.astro`).

## What is built

| Address | Built by | What |
| --- | --- | --- |
| `/<page>.json` | `src/pages/[...record].json.ts` | one file per record, beside its page: `/robots/unitree-g1/` → `/robots/unitree-g1.json`, `/actuators/robstride/rs03/` → `/actuators/robstride/rs03.json`, `/chips/jetson-orin-nx.json`, `/vendors/unitree.json` |
| `/records.json` | `src/pages/records.json.ts` | the index: kind, id, name, maker, aliases, summary, page URL, JSON URL |
| `/llms.txt`, `/llms-full.txt` | `src/pages/llms*.txt.ts`, `src/lib/llms.ts` | the llmstxt.org guide; the full one adds a line per record |
| `/mcp` | `worker/mcp.ts`, `worker/mcp-core.ts` | the MCP server |

`src/lib/ai.ts` makes each record's JSON: the record as stored in `data/`, with `source_url` added
beside every `source` key, the canonical `url`, the `license` block (from `data/LICENSE.md`), and
`related`, the records it links to and the records that link to it (a robot's actuators and
parts; an actuator's robots, hands and drivers; a part's robots). A robot with a supply-chain
graph (`data/graph`) carries it as `supply_chain`.

Why beside the page and not under `/api/`: the JSON address is the page address plus `.json`, so
anyone holding a Kinepedia link can get its data without a lookup; and `/api/*` already runs the
alerts Worker first, so static files there would never be served as files.

## The MCP server

Streamable HTTP on `/mcp`, stateless: each POST builds a fresh `McpServer` (the official
`@modelcontextprotocol/sdk`, its web-standard transport) and answers in plain JSON. No sessions, no
Durable Object, no `nodejs_compat`, no sign-in. The tools read `/records.json` (kept per isolate for
five minutes) and at most two record files per call, from the Worker's own assets binding, so a
call costs one or two subrequests and nothing outside the Worker.

Tools: `search`, `get_record`, `robot_parts`, `compare`, `where_used`. Each answer carries
kinepedia.com URLs and the credit line. A browser GETting `/mcp` is sent to `/about/ai/`.

It is in `wrangler.watch.jsonc` (what deploys): `run_worker_first` has `/mcp` and `/mcp/`. The
static-only `wrangler.jsonc` has no Worker, so no MCP.

## Trying it locally

```bash
npm run build
npx wrangler@4.86.0 dev --local -c wrangler.watch.jsonc --port 8799
node scripts/mcp-smoke.mjs http://localhost:8799/mcp
```

Or the inspector: `npx @modelcontextprotocol/inspector`, transport Streamable HTTP, URL
`http://localhost:8799/mcp`.

## Cloudflare, when it goes live

Nothing to set up for it to work: same Worker, same custom domain. Worth doing in the dashboard:

- a rate-limiting rule on `kinepedia.com/mcp` (for example 60 requests a minute per IP), since
  every call runs the Worker;
- watch Workers requests on the plan after launch: each MCP call is one Worker request.
