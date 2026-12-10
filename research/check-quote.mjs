// Checks quotes against their pages exactly as the importers and scripts/check-claims.mjs do:
// the project's fetcher (honest user agent, robots.txt, no retries), the page reduced to text,
// and the quote's words found in order. Use it while researching, before a quote goes in a file.
//
// Run: node research/check-quote.mjs <url> "<quote>" ["<quote>" ...]
//      node research/check-quote.mjs --text <url>     print the text the checker sees
import { pageText, found } from "./verify.mjs";

const args = process.argv.slice(2);
if (args[0] === "--text") {
  console.log(await pageText(args[1]).catch((e) => `unreachable: ${e.message}`));
  process.exit(0);
}
const [url, ...quotes] = args;
let text;
try {
  text = await pageText(url);
} catch (e) {
  console.log(`unreachable: ${e.message}`);
  process.exit(2);
}
let bad = 0;
for (const q of quotes) {
  const ok = found(q, text);
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "MISS"} ${q}`);
}
process.exit(bad ? 1 : 0);
