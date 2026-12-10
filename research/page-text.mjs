// Prints a page's text as the quote checker reads it, before normalising, so a researcher can
// copy quotes verbatim: node research/page-text.mjs <url> [grep words...]
// Goes through the project's fetcher (user agent, robots.txt, no retries).
import { get, getBytes } from "../scripts/fetch/fetcher.mjs";
import { fetchable, htmlText } from "./verify.mjs";
import { execFileSync } from "node:child_process";
import { writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const layout = process.argv.includes("--layout");
const [url, ...words] = process.argv.slice(2).filter((a) => a !== "--layout");
const res = await getBytes(fetchable(url));
if (!res.ok) {
  console.error(`fetch failed: ${res.status || res.skipped}`);
  process.exit(1);
}
let text;
if (res.type.includes("pdf") || res.bytes.subarray(0, 5).toString() === "%PDF-") {
  const f = join(tmpdir(), `pt-${process.pid}.pdf`);
  writeFileSync(f, res.bytes);
  text = execFileSync("pdftotext", ["-q", ...(layout ? ["-layout"] : []), f, "-"], { maxBuffer: 1 << 28 }).toString();
  rmSync(f);
} else text = res.type.includes("text/plain") ? res.bytes.toString("utf8") : htmlText(res.bytes.toString("utf8"));
const lines = text.split(/\n/).map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
const re = words.length ? new RegExp(words.join("|"), "i") : null;
for (const l of lines) if (!re || re.test(l)) console.log(l);
