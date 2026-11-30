// Shared quote checking for research scripts: fetch a page (cached), reduce it to
// normalised text, and test whether a quote appears in it.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { createHash } from "node:crypto";

const repo = join(dirname(new URL(import.meta.url).pathname), "..");
const cacheDir = join(repo, "cad-src/.page-cache");
mkdirSync(cacheDir, { recursive: true });

export const norm = (s) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[‘’´`]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[‐‑‒–—−]/g, "-")
    .replace(/×/g, " x ")
    // keep letters and digits in any script (Chinese quotes must survive)
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

export const htmlText = (html) =>
  html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'");

// GitHub blob pages render client-side; read the raw file instead.
export const fetchable = (url) => {
  const gh = url.match(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/blob\/(.+)$/);
  if (gh) return `https://raw.githubusercontent.com/${gh[1]}/${gh[2]}`;
  const repoRoot = url.match(/^https:\/\/github\.com\/([^/]+\/[^/#?]+)\/?(#.*)?$/);
  if (repoRoot) return `https://raw.githubusercontent.com/${repoRoot[1]}/HEAD/README.md`;
  return url;
};

export const pageText = async (url) => {
  const target = fetchable(url);
  const file = join(cacheDir, createHash("sha1").update(target).digest("hex"));
  if (existsSync(file)) return readFileSync(file, "utf8");
  const res = await fetch(target, { redirect: "follow", signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = norm(htmlText(await res.text()));
  writeFileSync(file, text);
  return text;
};

// A quote passes if its words appear on the page in order, allowing a few extra words
// between them (citation markers, primes, math markup). Markdown link syntax and table
// pipes in the quote are ignored. Fragments split by "..." are checked separately.
const MAX_GAP = 4;
export const cleanQuote = (q) => q.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\*\*|\|/g, " ");
export const inOrder = (words, text) => {
  const tokens = text.split(" ");
  for (let start = 0; start < tokens.length; start++) {
    if (tokens[start] !== words[0]) continue;
    let at = start;
    let ok = true;
    for (const w of words.slice(1)) {
      let next = -1;
      for (let k = at + 1; k <= Math.min(tokens.length - 1, at + 1 + MAX_GAP); k++)
        if (tokens[k] === w) {
          next = k;
          break;
        }
      if (next < 0) {
        ok = false;
        break;
      }
      at = next;
    }
    if (ok) return true;
  }
  return false;
};
export const found = (quote, text) => {
  const parts = cleanQuote(quote)
    .split(/\.\.\.|…/)
    .map(norm)
    .filter((p) => p.length >= 6);
  const squashed = text.replace(/ /g, "");
  return (
    parts.length > 0 &&
    parts.every((p) => text.includes(p) || inOrder(p.split(" "), text) || (p.length >= 20 && squashed.includes(p.replace(/ /g, ""))))
  );
};

