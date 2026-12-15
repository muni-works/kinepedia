// The change log: what every sourced fact was, and when it changed.
//
//   npm run history                    compare the records to data/history/snapshot.json, append an
//                                      event per difference to data/history/<year>.jsonl, rewrite
//                                      the snapshot. Run it after any data change, before commit.
//                                      A second run appends nothing.
//   npm run history -- --forget <id>   a record taken out for scope (a person's own project): drop
//                                      every event that names it and leave no record-removed. The
//                                      one exception to append-only. Run it in place of the plain run.
//   npm run history -- --backfill      once, on an empty log: replay the git history of data/
//                                      (first parent, oldest first) through the same diff, dated by
//                                      commit. Already done; the log stands on its own after it.
//
// What counts as a fact and how paths are made: scripts/history-core.ts. The log never comes from
// git at build time: the repo's history may be rewritten and CI clones shallow.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { parse } from "yaml";
import { MAKER_FILE, isMakerFile, withMaker } from "../src/lib/graph-merge.js";
import { diff, facts, fileRecord, graphFacts, graphRobot, recordKey, sortSnapshot, splitKey, type HistoryEvent, type Snapshot } from "./history-core.js";

const root = resolve(import.meta.dirname, "..");
const dir = join(root, "data", "history");
const snapPath = join(dir, "snapshot.json");
const DATA_DIRS = ["data/robots", "data/actuators", "data/hands", "data/drivers", "data/teleop", "data/vendors"];
// graph files add their edges to their robot's facts; they are not records of their own
const GRAPH_DIR = "data/graph";

const yamlFiles = (d: string): string[] =>
  existsSync(d)
    ? readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? yamlFiles(join(d, e.name)) : e.name.endsWith(".yaml") ? [join(d, e.name)] : []))
    : [];

/** build a snapshot from (path, text) pairs */
const snapshotOf = (files: [string, string][]): Snapshot => {
  const s: Snapshot = {};
  for (const [path, text] of files) {
    let doc: any;
    try {
      doc = parse(text);
    } catch {
      continue;
    }
    const rec = fileRecord(path, doc);
    if (rec) s[recordKey(rec.kind, rec.id)] = facts(rec.kind, doc);
  }
  const makerOf = (path: string) => {
    const text = files.find(([p]) => p === join(dirname(path), `${MAKER_FILE}.yaml`))?.[1];
    try {
      return text ? parse(text) : undefined;
    } catch {
      return undefined;
    }
  };
  // merged after every record is read, into the robot's own facts; a graph whose robot has no
  // record is left out (the validator refuses it anyway)
  for (const [path, text] of files) {
    let doc: any;
    try {
      doc = parse(text);
    } catch {
      continue;
    }
    // a maker's shared file is not a robot's: its edges reach each robot through that robot's graph
    if (isMakerFile(path)) continue;
    const robot = graphRobot(path, doc);
    const key = robot && recordKey("robot", robot);
    if (key && s[key]) Object.assign(s[key], graphFacts(withMaker(doc, makerOf(path))));
  }
  return sortSnapshot(s);
};

const current = (): Snapshot =>
  snapshotOf([...DATA_DIRS, GRAPH_DIR].flatMap((d) => yamlFiles(join(root, d))).map((f) => [relative(root, f), readFileSync(f, "utf8")] as [string, string]));

// ---- the log on disk ----

const KEYS = ["date", "kind", "id", "type", "path", "old", "new", "old_url", "new_url"] as const;
const line = (e: HistoryEvent) => JSON.stringify(Object.fromEntries(KEYS.filter((k) => e[k] !== undefined).map((k) => [k, e[k]])));
const logFiles = () => (existsSync(dir) ? readdirSync(dir).filter((f) => /^\d{4}\.jsonl$/.test(f)).sort() : []);
const readLog = (): HistoryEvent[] =>
  logFiles().flatMap((f) =>
    readFileSync(join(dir, f), "utf8")
      .split("\n")
      .filter(Boolean)
      .map((l) => JSON.parse(l) as HistoryEvent),
  );
const append = (events: HistoryEvent[]) => {
  mkdirSync(dir, { recursive: true });
  const byYear = new Map<string, string[]>();
  for (const e of events) byYear.set(e.date.slice(0, 4), [...(byYear.get(e.date.slice(0, 4)) ?? []), line(e)]);
  for (const [y, lines] of byYear) {
    const f = join(dir, `${y}.jsonl`);
    const had = existsSync(f) ? readFileSync(f, "utf8") : "";
    writeFileSync(f, had + lines.join("\n") + "\n");
  }
};
const rewriteLog = (events: HistoryEvent[]) => {
  for (const f of logFiles()) writeFileSync(join(dir, f), "");
  append(events);
  for (const f of logFiles()) if (!readFileSync(join(dir, f), "utf8")) writeFileSync(join(dir, f), "");
};
const writeSnapshot = (s: Snapshot) => {
  mkdirSync(dir, { recursive: true });
  writeFileSync(snapPath, JSON.stringify(sortSnapshot(s), null, 1) + "\n");
};
const readSnapshot = (): Snapshot => (existsSync(snapPath) ? JSON.parse(readFileSync(snapPath, "utf8")) : {});

/** today in UTC, never before the last logged date, so the log stays in order */
const today = (log: HistoryEvent[]) => {
  const d = new Date().toISOString().slice(0, 10);
  const last = log.at(-1)?.date ?? "";
  return d < last ? last : d;
};

const count = (events: HistoryEvent[]) => Object.entries(events.reduce<Record<string, number>>((m, e) => ((m[e.type] = (m[e.type] ?? 0) + 1), m), {})).map(([t, n]) => `${n} ${t}`).join(", ") || "nothing";

// ---- backfill from git, once ----

const git = (args: string[], input?: string) => execFileSync("git", args, { cwd: root, input, maxBuffer: 1 << 30 });

/** every record file's text at a commit, through one `git cat-file --batch` */
const filesAt = (sha: string): [string, string][] => {
  const paths = git(["ls-tree", "-r", "--name-only", sha, "--", ...DATA_DIRS]).toString().split("\n").filter((p) => p.endsWith(".yaml"));
  if (!paths.length) return [];
  const out = git(["cat-file", "--batch"], paths.map((p) => `${sha}:${p}`).join("\n") + "\n");
  const files: [string, string][] = [];
  let at = 0;
  for (const p of paths) {
    const nl = out.indexOf(10, at);
    const header = out.subarray(at, nl).toString();
    const size = Number(header.split(" ")[2]);
    files.push([p, out.subarray(nl + 1, nl + 1 + size).toString("utf8")]);
    at = nl + 1 + size + 1;
  }
  return files;
};

const backfill = () => {
  if (readLog().length || existsSync(snapPath)) throw new Error("the log already has events; --backfill runs once, on an empty log");
  const now = current();
  const commits = git(["log", "--first-parent", "--reverse", "--format=%H %cI", "HEAD", "--", ...DATA_DIRS])
    .toString()
    .trim()
    .split("\n")
    .map((l) => {
      const [sha, iso] = l.split(" ");
      return { sha, date: new Date(iso).toISOString().slice(0, 10) };
    });

  // names that only ever lived in records taken out (one-person or one-off projects, renames):
  // no event may carry them, so a removed record's maker and people never reach the log
  const gone = new Map<string, Set<string>>();
  let prev: Snapshot = {};
  const events: HistoryEvent[] = [];
  let last = "";
  for (const c of commits) {
    const files = filesAt(c.sha);
    for (const [p, text] of files) {
      let doc: any;
      try {
        doc = parse(text);
      } catch {
        continue;
      }
      const rec = fileRecord(p, doc);
      if (!rec || now[recordKey(rec.kind, rec.id)]) continue;
      const names = gone.get(recordKey(rec.kind, rec.id)) ?? new Set<string>();
      for (const n of [doc?.vendor, doc?.model, doc?.name, ...(JSON.stringify(doc).match(/"maker":"[^"]+"/g) ?? []).map((m) => m.slice(9, -1))]) if (typeof n === "string" && n.trim()) names.add(n.trim());
      gone.set(recordKey(rec.kind, rec.id), names);
    }
    const snap = snapshotOf(files);
    const date = c.date < last ? last : c.date;
    last = date;
    events.push(...diff(prev, snap, date));
    prev = snap;
  }

  // a gone record's name is still fine where a current record carries it too (a university that
  // has other robots on record); check by whole word against the current data's own text
  const currentText = DATA_DIRS.flatMap((d) => yamlFiles(join(root, d))).map((f) => readFileSync(f, "utf8")).join("\n").toLowerCase();
  const word = (n: string) => new RegExp(`(^|[^\\p{L}\\p{N}])${n.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^\\p{L}\\p{N}])`, "u");
  const banned = [...new Set([...gone.values()].flatMap((s) => [...s]))].filter((n) => !word(n).test(currentText)).map(word);

  // the same for list entries (used_in, actuators, on-board) that were dropped with them: an
  // entry whose name is nowhere in the current data leaves no trace, added or removed
  const goneEntry = (e: HistoryEvent) => e.path?.includes("[") && !e.path.startsWith("prices[") && !e.path.startsWith("stock[") && !currentText.includes(String(e.old ?? e.new).toLowerCase());
  const kept = events.filter((e) => now[recordKey(e.kind, e.id)] && !goneEntry(e) && !banned.some((re) => re.test(line(e).toLowerCase())));
  append(kept);
  writeSnapshot(prev);
  console.log(`backfill: ${commits.length} commits, ${events.length} events, kept ${kept.length} (${count(kept)}); left out ${events.length - kept.length} for records no longer on record`);
};

// ---- main ----

const args = process.argv.slice(2);
if (args.includes("--backfill")) backfill();

const forget = args.includes("--forget") ? args[args.indexOf("--forget") + 1] : undefined;
if (forget) {
  const log = readLog();
  const keep = log.filter((e) => e.id !== forget);
  rewriteLog(keep);
  const snap = readSnapshot();
  for (const k of Object.keys(snap)) if (splitKey(k).id === forget) delete snap[k];
  writeSnapshot(snap);
  console.log(`forgot ${forget}: dropped ${log.length - keep.length} event(s)`);
}

const log = readLog();
const before = readSnapshot();
const after = current();
const events = diff(before, after, today(log));
if (forget) {
  const left = events.filter((e) => e.id === forget && e.type === "record-removed");
  if (left.length) throw new Error(`${forget} is still in the snapshot`);
}
if (events.length) append(events);
writeSnapshot(after);
console.log(`history: ${count(events)}`);
