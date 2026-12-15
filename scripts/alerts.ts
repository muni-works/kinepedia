// Dry run of the watch alerts (docs/alerts.md): prints the emails the alerts Worker would send for
// some watches and the change-log events of recent days. It sends nothing and has no way to: it
// only reads the built feed (dist/alerts/feed.json, so run `npm run build` first) and prints.
//
//   npm run alerts                                    sample watches, events of the latest logged day
//   npm run alerts -- --since 2026-12-01              events on or after a day
//   npm run alerts -- --watch robot:unitree-g1 --watch "filter:robots?type=humanoid&price_max=50000"
//   npm run alerts -- --watch all --watch cat:new-robots,prices   the broad watches (the front page's form)
//   npm run alerts -- --confirm                       also print each watch's confirm email
//   npm run alerts -- --html                          print the HTML part too
//   npm run alerts -- --frequency weekly --email someone@example.com
import { readFileSync, existsSync } from "node:fs";
import { parseArgs } from "node:util";
import { collect, confirmMail, digestMail, isBroad, parseTarget, targetHref, targetKey, targetLabel, token, type DigestGroup, type Feed, type Frequency, type Mail } from "../worker/core.js";

const { values } = parseArgs({
  options: {
    feed: { type: "string", default: "dist/alerts/feed.json" },
    since: { type: "string" },
    watch: { type: "string", multiple: true },
    email: { type: "string", default: "watcher@example.com" },
    frequency: { type: "string", default: "daily" },
    site: { type: "string", default: "https://kinepedia.com" },
    confirm: { type: "boolean", default: false },
    html: { type: "boolean", default: false },
  },
});

if (!existsSync(values.feed!)) {
  console.error(`${values.feed} is missing: run \`npm run build\` first.`);
  process.exit(1);
}
const feed = JSON.parse(readFileSync(values.feed!, "utf8")) as Feed;
const since = values.since ?? feed.latest;
const events = feed.events.filter((e) => e.date >= since);
const frequency: Frequency = values.frequency === "weekly" ? "weekly" : "daily";
const site = { url: values.site!.replace(/\/$/, ""), name: "Kinepedia", steward: "Municipal Robotics" };

// with no --watch: the vendor, robot and part the newest events are about, plus a filter
const sample = () => {
  const robot = events.find((e) => e.kind === "robot");
  const part = [...feed.events].reverse().find((e) => e.part);
  return [
    robot && `robot:${robot.row}`,
    robot && `vendor:${robot.vendor}`,
    part && `part:${part.part}`,
    "filter:robots?type=humanoid&price_max=50000",
  ].filter((x): x is string => !!x);
};
const watches = values.watch?.length ? values.watch : sample();

const print = (m: Mail) => {
  console.log("─".repeat(78));
  console.log(`To: ${m.to}\nSubject: ${m.subject}`);
  for (const [k, v] of Object.entries(m.headers)) console.log(`${k}: ${v}`);
  console.log(`\n${m.text}`);
  if (values.html) console.log(`\n--- html ---\n${m.html}`);
};

console.log(`dry run: nothing is sent. ${events.length} events since ${since}; feed has ${feed.events.length} (latest ${feed.latest}).`);
const groups: DigestGroup[] = [];
for (const raw of watches) {
  const target = parseTarget(raw, feed);
  if (!target) {
    console.error(`not a watch: ${raw} (robot:<slug>, actuator:<vendor/model>, vendor:<slug>, part:<kind/id>, filter:<robots|actuators|hands|vendors>?<query>, all, cat:<new-robots,prices,…>)`);
    process.exitCode = 1;
    continue;
  }
  const label = targetLabel(target, feed);
  const href = targetHref(target, feed);
  const w = token("w");
  if (values.confirm) print(confirmMail({ site, to: values.email!, label, href, frequency, confirmUrl: `${site.url}/api/confirm?t=${w}`, broad: isBroad(target), img: feed.pics?.[href] }));
  // a filter compares with what it matched on the previous run; a dry run has none, so it shows changes only
  const { items } = collect(target, events, feed, null);
  console.log(`${targetKey(target, feed)} → ${items.length} lines`);
  if (items.length) groups.push({ label, href, items, unsubscribeUrl: `${site.url}/api/stop?t=${w}`, broad: isBroad(target) });
}
if (groups.length) print(digestMail({ site, to: values.email!, frequency, groups, unsubscribeAllUrl: `${site.url}/api/stop?t=${token("s")}`, pics: feed.pics }));
else console.log("no watch has news in these events: no digest.");
