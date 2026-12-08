// Links robot entries to part records. A robot record lists chips, sensors, models and software
// under the label its source uses; a part record (data/parts/<kind>/<slug>.yaml) lists the labels
// that mean that part. This sets `part: <id>` on every entry whose label is one of a part's
// aliases and that has no part yet. It never guesses: add the label to the part's aliases first.
//   npx tsx scripts/link-parts.ts          link, and list labels no part claims
//   npx tsx scripts/link-parts.ts --check  change nothing
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const KINDS = ["chips", "sensors", "models", "software"] as const;
const check = process.argv.includes("--check");
const yamlFiles = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? yamlFiles(join(dir, e.name)) : e.name.endsWith(".yaml") ? [join(dir, e.name)] : []));
const key = (s: string) => s.trim().toLowerCase();

const byAlias: Record<string, Map<string, string>> = Object.fromEntries(KINDS.map((k) => [k, new Map()]));
for (const file of yamlFiles(join(root, "data", "parts"))) {
  const p = parse(readFileSync(file, "utf8")) as { id: string; kind: string; aliases: string[] };
  for (const a of p.aliases) byAlias[p.kind].set(key(a), p.id);
}

let linked = 0;
const loose: Record<string, Set<string>> = Object.fromEntries(KINDS.map((k) => [k, new Set()]));
for (const file of yamlFiles(join(root, "data", "robots"))) {
  const text = readFileSync(file, "utf8");
  const doc = parse(text) as Record<string, { part?: string; options?: unknown[]; label: string }[] | undefined>;
  // entries are written "  - label: …" under their kind's key; walk the lines to add "part:" in place
  const lines = text.split("\n");
  let kind: string | null = null;
  let index = -1;
  const out: string[] = [];
  for (const line of lines) {
    const top = line.match(/^([a-z_]+):/);
    if (top) (kind = (KINDS as readonly string[]).includes(top[1]) ? top[1] : null), (index = -1);
    // an entry starts at two spaces; deeper "- part:" lines are an entry's options
    const item = kind ? line.match(/^( {2})- (label|part|maker|where|source|quote):/) : null;
    if (item) {
      index++;
      const entry = doc[kind!]?.[index];
      const id = entry && !entry.part && !entry.options ? byAlias[kind!].get(key(entry.label)) : undefined;
      if (entry && !entry.part && !entry.options && !id) loose[kind!].add(entry.label);
      if (id) {
        out.push(`${item[1]}- part: ${id}`, `${item[1]}  ${line.slice(item[1].length + 2)}`);
        linked++;
        continue;
      }
    }
    out.push(line);
  }
  if (!check && out.length !== lines.length) writeFileSync(file, out.join("\n"));
}
console.log(`${linked} entr${linked === 1 ? "y" : "ies"} ${check ? "would be" : ""} linked`);
for (const k of KINDS) console.log(`${k}: ${loose[k].size} labels with no part`);
