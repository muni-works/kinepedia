// Shared quote checking for research scripts: fetch a page (cached), reduce it to
// normalised text, and test whether a quote appears in it.
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, dirname } from "node:path";
import { createHash } from "node:crypto";
import { getBytes } from "../scripts/fetch/fetcher.mjs";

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

// the named entities spec tables use (CubeMars writes "m&Omega;", "&mu;H", "gcm&sup2;"), and
// every numeric one; &amp; last, so "&amp;lt;" stays as written
const ENTITIES = { nbsp: " ", lt: "<", gt: ">", quot: '"', apos: "'", Omega: "Ω", omega: "ω", ohm: "Ω", mu: "μ", micro: "µ", sup1: "¹", sup2: "²", sup3: "³", radic: "√", deg: "°", plusmn: "±", times: "×", divide: "÷", middot: "·", le: "≤", ge: "≥", asymp: "≈", ndash: "–", mdash: "—", hellip: "…", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", alpha: "α", beta: "β", theta: "θ", pi: "π", Delta: "Δ", delta: "δ", permil: "‰", frac12: "½", frac14: "¼", frac34: "¾", reg: "®", trade: "™", copy: "©" };
const decode = (s) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z][a-z0-9]*);/gi, (m, name) => ENTITIES[name] ?? m)
    .replace(/&amp;/g, "&");

export const htmlText = (html) =>
  decode(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  );

// GitHub blob pages render client-side; read the raw file instead.
export const fetchable = (url) => {
  const gh = url.match(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/blob\/(.+)$/);
  if (gh) return `https://raw.githubusercontent.com/${gh[1]}/${gh[2]}`;
  const repoRoot = url.match(/^https:\/\/github\.com\/([^/]+\/[^/#?]+)\/?(#.*)?$/);
  if (repoRoot) return `https://raw.githubusercontent.com/${repoRoot[1]}/HEAD/README.md`;
  return url;
};

const pdfText = (bytes) => {
  const file = join(cacheDir, `tmp-${process.pid}.pdf`);
  writeFileSync(file, bytes);
  try {
    return execFileSync("pdftotext", ["-q", file, "-"], { maxBuffer: 64 * 1024 * 1024 }).toString();
  } finally {
    rmSync(file, { force: true });
  }
};

// readPage(url, { fresh }) → { ok, text, status, url, cached } or { ok: false, status, error }; never throws.
// The disk cache never expires, which suits research (a page read once is the page the quote came
// from); fresh: true skips reading it, for a check of what the page says today (check-prices.mjs).
export const readPage = async (url, { fresh = false } = {}) => {
  const target = fetchable(url);
  const file = join(cacheDir, createHash("sha1").update(target).digest("hex"));
  if (!fresh && existsSync(file)) return { ok: true, text: readFileSync(file, "utf8"), cached: true };
  // the shared fetcher: our user agent, robots.txt, one request per host at a time, and a host
  // that refuses (403, 429, 503) is skipped for the rest of the run, not retried
  const res = await getBytes(target);
  if (!res.ok) return { ok: false, status: res.status, error: res.skipped ?? `HTTP ${res.status}` };
  // datasheets are often PDFs: read their text with pdftotext (poppler)
  const isPdf = res.type.includes("pdf") || /\.pdf($|\?)/i.test(target) || res.bytes.subarray(0, 5).toString() === "%PDF-";
  const body = res.bytes.toString("utf8");
  // a plain-text file (a raw GitHub README, xacro or doc) is read twice: with markup stripped as
  // if it were HTML, and as written with markdown links reduced to their text, so a quote of a
  // README's prose and a quote of its <tags> or [linked](words) both match
  const plain = !isPdf && res.type.includes("text/plain");
  const text = norm(isPdf ? pdfText(res.bytes) : htmlText(body)) + (plain ? ` ${norm(cleanQuote(body))}` : "");
  writeFileSync(file, text);
  return { ok: true, text, status: res.status, url: res.url, pdf: isPdf, cached: false };
};

export const pageText = async (url) => {
  const r = await readPage(url);
  if (!r.ok) throw new Error(r.error);
  return r.text;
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

