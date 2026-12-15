// The watch alerts' feed (docs/alerts.md): the recent change-log events, worded as /changes/
// words them, plus the rows of the four tables a filter can be watched on, and the name and page
// of everything that can be watched. The alerts Worker reads it from its own assets on each run;
// `npm run alerts` reads it from dist/. Built from the same records and log as the pages, so the
// Worker never parses records or words a change itself.
import type { APIRoute } from "astro";
import { createHash } from "node:crypto";
import { actuators, parts, vendors, shortVendor } from "../../lib/data";
import { events, fieldGroup, recordOf, sentence, sourceOf } from "../../lib/changes";
import { robots } from "../../lib/robots";
import { ACTUATOR_FACETS, HAND_FACETS, ROBOT_FACETS, VENDOR_FACETS, actuatorRows, handRows, robotRows, vendorRows } from "../../lib/tables";
import { hands, handName } from "../../lib/hands";
import { teleop, fullName as teleopName, teleopPic } from "../../lib/teleop";
import { actuatorHref, handHref, partHref, robotHref, teleopHref, vendorHref } from "../../lib/routes";
import { actuatorPic, handPic, mailThumbSrc, partPic, robotPic, type Pic } from "../../lib/pics";
import type { Facet, Row } from "../../lib/kit";
import type { Feed, FeedEvent, FeedTable } from "../../../worker/core";

/** how far back the feed reaches; the Worker runs daily and never sends an event twice */
const DAYS = 60;
/** the day teleop rigs were first logged (scripts/history.ts), all at once */
const TELEOP_SEEDED = "2026-12-15";

const slugOf = new Map(robots.map((r) => [r.record!.id, r.slug]));
const partIds = new Set(parts.map((p) => p.id));

const table = (rows: Row[], facets: Facet[], href: (id: string) => string): FeedTable => ({
  facets: facets.map((f) => ({ key: f.key, kind: f.kind, label: f.label, unit: f.kind === "range" ? f.unit : undefined })),
  rows: rows.map((r) => ({ id: r.id, name: r.name ?? r.id, href: href(r.id), data: Object.fromEntries(Object.entries(r.data ?? {}).filter(([, v]) => v !== undefined && v !== null && v !== "")) as Record<string, string | number> })),
});

export const GET: APIRoute = () => {
  const latest = events.reduce((m, e) => (e.date > m ? e.date : m), "");
  const from = new Date(Date.parse(`${latest || "1970-01-01"}T00:00:00Z`) - DAYS * 864e5).toISOString().slice(0, 10);
  const seen = new Map<string, number>();
  const list: FeedEvent[] = [];
  for (const e of events) {
    // the key is the logged line itself, so it survives --forget dropping other lines
    const line = JSON.stringify(e);
    const n = (seen.get(line) ?? 0) + 1;
    seen.set(line, n);
    if (e.date < from) continue;
    // motor drivers can't be watched yet (worker/core.ts knows no "driver" kind or table), so their
    // events stay out of the feed rather than fall into another kind's table
    if (e.kind === "driver") continue;
    // teleop rigs joined the log on 2026-12-15 with one record-added each for rigs on the site since
    // 2026-12-10: those seed lines would mail every broad watch 14 "new" rigs, so they stay out
    if (e.kind === "teleop" && e.type === "record-added" && e.date <= TELEOP_SEEDED) continue;
    const key = createHash("sha256").update(n > 1 ? `${line}#${n}` : line).digest("hex").slice(0, 20);
    const rec = recordOf(e.kind, e.id);
    // teleop rigs have no table a filter can be watched on
    const tableName = e.kind === "robot" ? "robots" : e.kind === "actuator" ? "actuators" : e.kind === "hand" ? "hands" : e.kind === "teleop" ? undefined : "vendors";
    const row = e.kind === "robot" ? (slugOf.get(e.id) ?? e.id.replace("/", "-")) : e.id;
    // an on-board entry linked to a part record: "chips[chips/jetson-nano]"
    const listKey = e.path?.match(/^(?:chips|sensors|models|software)\[(.+)\]$/)?.[1];
    list.push({
      key,
      date: e.date,
      kind: e.kind,
      table: tableName,
      row,
      vendor: e.id.split("/")[0],
      part: listKey && partIds.has(listKey) ? listKey : undefined,
      type: e.type,
      name: rec.name,
      href: rec.href,
      text: sentence(e),
      source: sourceOf(e),
      group: e.path?.startsWith("graph[") ? "graph" : undefined,
      // what a category watch sorts by (worker/core.ts catOf); not part of the key
      field: fieldGroup(e.path),
    });
  }

  const pages: Feed["pages"] = {};
  for (const r of robots) pages[`robot:${r.slug}`] = { name: `${shortVendor(r.record!.vendor)} ${r.name}`, href: robotHref(r.slug) };
  for (const a of actuators) pages[`actuator:${a.id}`] = { name: `${shortVendor(a.vendor)} ${a.model}${a.variant ? ` ${a.variant}` : ""}`, href: actuatorHref(a.id) };
  for (const h of hands) pages[`hand:${h.id}`] = { name: handName(h), href: handHref(h.id) };
  for (const t of teleop) pages[`teleop:${t.id}`] = { name: teleopName(t), href: teleopHref(t.id) };
  for (const v of vendors) pages[`vendor:${v.slug}`] = { name: shortVendor(v.name), href: vendorHref(v.slug) };
  for (const p of parts) pages[`part:${p.id}`] = { name: p.name, href: partHref(p.id) };

  // a picture for each page that has one, for the emails' rows
  const pics: Feed["pics"] = {};
  const pic = (href: string, p: Pic | null) => {
    const src = p && mailThumbSrc(p.src);
    if (src) pics[href] = src;
  };
  for (const r of robots) pic(robotHref(r.slug), robotPic(r.slug));
  for (const a of actuators) pic(actuatorHref(a.id), actuatorPic(a.id));
  for (const h of hands) pic(handHref(h.id), handPic(h.id));
  for (const t of teleop) pic(teleopHref(t.id), teleopPic(t));
  for (const p of parts) pic(partHref(p.id), partPic(p));

  const feed: Feed = {
    latest,
    events: list,
    pages,
    pics,
    tables: {
      robots: table(robotRows(), ROBOT_FACETS, robotHref),
      actuators: table(actuatorRows(actuators), ACTUATOR_FACETS, actuatorHref),
      hands: table(handRows(hands), HAND_FACETS, handHref),
      vendors: table(vendorRows(), VENDOR_FACETS, vendorHref),
    },
  };
  return new Response(JSON.stringify(feed), { headers: { "content-type": "application/json" } });
};
