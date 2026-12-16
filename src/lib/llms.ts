// The text guides for language models (llmstxt.org): /llms.txt says what the site is, the licence,
// how to cite and where the lists and the JSON are; /llms-full.txt adds one line per record.
import { AI_PAGE, CITE, LICENSE, LLMS_FULL_TXT, MCP_PATH, RECORDS_JSON, records, type Kind, type RecordDoc } from "./ai";
import { ACTUATORS, CHANGES, DRIVERS, HANDS, LEARN, ROBOTS, SUPPLIERS, TELEOP, VENDORS, GLOSSARY, partsHref } from "./routes";
import { PART_KINDS } from "./parts";
import { SITE } from "./site";

const u = (p: string) => `${SITE.url}${p}`;
const KINDS: { kind: Kind; title: string; list: string }[] = [
  { kind: "robot", title: "Robots", list: ROBOTS },
  { kind: "actuator", title: "Actuators", list: ACTUATORS },
  { kind: "hand", title: "Hands and grippers", list: HANDS },
  { kind: "driver", title: "Motor drivers", list: DRIVERS },
  { kind: "teleop", title: "Teleoperation gear", list: TELEOP },
  { kind: "part", title: "Chips, sensors, AI models and software", list: partsHref("chips") },
  { kind: "vendor", title: "Vendors", list: VENDORS },
];

const head = () => {
  const all = records();
  const n = (k: Kind) => all.filter((r) => r.kind === k).length;
  return `# ${SITE.name}

> ${SITE.name} is ${SITE.tagline}: robots, actuators, hands and grippers, motor drivers, teleoperation gear, chips, sensors, AI models, software and the companies behind them. Every value is quoted from a named source (a vendor page, datasheet, filing or third party), with the date it was read. ${n("robot")} robots, ${n("actuator")} actuators, ${n("hand")} hands, ${n("driver")} drivers, ${n("teleop")} teleop devices, ${n("part")} parts, ${n("vendor")} vendors.

## Licence and citing

- The data is ${LICENSE.data} (${LICENSE.url}). Credit line: "${LICENSE.credit}", linking to ${SITE.url}.
- ${LICENSE.not_covered}
- ${CITE}
- Prefer the value a source states over a calculation, and say which source it came from; a value marked \`kind: derived\` was calculated by ${SITE.name}, and its note says how.

## Machine-readable data

- [Index of every record](${u(RECORDS_JSON)}): kind, id, name, maker, aliases, a one-line summary, the page URL and the JSON URL.
- Every record's page has a JSON twin: drop the trailing slash and add \`.json\`. ${u("/robots/unitree-g1/")} → ${u("/robots/unitree-g1.json")}; ${u("/actuators/robstride/rs03/")} → ${u("/actuators/robstride/rs03.json")}. Each holds the record as stored, each claim's \`source_url\`, the records it links to both ways (\`related\`), the licence, and for some robots a sourced supply chain.
- [MCP server](${u(MCP_PATH)}) (Streamable HTTP, read-only, no sign-in): search, get a record, a robot's parts, compare two records, where a part is used. [How to connect it](${u(AI_PAGE)}).
- [Every record, one line each](${u(LLMS_FULL_TXT)})
- [Source data on GitHub](https://github.com/${SITE.repo}): YAML in \`data/\`, JSON schemas in \`schema/\`.

## Lists

${KINDS.map((k) => `- [${k.title}](${u(k.list)})`).join("\n")}
${PART_KINDS.filter((k) => k.kind !== "chips").map((k) => `- [${k.title}](${u(partsHref(k.kind))})`).join("\n")}
- [Suppliers in robot supply chains](${u(SUPPLIERS)})
- [Guides](${u(LEARN)}) and [glossary](${u(GLOSSARY)})
- [Change log](${u(CHANGES)})
`;
};

const line = (r: RecordDoc) => `- [${r.name}](${r.url}) ([json](${r.json})): ${r.summary.replace(/\s+/g, " ").replace(/ ?This page lists[^.]*\./, "").trim()}`;

/** /llms.txt: the guide, and the robots by name */
export const llmsTxt = () => {
  const robots = records().filter((r) => r.kind === "robot");
  return `${head()}
## Robots

${robots.map((r) => `- [${r.name}](${r.url}) ([json](${r.json}))`).join("\n")}
`;
};

/** /llms-full.txt: the guide, then every record with its summary */
export const llmsFullTxt = () =>
  `${head()}
${KINDS.map((k) => `## ${k.title}\n\n${records().filter((r) => r.kind === k.kind).map(line).join("\n")}\n`).join("\n")}`;
