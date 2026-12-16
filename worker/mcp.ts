// The Kinepedia MCP server, on /mcp: Streamable HTTP, stateless (a fresh server per request, JSON
// responses, no sessions, no Durable Object), read-only, no sign-in. The tools read the static
// JSON the build writes (worker/mcp-core.ts) from the Worker's own assets. docs/mcp.md.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { z } from "zod";
import { KINDS, NotFound, compareAnswer, load, partsAnswer, recordAnswer, searchAnswer, whereUsedAnswer, type Index, type Load } from "./mcp-core";

const INSTRUCTIONS = `Kinepedia (kinepedia.com) is an open database of robot parts and the robots built from them: robots, actuators, hands and grippers, motor drivers, teleop gear, chips, sensors, AI models, software and vendors. Every value is quoted from a named source.
Start with search, then get_record for a record's values and their sources. robot_parts lists what a robot is built from; where_used is the reverse. compare puts two records side by side.
When you answer from these tools, link the record's url (a kinepedia.com page) and, for a single value, its source_url. The data is CC BY-SA 4.0: credit "Data from Kinepedia (CC BY-SA 4.0)".`;

const kind = z.enum(KINDS as [string, ...string[]]).optional().describe("only this kind of record");
const recordRef = z.string().min(1).describe('a record id ("unitree/g1", "robstride/rs03", "chips/nvidia-jetson-orin"), its kinepedia.com URL, or its name');

// the index, once per isolate for five minutes, as worker/index.ts keeps the alerts feed
let cached: { at: number; index: Index } | null = null;

const server = (loadJson: Load) => {
  const index = async () => {
    if (!cached || Date.now() - cached.at > 5 * 60e3) cached = { at: Date.now(), index: await loadJson<Index>("/records.json") };
    return cached.index;
  };
  const answer = async (fn: () => Promise<unknown>) => {
    try {
      return { content: [{ type: "text" as const, text: JSON.stringify(await fn()) }] };
    } catch (e) {
      if (e instanceof NotFound) return { content: [{ type: "text" as const, text: e.message }], isError: true };
      throw e;
    }
  };
  const read = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;
  const s = new McpServer({ name: "kinepedia", title: "Kinepedia", version: "1.0.0", websiteUrl: "https://kinepedia.com/about/ai/" }, { instructions: INSTRUCTIONS });

  s.registerTool(
    "search",
    {
      title: "Search Kinepedia",
      description: "Find robots, actuators, hands, grippers, motor drivers, teleop gear, chips, sensors, AI models, software and vendors by name, maker or kind. Returns each match's id, a one-line summary and its kinepedia.com URL.",
      inputSchema: { query: z.string().min(1).describe('words to find, e.g. "unitree humanoid", "jetson orin", "robstride actuator", "dexterous hand"'), kind, limit: z.number().int().min(1).max(50).optional().describe("at most this many results (default 10)") },
      annotations: { title: "Search Kinepedia", ...read },
    },
    ({ query, kind, limit }) => answer(async () => searchAnswer(await index(), query, kind as never, limit ?? 10)),
  );

  s.registerTool(
    "get_record",
    {
      title: "Get a record with its sources",
      description: "One record in full: every spec as its sources state it (value, unit, quote, source_url, date read), prices, documents, and the records it links to both ways, with its canonical kinepedia.com URL and licence.",
      inputSchema: { record: recordRef, kind, supply_chain: z.boolean().optional().describe("for a robot: include its sourced supply-chain graph (who designs, supplies and makes each part), when there is one") },
      annotations: { title: "Get a record", ...read },
    },
    ({ record, kind, supply_chain }) => answer(async () => recordAnswer(await load(loadJson, await index(), record, kind as never), supply_chain)),
  );

  s.registerTool(
    "robot_parts",
    {
      title: "List a robot's parts",
      description: "What a robot (or a robot hand) is built from: its actuators with counts and joints, hands, chips, sensors, AI models and software, the drivers and teleop gear documented with it, each with its source quote and kinepedia.com URL.",
      inputSchema: { robot: recordRef.describe('a robot or hand: id ("unitree/g1"), URL or name') },
      annotations: { title: "List a robot's parts", ...read },
    },
    ({ robot }) => answer(async () => partsAnswer(await load(loadJson, await index(), robot))),
  );

  s.registerTool(
    "compare",
    {
      title: "Compare two records",
      description: "Two records side by side: every spec either has (with units and source URLs), their lowest prices and what each links to. Works best for two of a kind: two actuators, two robots, two hands.",
      inputSchema: { a: recordRef, b: recordRef, kind },
      annotations: { title: "Compare two records", ...read },
    },
    ({ a, b, kind }) =>
      answer(async () => {
        const i = await index();
        const [x, y] = await Promise.all([load(loadJson, i, a, kind as never), load(loadJson, i, b, kind as never)]);
        return compareAnswer(x, y);
      }),
  );

  s.registerTool(
    "where_used",
    {
      title: "Find where a part is used",
      description: "The reverse of robot_parts: the robots and hands an actuator, chip, sensor, model or piece of software is used in; the robots a hand fits; what a driver or teleop device drives; what a vendor makes. Each with its kinepedia.com URL.",
      inputSchema: { record: recordRef, kind },
      annotations: { title: "Find where a part is used", ...read },
    },
    ({ record, kind }) => answer(async () => whereUsedAnswer(await load(loadJson, await index(), record, kind as never))),
  );
  return s;
};

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
  "access-control-allow-headers": "content-type, accept, authorization, mcp-session-id, mcp-protocol-version, last-event-id",
  "access-control-expose-headers": "mcp-session-id, mcp-protocol-version",
  "access-control-max-age": "86400",
};

/** /mcp: one JSON-RPC request in, one JSON response out. `assets` fetches the site's own files. */
export const handleMcp = async (req: Request, assets: Fetcher): Promise<Response> => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  // a browser opening /mcp gets sent to the page that explains it
  if (req.method === "GET" && (req.headers.get("accept") ?? "").includes("text/html")) return Response.redirect(new URL("/about/ai/", req.url).toString(), 302);
  const loadJson: Load = async <T>(path: string) => {
    const res = await assets.fetch(new Request(`https://assets.local${path}`));
    if (res.status === 404) throw new NotFound(`No file at ${path}.`);
    if (!res.ok) throw new Error(`${path}: ${res.status}`);
    return (await res.json()) as T;
  };
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server(loadJson).connect(transport);
  const res = await transport.handleRequest(req);
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(CORS)) headers.set(k, v);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
};
