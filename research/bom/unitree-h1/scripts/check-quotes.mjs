import { readFileSync } from "node:fs";
import { parse } from "yaml";
const R = "research/bom/unitree-h1/raw/";
const map = { unitree_h1_page: ["h1-page.txt"], unitree_about_h1: ["about-h1.md"], unitree_inspire_dfx: ["inspire-rh56dfx.md"], unitree_inspire_dftp: ["inspire-rh56dftp.md"], sse_reply_1: ["sse-reply-1.layout.txt", "sse-reply-1.txt"], sse_reply_2: ["sse-reply-2.layout.txt", "sse-reply-2.txt"] };
const WINDOW = 400;
const strip = (s) => s.replace(/\s+/g, "").replace(/<\/?BR>/gi, "").replace(/\*\*/g, "");
// every piece in order, each starting within WINDOW chars of the end of the one before
const inOrder = (t, pieces) => {
  let start = t.indexOf(pieces[0]);
  while (start >= 0) {
    let end = start + pieces[0].length, ok = true;
    for (const p of pieces.slice(1)) { const i = t.indexOf(p, end); if (i < 0 || i - end > WINDOW) { ok = false; break; } end = i + p.length; }
    if (ok) return true;
    start = t.indexOf(pieces[0], start + 1);
  }
  return false;
};
const g = parse(readFileSync(process.argv[2], "utf8"));
let bad = 0;
for (const e of g.edges) {
  const pieces = e.quote.split(" ... ").map(strip);
  const hit = map[e.source].find((f) => inOrder(strip(readFileSync(R + f, "utf8")), pieces));
  if (!hit) bad++;
  console.log(hit ? "ok  " : "MISS", e.from, e.relation, e.to ?? "", hit ?? "");
}
process.exit(bad ? 1 : 0);
