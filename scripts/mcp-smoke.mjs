// Calls every tool of the MCP server (worker/mcp.ts) with the official client, and prints a
// short line per answer. Against wrangler dev by default:
//   npm run build && npx wrangler@4.86.0 dev --local -c wrangler.watch.jsonc --port 8799
//   node scripts/mcp-smoke.mjs [http://localhost:8799/mcp]
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const url = new URL(process.argv[2] ?? "http://localhost:8799/mcp");
const client = new Client({ name: "kinepedia-smoke", version: "1.0.0" });
await client.connect(new StreamableHTTPClientTransport(url));
const { tools } = await client.listTools();
console.log(`tools: ${tools.map((t) => t.name).join(", ")}\n`);

const show = (v, n = 1400) => (v.length > n ? `${v.slice(0, n)}… (${v.length} chars)` : v);
const calls = [
  ["search", { query: "unitree humanoid", limit: 5 }],
  ["search", { query: "jetson orin", kind: "part", limit: 3 }],
  ["get_record", { record: "robstride/rs03" }],
  ["get_record", { record: "https://kinepedia.com/robots/unitree-g1/", supply_chain: true }],
  ["robot_parts", { robot: "Unitree G1" }],
  ["compare", { a: "robstride/rs03", b: "robstride/rs04" }],
  ["where_used", { record: "robstride/rs03" }],
  ["where_used", { record: "nvidia jetson orin nx" }],
  ["search", { query: "dexterous hand", kind: "hand", limit: 3 }],
  ["get_record", { record: "G1" }],
  ["get_record", { record: "no such robot zzz" }],
];
let failed = 0;
for (const [name, args] of calls) {
  const res = await client.callTool({ name, arguments: args });
  const text = res.content.map((c) => c.text).join("");
  if (res.isError && !["G1", "no such robot zzz"].includes(args.record)) failed++;
  console.log(`## ${name} ${JSON.stringify(args)}${res.isError ? " [error]" : ""}\n${show(text)}\n`);
}
await client.close();
process.exit(failed ? 1 : 0);
