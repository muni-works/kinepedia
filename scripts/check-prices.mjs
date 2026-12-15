// Stale-price check: re-reads the page behind every price on the site and sorts each into
//
//   ok         the quote is still on the page (or the amount is in the page's shop data)
//   changed    the page is up but the quote is gone: the price (or the listing) likely changed.
//              A new price is suggested from the store's own data where it can be read (Shopify
//              /products/<handle>.js, schema.org JSON-LD) or, failing that, the prices printed on
//              the page near the old one. Suggestions are never written.
//   gone       the page is gone: HTTP 404/410, a redirect to the site's home page, or a "not found" page
//   blocked    the page couldn't be read: the store refused (403/429/503), robots.txt, a timeout, another error
//   unchecked  nothing to check by fetching: no quote, an image source, or a quote held by a browser
//              read (research/rendered-checks.json)
//
//   node scripts/check-prices.mjs [--report <file.md>] [--json <file>] [--only <text>] [--write] [--cached]
//
//   --report   write the markdown report to <file> (it is always printed)
//   --json     write every row as JSON
//   --only     just the prices whose record file or page url contains <text>
//   --write    note "stale <date>: …" on each gone listing (its note field; no amount, stock or quote
//              is touched), and take the note off one that reads fine again. For a person to review.
//   --cached   reuse pages already in research's page cache (fast re-runs while editing this
//              script); by default every page is read fresh
//
// Reads through the shared fetcher (scripts/fetch/fetcher.mjs): our user agent, robots.txt, one
// request per host at a time 1.5 s apart, a 30 s timeout, a refusing host skipped for the rest of
// the run. Each page is read once per run however many prices cite it. docs/stale-prices.md.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { parse, parseDocument } from "yaml";
import { readPage, found, htmlText } from "../research/verify.mjs";
import { get, blockedHosts } from "./fetch/fetcher.mjs";
import { isShopifyUrl, readProduct } from "./fetch/shopify.mjs";
import { readOffers } from "./fetch/structured.mjs";
import { pickVariant } from "./fetch/match.mjs";
import { pricesOf, priceInHtml, layoutText } from "./claims.mjs";

const repo = join(dirname(new URL(import.meta.url).pathname), "..");
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);
const ONLY = arg("--only");
const REPORT = arg("--report");
const JSON_OUT = arg("--json");
const WRITE = process.argv.includes("--write");
const FRESH = !process.argv.includes("--cached");
const TODAY = new Date().toISOString().slice(0, 10);
const KINDS = ["robots", "actuators", "hands", "drivers", "teleop", "parts"];
const STALE_NOTE = /^stale \d{4}-\d{2}-\d{2}: [^.]*\.\s*/;

const yamlUnder = (d) =>
  readdirSync(join(repo, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? yamlUnder(join(d, e.name)) : e.name.endsWith(".yaml") ? [join(d, e.name)] : []));
const rendered = JSON.parse(readFileSync(join(repo, "research/rendered-checks.json"), "utf8")).checks;

// ---------- one read per url per run ----------
const memo = (fn) => {
  const m = new Map();
  return (url) => {
    if (!m.has(url)) m.set(url, fn(url));
    return m.get(url);
  };
};
const pageOf = memo((url) => readPage(url, { fresh: FRESH }));
const htmlOf = memo((url) => get(url, { maxAge: FRESH ? 0 : Infinity }));
const shopOf = memo(async (url) => {
  if (isShopifyUrl(url)) {
    const p = await readProduct(url, { maxAge: 0 });
    // a /products/ url that isn't Shopify (myactuator.us, robstride.com): its page data instead
    if (p.status !== 404) return { ...p, from: "Shopify" };
  }
  return { ...(await readOffers(url)), from: "page data" };
});

const home = (u) => /^\/([a-z]{2}([-_][a-z]{2})?\/?)?(index\.html?)?$/i.test(u.pathname) && !u.search;
const redirectedHome = (from, to) => {
  if (!to) return false;
  try {
    const a = new URL(from);
    const b = new URL(to);
    return !home(a) && home(b);
  } catch {
    return false;
  }
};
// a page that answers 200 but says it isn't there (norm()'d text: lower case, punctuation gone)
const NOT_FOUND = /\b(page not found|404 not found|404 error|error 404|product not found|no longer available|could not be found|can t be found|cannot be found|page you requested does not exist|page doesn t exist|page does not exist)\b/;

// prices printed on the page within a factor of two of the old one, nearest first: a hint for a
// reader, not a reading (it can't tell a sale price from an accessory)
const SYMBOL = { USD: "(?:US\\$|USD\\s?|\\$)", EUR: "(?:€|EUR\\s?)", GBP: "(?:£|GBP\\s?)", JPY: "(?:¥|￥|JPY\\s?)", CNY: "(?:¥|￥|CNY\\s?|RMB\\s?)", CAD: "(?:CA\\$|C\\$|CAD\\s?)", AUD: "(?:A\\$|AU\\$|AUD\\s?)", KRW: "(?:₩|KRW\\s?)" };
const amountOf = (s) => {
  // 1,234.56 / 1.234,56 / 1234 / 1 234,56
  const t = s.replace(/[\s ]/g, "");
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t) || /^\d+,\d{1,2}$/.test(t)) return Number(t.replace(/\./g, "").replace(",", "."));
  return Number(t.replace(/,/g, ""));
};
const printedPrices = (html, currency, old) => {
  const sym = SYMBOL[currency];
  if (!sym || !html) return [];
  const text = htmlText(html).replace(/\s+/g, " ");
  const re = new RegExp(`${sym}\\s?(\\d[\\d.,\\s ]{0,12}\\d|\\d)(?![\\d])|(\\d[\\d.,]{0,12}\\d)\\s?${sym === SYMBOL.USD ? "(?:USD)" : sym}`, "g");
  const seen = new Set();
  for (const m of text.matchAll(re)) {
    const n = amountOf((m[1] ?? m[2]).trim());
    if (Number.isFinite(n) && n >= old / 2 && n <= old * 2 && Math.abs(n - old) >= 0.005) seen.add(n);
  }
  return [...seen].sort((a, b) => Math.abs(a - old) - Math.abs(b - old)).slice(0, 3);
};

const groupBy = (list, f) => {
  const m = new Map();
  for (const x of list) m.set(f(x), [...(m.get(f(x)) ?? []), x]);
  return m;
};
const money = (n, cur) => `${Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 })} ${cur}`;

// ---------- classify one price ----------
const suggest = async (c) => {
  const shop = await shopOf(c.url);
  if (!shop.error) {
    if (shop.currency !== c.currency) return { how: `${shop.from}: store shows ${shop.currency}, listing is ${c.currency}` };
    const pick = pickVariant(shop.variants, c);
    if (pick.v) {
      const stock = pick.v.stock ?? (pick.v.available === undefined ? undefined : pick.v.available ? "available" : "not available");
      const same = Math.abs(pick.v.price - c.amount) < 0.005;
      return {
        newAmount: same ? undefined : Math.round(pick.v.price * 100) / 100,
        stock,
        how: [
          `${shop.from}${pick.v.title && pick.v.title !== "Default Title" ? ` "${pick.v.title}"` : ""} (${pick.how}${pick.flag ? ", check the variant" : ""})`,
          same && "same price as recorded: the page's wording changed, not the price",
          !same && shop.from === "page data" && "confirm in a browser (page data can be on another tax basis)",
        ]
          .filter(Boolean)
          .join("; "),
      };
    }
    return { how: `${shop.from}: ${pick.why}` };
  }
  const html = (await htmlOf(c.url)).body;
  const seen = printedPrices(html, c.currency, c.amount);
  if (seen.length) return { seen, how: `no shop data (${shop.error}); prices printed on the page within 2× of the old one` };
  return { how: `no shop data (${shop.error})` };
};

const check = async (c) => {
  if (!c.url) return { status: "unchecked", why: "no source url" };
  if (!c.quote) return { status: "unchecked", why: "no quote to check" };
  if (c.image) return { status: "unchecked", why: "source is an image" };
  if (rendered.some((r) => r.url === c.url && c.quote.startsWith(r.quote))) return { status: "unchecked", why: "held by a browser read (rendered-checks.json)" };
  const page = await pageOf(c.url);
  if (!page.ok) {
    if (page.status === 404 || page.status === 410) return { status: "gone", why: `HTTP ${page.status}` };
    return { status: "blocked", why: page.error };
  }
  if (found(c.quote, page.text)) return { status: "ok" };
  if (page.pdf && found(c.quote, await layoutText(c.url))) return { status: "ok" };
  const raw = await htmlOf(c.url);
  if (raw.ok && priceInHtml(c, raw.body)) return { status: "ok", why: "amount in the page's shop data" };
  if (redirectedHome(c.url, page.url)) return { status: "gone", why: `redirects to the home page (${page.url})` };
  if (NOT_FOUND.test(page.text.slice(0, 4000))) return { status: "gone", why: "the page says it isn't there (not found)" };
  return { status: "changed", why: "quote not on the page", ...(await suggest(c)) };
};

// ---------- run ----------
const rows = [];
for (const file of KINDS.flatMap((k) => yamlUnder(join("data", k))).sort()) {
  const doc = parse(readFileSync(join(repo, file), "utf8"));
  for (const p of pricesOf(doc)) {
    if (ONLY && !file.includes(ONLY) && !(p.url ?? "").includes(ONLY)) continue;
    rows.push({ file, ...p });
  }
}

// one queue per host (the fetcher keeps each host to one request at a time anyway), hosts in parallel
const hostOf = (u) => {
  try {
    return new URL(u).host;
  } catch {
    return "";
  }
};
const queues = [...groupBy(rows, (r) => hostOf(r.url)).values()].sort((a, b) => b.length - a.length);
const POOL = 12;
let done = 0;
await Promise.all(
  Array.from({ length: POOL }, async () => {
    for (let q = queues.shift(); q; q = queues.shift())
      for (const r of q) {
        try {
          Object.assign(r, await check(r));
        } catch (e) {
          Object.assign(r, { status: "blocked", why: `error: ${e.message}` });
        }
        if (++done % 25 === 0) console.error(`${done}/${rows.length}`);
      }
  }),
);

// ---------- --write: a note on gone listings, off again when they read fine ----------
const written = [];
if (WRITE) {
  const byFile = groupBy(rows, (r) => r.file);
  for (const [file, list] of byFile) {
    const text = readFileSync(join(repo, file), "utf8");
    const doc = parseDocument(text);
    let dirty = false;
    for (const r of list) {
      const note = r.note ?? "";
      const bare = note.replace(STALE_NOTE, "");
      let now = note;
      if (r.status === "gone") now = `stale ${TODAY}: ${r.why.replace(/\./g, "")}; check the listing by hand. ${bare}`.trim();
      else if (r.status === "ok") now = bare;
      else continue;
      if (now === note) continue;
      if (now) doc.setIn([...r.path, "note"], now);
      else doc.deleteIn([...r.path, "note"]);
      dirty = true;
      written.push(`${file} ${r.path.join(".")}: ${r.status === "gone" ? "marked stale" : "stale note removed"}`);
    }
    if (dirty) writeFileSync(join(repo, file), doc.toString({ lineWidth: 0 }));
  }
}

// ---------- report ----------
const short = (f) => f.replace(/^data\//, "").replace(/\.yaml$/, "");
const host = (u) => {
  try {
    return new URL(u).host;
  } catch {
    return u ?? "";
  }
};
const cell = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");
const seller = (r) => cell(r.seller ?? host(r.url));
const by = Object.fromEntries(groupBy(rows, (r) => r.status));
const count = (s) => (by[s] ?? []).length;
const lines = [`# Stale-price check, ${TODAY}`, ""];
lines.push(
  `${rows.length} prices: ${count("ok")} still on their page, ${count("changed")} changed (quote gone, page up), ${count("gone")} gone, ${count("blocked")} couldn't be read, ${count("unchecked")} not checkable by fetching.`,
  "",
  "Suggested prices are read, never written: confirm each in a browser and edit the record (amount, quote, retrieved) by hand or with `npm run fetch:prices`.",
  "",
);
// the ones with a store reading first, then printed prices, then the rest; dearest first within each
const rank = (r) => (r.newAmount !== undefined ? 0 : r.seen ? 1 : 2);
const changed = (by.changed ?? []).sort((a, b) => rank(a) - rank(b) || b.amount - a.amount);
if (changed.length) {
  lines.push("## Changed: quote gone, page up", "", "| Record | Seller | Was | Suggested | Stock | How |", "|---|---|---|---|---|---|");
  for (const r of changed)
    lines.push(
      `| ${short(r.file)}${r.where === "prices" ? "" : ` (${cell(r.where)})`} | [${seller(r)}](${r.url}) | ${money(r.amount, r.currency)} | ${r.newAmount !== undefined ? `**${money(r.newAmount, r.currency)}**` : r.seen ? `${r.seen.map((n) => money(n, r.currency)).join(", ")} (seen on page)` : ""} | ${cell(r.stock)} | ${cell(r.how)} |`,
    );
  lines.push("");
}
const table = (title, list, note) => {
  if (!list?.length) return;
  lines.push(`## ${title}`, "", ...(note ? [note, ""] : []), "| Record | Seller | Price | Why |", "|---|---|---|---|");
  for (const r of list) lines.push(`| ${short(r.file)}${r.where === "prices" ? "" : ` (${cell(r.where)})`} | [${seller(r)}](${r.url}) | ${money(r.amount, r.currency)} | ${cell(r.why)} |`);
  lines.push("");
};
table("Gone", by.gone, "The page is gone or sends visitors to the home page. Find the listing again or take the price off.");
table("Couldn't be read", by.blocked, "Not retried and not worked around: check these by hand in a browser.");
table("Not checkable by fetching", by.unchecked);
const blocked = blockedHosts();
if (blocked.length) lines.push("## Hosts that refused", "", ...blocked.map((b) => `- ${b.host} (HTTP ${b.status})`), "");
if (written.length) lines.push("## Written (--write)", "", ...written.map((w) => `- ${w}`), "");
const report = lines.join("\n");
console.log(report);
if (REPORT) writeFileSync(REPORT, report);
if (JSON_OUT)
  writeFileSync(
    JSON_OUT,
    JSON.stringify(
      rows.map(({ file, where, url, seller, amount, currency, status, why, newAmount, seen, stock, how }) => ({ file, where, url, seller, amount, currency, status, why, suggested: newAmount, seen, stock, how })),
      null,
      2,
    ),
  );
