// The one fetcher for everything that reads the web on the data's behalf (docs/fetching.md).
//
//   get(url, { maxAge })  → { ok, status, body, type, url, cached }   never throws on HTTP errors
//                           (url: where redirects ended; absent on copies cached before it was kept)
//   blockedHosts()        → hosts that refused this run, with the status they gave
//
// House rules, in one place so every job keeps them:
//   - an honest user agent that names the site; no disguise, no proxies, no retries around a refusal
//   - robots.txt is read once per host and obeyed (User-agent: * and our own name)
//   - the same headers on every request (user agent, accept-language), so a store answers the
//     same way each run
//   - one request per host at a time, at least MIN_GAP_MS apart
//   - a 403, 429 or 503 marks the host refused for the rest of the run: later requests to it are
//     skipped and the job reports it, for a person to check by hand
//   - bodies are cached under cad-src/.page-cache/raw (git-ignored), keyed by url; maxAge decides
//     whether a cached copy is fresh enough (Infinity: any copy; 0: always refetch)
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export const USER_AGENT = "kinepedia-data-check/1 (+https://kinepedia.com)";
const BOT = "kinepedia-data-check";
const MIN_GAP_MS = 1500;
const REFUSED = new Set([403, 429, 503]);

const repo = join(dirname(new URL(import.meta.url).pathname), "../..");
const cacheDir = join(repo, "cad-src/.page-cache/raw");
mkdirSync(cacheDir, { recursive: true });

const refused = new Map(); // host → status
const lastAt = new Map(); // host → ms
const queue = new Map(); // host → promise chain
const robots = new Map(); // host → Promise<string[]> disallowed path prefixes

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** run fn after every earlier request to the same host, MIN_GAP_MS after the last one */
const politely = (host, fn) => {
  const run = (queue.get(host) ?? Promise.resolve()).then(async () => {
    const wait = (lastAt.get(host) ?? 0) + MIN_GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    try {
      return await fn();
    } finally {
      lastAt.set(host, Date.now());
    }
  });
  queue.set(
    host,
    run.catch(() => {}),
  );
  return run;
};

const raw = (url) =>
  // accept-language as a browser sends it: Shopify Markets prices a request without one in a
  // different market (OpenELAB: 875.95 € bare vs 959.38 € incl. VAT, the price its page shows)
  fetch(url, {
    redirect: "follow",
    headers: { "user-agent": USER_AGENT, "accept-language": "en" },
    signal: AbortSignal.timeout(30000),
  });

/** the Disallow prefixes that apply to us: our own group if the file has one, else User-agent: * */
export const parseRobots = (text) => {
  const groups = [];
  let cur = null;
  for (const line of text.split(/\r?\n/)) {
    const [k, ...rest] = line.replace(/#.*/, "").split(":");
    const key = k.trim().toLowerCase();
    const val = rest.join(":").trim();
    if (key === "user-agent") {
      if (!cur || cur.rules.length) groups.push((cur = { agents: [], rules: [] }));
      cur.agents.push(val.toLowerCase());
    } else if (cur && (key === "disallow" || key === "allow")) cur.rules.push({ allow: key === "allow", path: val });
  }
  const pick = groups.find((g) => g.agents.some((a) => a !== "*" && BOT.startsWith(a))) ?? groups.find((g) => g.agents.includes("*"));
  return pick?.rules ?? [];
};

/** robots.txt rules: the longest matching rule wins; Allow wins ties */
export const allowedBy = (rules, path) => {
  let best = null;
  for (const r of rules) {
    if (!r.path) continue;
    const re = new RegExp(
      "^" +
        r.path
          .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
          .replace(/\*/g, ".*")
          .replace(/\\\$$/, "$"),
    );
    if (re.test(path) && (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow))) best = r;
  }
  return !best || best.allow;
};

const robotsFor = (origin, host) => {
  if (!robots.has(host))
    robots.set(
      host,
      politely(host, async () => {
        try {
          const res = await raw(`${origin}/robots.txt`);
          return res.ok ? parseRobots(await res.text()) : [];
        } catch {
          return [];
        }
      }),
    );
  return robots.get(host);
};

const cachePath = (url) => join(cacheDir, createHash("sha1").update(url).digest("hex"));

export const get = async (url, { maxAge = 12 * 3600 * 1000 } = {}) => {
  const u = new URL(url);
  const file = cachePath(url);
  if (existsSync(file) && Date.now() - statSync(file).mtimeMs <= maxAge) {
    const c = JSON.parse(readFileSync(file, "utf8"));
    return { ...c, cached: true };
  }
  if (refused.has(u.host))
    return {
      ok: false,
      status: refused.get(u.host),
      body: "",
      type: "",
      skipped: "host refused earlier this run",
    };
  const rules = await robotsFor(u.origin, u.host);
  if (!allowedBy(rules, u.pathname + u.search))
    return {
      ok: false,
      status: 0,
      body: "",
      type: "",
      skipped: "robots.txt disallows it",
    };
  return politely(u.host, async () => {
    let res;
    try {
      res = await raw(url);
    } catch (e) {
      return {
        ok: false,
        status: 0,
        body: "",
        type: "",
        skipped: `network: ${e.message}`,
      };
    }
    if (REFUSED.has(res.status)) refused.set(u.host, res.status);
    const out = {
      ok: res.ok,
      status: res.status,
      body: res.ok ? await res.text() : "",
      type: res.headers.get("content-type") ?? "",
      url: res.url, // where redirects ended up (a dead product page often lands on the home page)
    };
    if (res.ok) writeFileSync(file, JSON.stringify(out));
    return { ...out, cached: false };
  });
};

/** a file's bytes (photos), under the same rules as get but never cached: { ok, status, bytes, type } */
export const getBytes = async (url) => {
  const u = new URL(url);
  const none = (status, skipped) => ({ ok: false, status, bytes: null, type: "", skipped });
  if (refused.has(u.host)) return none(refused.get(u.host), "host refused earlier this run");
  const rules = await robotsFor(u.origin, u.host);
  if (!allowedBy(rules, u.pathname + u.search)) return none(0, "robots.txt disallows it");
  return politely(u.host, async () => {
    let res;
    try {
      res = await raw(url);
    } catch (e) {
      return none(0, `network: ${e.message}`);
    }
    if (REFUSED.has(res.status)) refused.set(u.host, res.status);
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok) {
      await res.body?.cancel();
      return { ok: false, status: res.status, bytes: null, type };
    }
    return { ok: true, status: res.status, bytes: Buffer.from(await res.arrayBuffer()), type, url: res.url };
  });
};

export const blockedHosts =() => [...refused].map(([host, status]) => ({ host, status }));
