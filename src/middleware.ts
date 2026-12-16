// Every page is rendered inside the edition its address belongs to (/zh/… is Chinese, the rest
// English): lib/i18n's t() reads it. On a zh page, links to pages that have a zh copy are moved into
// /zh/; links to pages that don't stay English and are marked hreflang="en", which the page shows as a
// small "EN". Only <a> tags are touched, and never one that already says its hreflang (the switch).
import { AsyncLocalStorage } from "node:async_hooks";
import { defineMiddleware } from "astro:middleware";
import { hasZh, langOf, zhPath, type Lang } from "./lib/editions";
import { missing } from "./lib/i18n";

const g = globalThis as { __kinepediaLang?: AsyncLocalStorage<Lang> };
const als = (g.__kinepediaLang ??= new AsyncLocalStorage<Lang>());

// a site page's address: a path ending in "/", maybe with a query or a fragment; not a file
const PAGE = /^(\/(?:[^"?#]*\/)?)([?#][^"]*)?$/;

export const localizeLinks = (html: string) =>
  html
    // a clickable element that isn't a link (the home page's drawing) names its page in data-href
    .replace(/\sdata-href="([^"]*)"/g, (attr, href: string) => (hasZh(href) && langOf(href) === "en" ? ` data-href="${zhPath(href)}"` : attr))
    // a page's own JSON for its scripts (a table chart's points and cards) names pages as "href":"/…/"
    .replace(/"href":"(\/[^"?#]*\/)([?#][^"]*)?"/g, (attr, href: string, rest?: string) => (hasZh(href) && langOf(href) === "en" ? `"href":"${zhPath(href)}${rest ?? ""}"` : attr))
    .replace(/<a\b[^>]*>/g, (tag) => {
    if (/\shreflang=/.test(tag)) return tag;
    return tag.replace(/\shref="([^"]*)"/, (attr, href: string) => {
      const m = PAGE.exec(href);
      if (!m || langOf(m[1]) === "zh") return attr;
      return hasZh(m[1]) ? ` href="${zhPath(m[1])}${m[2] ?? ""}"` : `${attr} hreflang="en"`;
    });
  });

let reported = 0;
export const onRequest = defineMiddleware((ctx, next) => {
  const lang = langOf(ctx.url.pathname);
  if (lang === "en") return als.run("en", next);
  return als.run("zh", async () => {
    const res = await next();
    if (!(res.headers.get("content-type") ?? "text/html").includes("text/html")) return res;
    const html = localizeLinks(await res.text());
    // untranslated strings, listed as the build goes so the catalog can catch up
    if (missing.size > reported) {
      console.warn(`[zh] ${missing.size - reported} string(s) not in i18n/zh.ts:\n  ${[...missing].slice(reported).join("\n  ")}`);
      reported = missing.size;
    }
    return new Response(html, { status: res.status, headers: res.headers });
  });
});
