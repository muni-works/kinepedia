// The saved text of every source a bill of materials graph cites (docs/graph.md), and the check
// that every edge's quote is in it. The build runs the check offline, so a quote is held to the
// text that was read, not to whatever the page says today (drift is scripts/check-claims.mjs).
//
// Where: data/graph/<vendor>/<model>.yaml → research/bom/<vendor>-<model>/sources/<source id>.txt
//        data/graph/<vendor>/_maker.yaml → research/bom/<vendor>/sources/<source id>.txt
//
// A saved file is a header of `key: value` lines, a line `---`, then one or more sections, each
// opened by a line `==== <how the text was made> ====`. A PDF whose tables come out differently
// by reading order and by layout keeps both extractions as two sections. Header keys:
//   source     the source id in the graph file
//   url        the url it was read from; must equal the graph file's sources[id].url
//   retrieved  the day it was read; must equal sources[id].retrieved
//   read with  how it was fetched (plain curl, the in-app browser, …)
//   document   what came back: media type, size in bytes, sha256 of the bytes
//
// Save a source (the file you fetched stays outside the repo; only its text is kept):
//   npx tsx scripts/graph-text.ts save <graph.yaml> <source id> <fetched file> --read-with "<how>"
//       [--extraction default,layout]   for a PDF: pdftotext's reading order and/or -layout
//       [--html]                        for a saved HTML page: tags stripped
//   anything else (a .txt or .md as served, page text copied from the in-app browser) is kept as is
// Check every graph:  npx tsx scripts/graph-text.ts check   (npm run validate does this too)
import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { parse } from "yaml";
import { isMakerFile } from "../src/lib/graph-merge.js";

const root = resolve(import.meta.dirname, "..");
const graphDir = join(root, "data", "graph");

type Source = { url: string; retrieved?: string; extraction?: "text" | "image" };
type Edge = { from: string; relation: string; to?: string; source: string; quote: string; at?: string; note?: string; more?: { quote: string }[] };
type Graph = { robot?: string; sources: Record<string, Source>; edges: Edge[] };
export type Saved = { header: Record<string, string>; sections: { how: string; text: string }[] };

/** research/bom/<vendor>-<model>/sources for a graph file */
export const textDir = (graphFile: string) => {
  const id = relative(graphDir, graphFile).replace(/\.yaml$/, "");
  // a maker's shared file keeps its text once, at research/bom/<vendor>/sources
  return join(root, "research", "bom", isMakerFile(id) ? dirname(id) : id.split("/").join("-"), "sources");
};

const SECTION = /^==== (.+) ====$/;

export const readSaved = (file: string): Saved => {
  const lines = readFileSync(file, "utf8").split("\n");
  const end = lines.indexOf("---");
  if (end < 0) throw new Error("no `---` line after the header");
  const header = Object.fromEntries(
    lines.slice(0, end).filter(Boolean).map((l) => {
      const i = l.indexOf(": ");
      return [l.slice(0, i), l.slice(i + 2)];
    }),
  );
  const sections: Saved["sections"] = [];
  for (const l of lines.slice(end + 1)) {
    const m = l.match(SECTION);
    if (m) sections.push({ how: m[1], text: "" });
    else if (sections.length) sections[sections.length - 1].text += l + "\n";
    else if (l.trim()) throw new Error("text before the first `==== … ====` line");
  }
  if (!sections.length) throw new Error("no `==== … ====` section");
  return { header, sections };
};

const squash = (s: string) => s.replace(/\s+/g, "");

/**
 * Is the quote in the text? Whitespace is ignored (PDF text breaks lines and pads table cells).
 * A quote of table cells joined with " ... " passes if each piece is there, in order, in the same
 * text. Nothing else is forgiven: no case folding, no punctuation or width normalisation.
 */
export const quoted = (quote: string, text: string) => {
  const t = squash(text);
  let at = 0;
  for (const piece of quote.split(" ... ").map(squash)) {
    if (!piece) return false;
    const i = t.indexOf(piece, at);
    if (i < 0) return false;
    at = i + piece.length;
  }
  return true;
};

/** everything wrong with one graph's saved text: missing or stale files, quotes not found */
export const checkGraphText = (graphFile: string, doc: Graph): string[] => {
  const errors: string[] = [];
  const dir = textDir(graphFile);
  const rel = (f: string) => relative(root, f);
  const saved = new Map<string, Saved>();
  // a source read from photographs (`extraction: image`) has no text to save: its quotes are the
  // markings as printed, each edge says the page and that it was read from a photo
  const images = new Set(Object.entries(doc.sources).filter(([, s]) => s.extraction === "image").map(([id]) => id));
  for (const [id, src] of Object.entries(doc.sources)) {
    if (images.has(id)) continue;
    const file = join(dir, `${id}.txt`);
    if (!existsSync(file)) {
      errors.push(`source "${id}" has no saved text at ${rel(file)}; save it with scripts/graph-text.ts`);
      continue;
    }
    let s: Saved;
    try {
      s = readSaved(file);
    } catch (e) {
      errors.push(`${rel(file)}: ${(e as Error).message}`);
      continue;
    }
    if (s.header.source !== id) errors.push(`${rel(file)}: header says source "${s.header.source}", not "${id}"`);
    if (s.header.url !== src.url) errors.push(`${rel(file)}: read from ${s.header.url}, but the graph cites ${src.url}`);
    if (s.header.retrieved !== String(src.retrieved)) errors.push(`${rel(file)}: retrieved ${s.header.retrieved}, but the graph says ${src.retrieved}`);
    saved.set(id, s);
  }
  if (existsSync(dir))
    for (const f of readdirSync(dir).filter((f) => f.endsWith(".txt")))
      if (!(basename(f, ".txt") in doc.sources)) errors.push(`${rel(join(dir, f))}: saved text for a source the graph doesn't cite`);
  doc.edges.forEach((e, i) => {
    if (images.has(e.source) && !(e.at && e.note))
      errors.push(`edges[${i}] (${e.from} ${e.relation}${e.to ? ` ${e.to}` : ""}): "${e.source}" is read from photos, so the edge needs \`at\` (the page) and a \`note\` saying what was read`);
    const s = saved.get(e.source);
    if (!s) return;
    for (const q of [e.quote, ...(e.more ?? []).map((m) => m.quote)])
      if (!s.sections.some((sec) => quoted(q, sec.text)))
        errors.push(`edges[${i}] (${e.from} ${e.relation}${e.to ? ` ${e.to}` : ""}): quote not in the saved text of "${e.source}" (${rel(join(dir, `${e.source}.txt`))}): ${q}`);
  });
  return errors;
};

// ---- saving ----

export const htmlText = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, "\n")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    // numeric entities (SEC EDGAR pages write every curly quote as &#8217;)
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, "&")
    .split("\n")
    .map((l) => l.replace(/[ \t]+/g, " ").trim())
    .filter(Boolean)
    .join("\n");

// pdftotext prints its version on stderr
const pdftotextVersion = () => spawnSync("pdftotext", ["-v"], { encoding: "utf8" }).stderr.split("\n")[0].trim() || "pdftotext";
const pdf = (file: string, layout: boolean) => execFileSync("pdftotext", [...(layout ? ["-layout"] : []), file, "-"], { maxBuffer: 1 << 28 }).toString();

const save = (args: string[]) => {
  const opt = (k: string) => (args.includes(k) ? args[args.indexOf(k) + 1] : undefined);
  const [graphArg, id, input] = args.filter((a, i) => !a.startsWith("--") && !(i && ["--read-with", "--extraction"].includes(args[i - 1])));
  const readWith = opt("--read-with");
  if (!graphArg || !id || !input || !readWith) throw new Error("usage: save <graph.yaml> <source id> <fetched file> --read-with \"<how>\" [--extraction default,layout | --html]");
  const graphFile = resolve(graphArg);
  const src = (parse(readFileSync(graphFile, "utf8")) as Graph).sources[id];
  if (!src) throw new Error(`${relative(root, graphFile)} cites no source "${id}"`);
  const bytes = readFileSync(input);
  const isPdf = bytes.subarray(0, 5).toString() === "%PDF-";
  const html = args.includes("--html");
  const type = isPdf ? "application/pdf" : html ? "text/html" : "text/plain";
  let sections: Saved["sections"];
  if (isPdf) {
    const v = pdftotextVersion();
    sections = (opt("--extraction") ?? "default").split(",").map((x) => {
      if (x !== "default" && x !== "layout") throw new Error(`unknown extraction "${x}"`);
      return { how: x === "layout" ? `${v}, -layout` : v, text: pdf(input, x === "layout") };
    });
  } else sections = [html ? { how: "HTML, tags stripped (scripts/graph-text.ts)", text: htmlText(bytes.toString("utf8")) } : { how: "as served", text: bytes.toString("utf8") }];
  const header = [
    `source: ${id}`,
    `url: ${src.url}`,
    `retrieved: ${src.retrieved}`,
    `read with: ${readWith}`,
    `document: ${type}, ${statSync(input).size} bytes, sha256 ${createHash("sha256").update(bytes).digest("hex")}`,
  ];
  // a section line inside the text itself would split it; none is expected, but refuse rather than guess
  // (a `---` line in the text is harmless: only the first one, which ends the header, is read as one)
  for (const s of sections) if (s.text.split("\n").some((l) => SECTION.test(l))) throw new Error("the text has a line that looks like a section marker");
  const out = join(textDir(graphFile), `${id}.txt`);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, [...header, "---", ...sections.flatMap((s) => [`==== ${s.how} ====`, s.text.replace(/\n+$/, "")]), ""].join("\n"));
  console.log(`saved ${relative(root, out)} (${sections.length} section${sections.length > 1 ? "s" : ""})`);
};

const yamlFiles = (d: string): string[] =>
  existsSync(d) ? readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? yamlFiles(join(d, e.name)) : e.name.endsWith(".yaml") ? [join(d, e.name)] : [])) : [];

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) {
  const [cmd, ...rest] = process.argv.slice(2);
  if (cmd === "save") save(rest);
  else if (cmd === "check") {
    let bad = 0;
    for (const f of yamlFiles(graphDir)) {
      const errors = checkGraphText(f, parse(readFileSync(f, "utf8")) as Graph);
      bad += errors.length;
      for (const e of errors) console.error(`✗ ${relative(root, f)}: ${e}`);
    }
    console.log(bad ? `${bad} problem(s)` : "every graph quote is in its saved text");
    if (bad) process.exit(1);
  } else throw new Error("usage: graph-text.ts save … | check");
}
