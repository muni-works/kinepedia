// The watch alerts Worker (docs/alerts.md). Static files are served by Workers assets without
// running this; only /api/* reaches it (run_worker_first in wrangler.watch.jsonc), plus the daily
// cron.
//   POST /api/watch          signup: email, target, frequency, Turnstile token. Sends one confirm email.
//   GET  /api/confirm?t=w_…  a page with a Confirm button (mail scanners open links; only the POST acts)
//   POST /api/confirm        confirms the watch
//   GET  /api/stop?t=…       a page with a Stop button: w_… one watch, s_… every watch
//   POST /api/stop?t=…       stops it; also the List-Unsubscribe one-click target
//   cron                     reads new change-log events from /alerts/feed.json, files lines for
//                            each confirmed watch, sends the digests that are due
// With DRY_RUN = "1" (the default in wrangler.watch.jsonc) no email is sent: each is logged.
// POST /api/dev/run runs the daily job now, only on localhost with DEV_RUN=1 (.dev.vars).
import {
  CATEGORIES,
  FREQUENCIES,
  collect,
  confirmMail,
  digestMail,
  due,
  isBroadKey,
  parseTarget,
  targetHref,
  targetKey,
  targetLabel,
  token,
  validEmail,
  type AlertItem,
  type DigestGroup,
  type Feed,
  type Frequency,
  type Mail,
  type Site,
} from "./core";
import { handleMcp } from "./mcp";

export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  EMAIL: SendEmail;
  SITE_URL: string;
  MAIL_FROM: string;
  DRY_RUN?: string;
  TURNSTILE_SECRET?: string;
  /** "1" only in .dev.vars: POST /api/dev/run runs the daily job now (wrangler's cron test route
   * doesn't reach the Worker with assets in front). Never set where it deploys. */
  DEV_RUN?: string;
}

const SITE = (env: Env): Site => ({ url: env.SITE_URL.replace(/\/$/, ""), name: "Kinepedia", steward: "Municipal Robotics" });
const now = () => new Date().toISOString();

// ---------- the feed, from our own assets ----------

let cached: { at: number; feed: Feed } | null = null;
const loadFeed = async (env: Env): Promise<Feed> => {
  if (cached && Date.now() - cached.at < 5 * 60e3) return cached.feed;
  const res = await env.ASSETS.fetch(new Request("https://assets.local/alerts/feed.json"));
  if (!res.ok) throw new Error(`feed: ${res.status}`);
  cached = { at: Date.now(), feed: (await res.json()) as Feed };
  return cached.feed;
};

// ---------- sending ----------

const send = async (env: Env, mail: Mail) => {
  if (env.DRY_RUN !== "0") {
    console.log(`[dry run] would send to ${mail.to}: ${mail.subject}\n${mail.text}`);
    return;
  }
  await env.EMAIL.send({ from: { email: env.MAIL_FROM, name: "Kinepedia" }, to: mail.to, subject: mail.subject, text: mail.text, html: mail.html, headers: mail.headers });
};

// ---------- pages the links open ----------

const page = (env: Env, title: string, body: string, status = 200) =>
  new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)} | Kinepedia</title>
<style>
:root{--bg:#f3eee4;--surface:#fbf8f2;--line:#d9cfbf;--text:#1a140e;--label:#655644;--sel:#d45500}
body{margin:0;background:var(--bg);color:var(--text);font:16px/24px "IBM Plex Sans",system-ui,sans-serif}
main{max-width:560px;margin:64px auto;padding:0 16px}
h1{font:400 40px/46px "IBM Plex Serif",Georgia,serif;margin:0 0 12px}
p{margin:0 0 16px}
a{color:var(--text)}a:hover{color:var(--sel)}
button{font:500 14px/20px "IBM Plex Sans",system-ui,sans-serif;padding:9px 16px;border:1px solid var(--text);background:var(--text);color:var(--surface);cursor:pointer;border-radius:0}
button:hover,button:focus-visible{background:var(--sel);border-color:var(--sel);outline:none}
.lbl{font:12px/18px "IBM Plex Mono",ui-monospace,monospace;color:var(--label)}
</style></head><body><main>${body}<p class="lbl"><a href="${esc(SITE(env).url)}/">Kinepedia</a></p></main></body></html>`,
    { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } },
  );
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const json = (body: object, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

// ---------- signup ----------

/** where a signup came from, kept with the watch (demand data: which form brings people) */
const SOURCES = ["page", "table", "hero", "about"] as const;

/**
 * Whether watches.source exists yet (worker/migrations/0001_watch_source.sql). The Worker is
 * deployed by a push to main and the migration is applied by hand, in either order, so it asks
 * once per isolate and writes the column only when it is there.
 */
let hasSource: Promise<boolean> | null = null;
const sourceColumn = (env: Env) =>
  (hasSource ??= env.DB.prepare("SELECT count(*) AS n FROM pragma_table_info('watches') WHERE name = 'source'")
    .first<{ n: number }>()
    .then((r) => (r?.n ?? 0) > 0)
    .catch(() => false));

/**
 * The target a form asks for: a "target" field (a page's or table's Watch), or the category
 * checkboxes (the front page and About): "all" checked, or one "cat" field per category. Built
 * here rather than in the page's script so the form works without it.
 */
const targetField = (form: FormData) => {
  const t = String(form.get("target") ?? "").trim();
  if (t) return t;
  if (form.get("all")) return "all";
  const cats = form.getAll("cat").map(String).filter((c) => CATEGORIES.some((x) => x.id === c));
  return cats.length ? `cat:${cats.join(",")}` : "";
};

const sha = async (s: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");

const turnstile = async (env: Env, tokenValue: string, ip: string | null) => {
  if (!env.TURNSTILE_SECRET) return false;
  const form = new FormData();
  form.append("secret", env.TURNSTILE_SECRET);
  form.append("response", tokenValue);
  if (ip) form.append("remoteip", ip);
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
  const out = (await res.json()) as { success?: boolean };
  return out.success === true;
};

/** the same answer whether or not the address or watch is new, so the form reveals nothing */
const CHECK_INBOX = "Check your inbox: we sent a link to confirm. Nothing else is sent until you press it.";

const signup = async (req: Request, env: Env) => {
  const wantsHtml = !(req.headers.get("accept") ?? "").includes("application/json");
  const reply = (ok: boolean, message: string, status = 200) =>
    wantsHtml ? page(env, ok ? "Check your inbox" : "Not watched", `<h1>${ok ? "Check your inbox" : "Not watched"}</h1><p>${esc(message)}</p>`, status) : json({ ok, message }, status);

  const form = await req.formData().catch(() => null);
  if (!form) return reply(false, "That request didn't come through. Try again.", 400);
  const field = (k: string) => String(form.get(k) ?? "").trim();
  // the honeypot: people never see this field, so anything in it is a bot. Answer as if it worked.
  if (field("website")) return reply(true, CHECK_INBOX);

  const email = field("email").toLowerCase();
  if (!validEmail(email)) return reply(false, "That doesn't look like an email address.", 400);
  const frequency = (FREQUENCIES as readonly string[]).includes(field("frequency")) ? (field("frequency") as Frequency) : "daily";
  const feed = await loadFeed(env);
  const asked = targetField(form);
  if (!asked && (form.has("cat") || form.has("all") || form.has("cats"))) return reply(false, "Pick at least one kind of change to hear about.", 400);
  const target = parseTarget(asked, feed);
  if (!target) return reply(false, "That isn't something we can watch.", 400);
  const source = (SOURCES as readonly string[]).includes(field("source")) ? field("source") : null;

  const ip = req.headers.get("cf-connecting-ip");
  if (!(await turnstile(env, field("cf-turnstile-response"), ip))) return reply(false, "The check that you're a person didn't pass. Reload the page and try again.", 403);

  // at most 10 signups an hour from one network
  const day = now().slice(0, 10);
  const ipKey = await sha(`${ip ?? "?"}|${day}|${env.TURNSTILE_SECRET}`);
  const hourAgo = new Date(Date.now() - 3600e3).toISOString();
  const recent = await env.DB.prepare("SELECT count(*) AS n FROM signups WHERE ip = ? AND at > ?").bind(ipKey, hourAgo).first<{ n: number }>();
  if ((recent?.n ?? 0) >= 10) return reply(false, "Too many signups from here just now. Try again in an hour.", 429);
  await env.DB.prepare("INSERT INTO signups (ip, at) VALUES (?, ?)").bind(ipKey, now()).run();

  const key = targetKey(target, feed);
  const label = targetLabel(target, feed);
  const href = targetHref(target, feed);

  await env.DB.prepare("INSERT INTO subscribers (email, token, frequency, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(email) DO NOTHING").bind(email, token("s"), frequency, now()).run();
  const sub = (await env.DB.prepare("SELECT id, confirm_day, confirm_count FROM subscribers WHERE email = ?").bind(email).first<{ id: number; confirm_day: string | null; confirm_count: number }>())!;
  const had = await env.DB.prepare("SELECT id, token, confirmed_at, removed_at FROM watches WHERE subscriber_id = ? AND target = ?").bind(sub.id, key).first<{ id: number; token: string; confirmed_at: string | null; removed_at: string | null }>();
  if (had?.confirmed_at && !had.removed_at) return reply(true, CHECK_INBOX);
  // at most 3 confirm emails a day to one address, whoever asks and for whatever
  const count = sub.confirm_day === day ? sub.confirm_count : 0;
  if (count >= 3) return reply(true, CHECK_INBOX);
  await env.DB.prepare("UPDATE subscribers SET confirm_day = ?, confirm_count = ? WHERE id = ?").bind(day, count + 1, sub.id).run();

  let watchToken: string;
  if (had) {
    // asked again: a new link (the old one stops working), and the frequency asked for this time
    watchToken = token("w");
    await env.DB.prepare("UPDATE watches SET token = ?, frequency = ?, label = ?, href = ?, confirmed_at = NULL, removed_at = NULL, matched = NULL, created_at = ? WHERE id = ?")
      .bind(watchToken, frequency, label, href, now(), had.id)
      .run();
  } else {
    watchToken = token("w");
    const insert =
      source && (await sourceColumn(env))
        ? env.DB.prepare("INSERT INTO watches (subscriber_id, target, label, href, frequency, token, created_at, source) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").bind(
            sub.id, key, label, href, frequency, watchToken, now(), source,
          )
        : env.DB.prepare("INSERT INTO watches (subscriber_id, target, label, href, frequency, token, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(sub.id, key, label, href, frequency, watchToken, now());
    await insert.run();
  }
  const site = SITE(env);
  await send(env, confirmMail({ site, to: email, label, href, frequency, confirmUrl: `${site.url}/api/confirm?t=${watchToken}`, broad: isBroadKey(key), img: feed.pics?.[href] }));
  return reply(true, CHECK_INBOX);
};

// ---------- confirm and stop ----------

type WatchRow = { id: number; subscriber_id: number; target: string; label: string; href: string; frequency: Frequency; confirmed_at: string | null; removed_at: string | null; created_at: string };

const tokenOf = async (req: Request, url: URL) => {
  if (url.searchParams.get("t")) return url.searchParams.get("t")!;
  if (req.method !== "POST") return "";
  const form = await req.clone().formData().catch(() => null);
  return String(form?.get("t") ?? "");
};

const confirm = async (req: Request, env: Env, url: URL) => {
  const t = await tokenOf(req, url);
  const w = /^w_[0-9a-f]{32}$/.test(t) ? await env.DB.prepare("SELECT * FROM watches WHERE token = ?").bind(t).first<WatchRow>() : null;
  const site = SITE(env);
  if (!w || w.removed_at) return page(env, "Link expired", `<h1>That link has expired</h1><p>Watch it again from its page on <a href="${esc(site.url)}/">Kinepedia</a>.</p>`, 404);
  const watchLink = `<a href="${esc(site.url + w.href)}">${esc(w.label)}</a>`;
  const broad = isBroadKey(w.target);
  if (req.method !== "POST") {
    if (w.confirmed_at) return page(env, "Watching", `<h1>You're watching this</h1><p>${watchLink}</p>`);
    return page(
      env,
      "Confirm your watch",
      `<h1>Confirm your watch</h1><p>Email me ${w.frequency === "daily" ? "at most once a day" : "at most once a week"} ${broad ? "about" : "when this changes"}:</p><p>${watchLink}</p><form method="post"><input type="hidden" name="t" value="${esc(t)}"><button type="submit">Confirm</button></form>`,
    );
  }
  if (!w.confirmed_at) {
    const feed = await loadFeed(env);
    const target = parseTarget(w.target, feed);
    const matched = target?.kind === "filter" ? JSON.stringify(collect(target, [], feed, null).matched) : null;
    await env.DB.batch([
      env.DB.prepare("UPDATE watches SET confirmed_at = ?, matched = ? WHERE id = ?").bind(now(), matched, w.id),
      // one broad watch an address: a new choice of categories replaces the confirmed one, so no change
      // is sent twice (a pending one keeps its link: confirming it later replaces this in turn)
      ...(broad
        ? [
            env.DB.prepare("UPDATE watches SET removed_at = ? WHERE subscriber_id = ? AND id != ? AND confirmed_at IS NOT NULL AND removed_at IS NULL AND (target = 'all' OR target LIKE 'cat:%')").bind(now(), w.subscriber_id, w.id),
            env.DB.prepare("DELETE FROM outbox WHERE watch_id IN (SELECT id FROM watches WHERE subscriber_id = ? AND id != ? AND confirmed_at IS NOT NULL AND (target = 'all' OR target LIKE 'cat:%'))").bind(w.subscriber_id, w.id),
          ]
        : []),
      env.DB.prepare("UPDATE subscribers SET confirmed_at = coalesce(confirmed_at, ?), frequency = ? WHERE id = ?").bind(now(), w.frequency, w.subscriber_id),
    ]);
  }
  return page(env, "Watching", `<h1>You're watching this</h1><p>${watchLink}</p><p>We'll email you ${w.frequency === "daily" ? "at most once a day" : "at most once a week"}, only when ${broad ? "records change" : "it changes"}. Every email has a link to stop.</p>`);
};

const stop = async (req: Request, env: Env, url: URL) => {
  const t = await tokenOf(req, url);
  const site = SITE(env);
  const gone = page(env, "Link expired", `<h1>Nothing to stop</h1><p>That link doesn't match a watch, or it was already stopped.</p>`, 404);
  const all = /^s_[0-9a-f]{32}$/.test(t);
  if (!all && !/^w_[0-9a-f]{32}$/.test(t)) return gone;
  const w = all ? null : await env.DB.prepare("SELECT * FROM watches WHERE token = ?").bind(t).first<WatchRow>();
  const sub = all ? await env.DB.prepare("SELECT id FROM subscribers WHERE token = ?").bind(t).first<{ id: number }>() : null;
  if (!w && !sub) return gone;
  if (req.method !== "POST") {
    const what = w ? `<a href="${esc(site.url + w.href)}">${esc(w.label)}</a>` : "every watch for this address";
    return page(env, "Stop watching", `<h1>Stop watching</h1><p>Stop emails about ${what}?</p><form method="post"><input type="hidden" name="t" value="${esc(t)}"><button type="submit">Stop</button></form>`);
  }
  if (sub) {
    // every watch: the address and everything about it is deleted
    await env.DB.prepare("DELETE FROM subscribers WHERE id = ?").bind(sub.id).run();
    return page(env, "Stopped", `<h1>Stopped</h1><p>No more emails. Your address and its watches are deleted.</p>`);
  }
  await env.DB.batch([
    env.DB.prepare("UPDATE watches SET removed_at = ? WHERE id = ?").bind(now(), w!.id),
    env.DB.prepare("DELETE FROM outbox WHERE watch_id = ?").bind(w!.id),
  ]);
  return page(env, "Stopped", `<h1>Stopped</h1><p>No more emails about <a href="${esc(site.url + w!.href)}">${esc(w!.label)}</a>.</p>`);
};

// ---------- the daily run ----------

type Watching = { watch_id: number; subscriber_id: number; target: string; matched: string | null };
type Due = { subscriber_id: number; email: string; token: string; frequency: Frequency; last_sent_at: string | null };

/**
 * One run. Query count stays small (the Workers plan caps queries per invocation): one read of
 * the seen keys, one of the watches, then ONE batch that files every watch's lines, updates the
 * filters and marks the events seen together, so a failure leaves nothing half done. Then, per
 * address that is due: one read, one send, one batch.
 */
export const run = async (env: Env, at = new Date()) => {
  const stamp = at.toISOString();
  const weekAgo = new Date(at.getTime() - 7 * 864e5).toISOString();
  // unconfirmed signups go after 7 days; so do addresses left with nothing confirmed
  await env.DB.batch([
    env.DB.prepare("DELETE FROM watches WHERE confirmed_at IS NULL AND created_at < ?").bind(weekAgo),
    env.DB.prepare("DELETE FROM subscribers WHERE confirmed_at IS NULL AND created_at < ? AND id NOT IN (SELECT subscriber_id FROM watches)").bind(weekAgo),
    env.DB.prepare("DELETE FROM signups WHERE at < ?").bind(new Date(at.getTime() - 864e5).toISOString()),
  ]);

  const feed = await loadFeed(env);
  const state = await env.DB.prepare("SELECT value FROM state WHERE key = 'seen'").first<{ value: string }>();
  const seen = new Set(state ? (JSON.parse(state.value) as string[]) : []);
  const fresh = feed.events.filter((e) => !seen.has(e.key));
  // the first run only learns what is already logged
  const primed = !state;
  const events = primed ? [] : fresh;

  const watching = (
    await env.DB.prepare("SELECT id AS watch_id, subscriber_id, target, matched FROM watches WHERE confirmed_at IS NOT NULL AND removed_at IS NULL").all<Watching>()
  ).results;
  const writes: D1PreparedStatement[] = [];
  let lines = 0;
  for (const w of watching) {
    const target = parseTarget(w.target, feed);
    if (!target) continue;
    const before = w.matched ? (JSON.parse(w.matched) as string[]) : null;
    const { items, matched } = collect(target, events, feed, before);
    if (items.length) {
      writes.push(env.DB.prepare("INSERT INTO outbox (subscriber_id, watch_id, items, created_at) VALUES (?, ?, ?, ?)").bind(w.subscriber_id, w.watch_id, JSON.stringify(items), stamp));
      lines += items.length;
    }
    if (matched && JSON.stringify(matched) !== w.matched) writes.push(env.DB.prepare("UPDATE watches SET matched = ? WHERE id = ?").bind(JSON.stringify(matched), w.watch_id));
  }
  // keep only keys still in the feed: older events can't come back, so the list stays the feed's size
  const keep = JSON.stringify(feed.events.map((e) => e.key));
  writes.push(env.DB.prepare("INSERT INTO state (key, value, updated_at) VALUES ('seen', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at").bind(keep, stamp));
  await env.DB.batch(writes);

  const site = SITE(env);
  const waiting = (
    await env.DB.prepare(
      "SELECT DISTINCT s.id AS subscriber_id, s.email, s.token, s.frequency, s.last_sent_at FROM subscribers s JOIN outbox o ON o.subscriber_id = s.id WHERE s.confirmed_at IS NOT NULL",
    ).all<Due>()
  ).results;
  let sent = 0;
  let failed = 0;
  for (const s of waiting.filter((s) => due(s.frequency, s.last_sent_at, at))) {
    try {
      const rows = (
        await env.DB.prepare(
          "SELECT o.id, o.items, w.id AS watch_id, w.target, w.label, w.href, w.token FROM outbox o JOIN watches w ON w.id = o.watch_id WHERE o.subscriber_id = ? AND w.removed_at IS NULL ORDER BY w.id, o.id",
        )
          .bind(s.subscriber_id)
          .all<{ id: number; items: string; watch_id: number; target: string; label: string; href: string; token: string }>()
      ).results;
      const last = Math.max(0, ...rows.map((r) => r.id));
      const groups = new Map<number, DigestGroup>();
      for (const r of rows) {
        const g = groups.get(r.watch_id) ?? { label: r.label, href: r.href, items: [] as AlertItem[], unsubscribeUrl: `${site.url}/api/stop?t=${r.token}`, broad: isBroadKey(r.target) };
        g.items.push(...(JSON.parse(r.items) as AlertItem[]));
        groups.set(r.watch_id, g);
      }
      if (groups.size) await send(env, digestMail({ site, to: s.email, frequency: s.frequency, groups: [...groups.values()], unsubscribeAllUrl: `${site.url}/api/stop?t=${s.token}`, pics: feed.pics }));
      // by id, not a list of ids: one bound value however many rows there were
      await env.DB.batch([
        env.DB.prepare("DELETE FROM outbox WHERE subscriber_id = ? AND id <= ?").bind(s.subscriber_id, last),
        env.DB.prepare("UPDATE subscribers SET last_sent_at = ? WHERE id = ?").bind(stamp, s.subscriber_id),
      ]);
      if (groups.size) sent++;
    } catch (e) {
      failed++;
      const code = (e as { code?: string }).code;
      // a hard bounce or a complaint: Cloudflare won't deliver to it again, so neither do we
      if (code === "E_RECIPIENT_SUPPRESSED") await env.DB.prepare("DELETE FROM subscribers WHERE id = ?").bind(s.subscriber_id).run();
      // anything else (a limit, an outage): the lines stay for the next run
      console.error(`alerts: digest for subscriber ${s.subscriber_id} failed: ${code ?? (e instanceof Error ? e.message : e)}`);
    }
  }
  console.log(
    `alerts: ${primed ? `primed with ${fresh.length} logged events` : `${events.length} new events`}, ${watching.length} watches, ${lines} lines filed, ${sent} digests${failed ? `, ${failed} failed` : ""}${env.DRY_RUN !== "0" ? " (dry run)" : ""}`,
  );
};

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    // the MCP server (worker/mcp.ts): read-only, over the static JSON
    if (url.pathname === "/mcp" || url.pathname === "/mcp/") {
      try {
        return await handleMcp(req, env.ASSETS);
      } catch (e) {
        console.error("mcp:", e instanceof Error ? (e.stack ?? e.message) : e);
        return json({ jsonrpc: "2.0", error: { code: -32603, message: "Internal error" }, id: null }, 500);
      }
    }
    try {
      if (url.pathname === "/api/watch" && req.method === "POST") return await signup(req, env);
      if (url.pathname === "/api/confirm" && (req.method === "GET" || req.method === "POST")) return await confirm(req, env, url);
      if (url.pathname === "/api/stop" && (req.method === "GET" || req.method === "POST")) return await stop(req, env, url);
      if (url.pathname === "/api/dev/run" && req.method === "POST" && env.DEV_RUN === "1" && url.hostname === "localhost") {
        await run(env, url.searchParams.get("at") ? new Date(url.searchParams.get("at")!) : new Date());
        return json({ ok: true });
      }
    } catch (e) {
      console.error(e);
      return json({ ok: false, message: "Something went wrong on our side. Try again later." }, 500);
    }
    return json({ ok: false, message: "Not found" }, 404);
  },
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(
      run(env).catch((e) => {
        console.error("alerts run failed:", e instanceof Error ? (e.stack ?? e.message) : e);
        throw e;
      }),
    );
  },
} satisfies ExportedHandler<Env>;
