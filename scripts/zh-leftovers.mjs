// Lists the English left on a zh page: text runs with a word of three or more Latin letters, minus
// the names on record. A helper for growing src/lib/i18n/zh.ts, not a check: names stay in Latin.
//   node scripts/zh-leftovers.mjs http://localhost:4321/zh/robots/unitree-g1/
const url = process.argv[2];
const html = await (await fetch(url)).text();
const text = html
  .replace(/<(script|style|svg|head)\b[\s\S]*?<\/\1>/g, " ")
  .replace(/<[^>]+>/g, "\n")
  .replace(/&[a-z#0-9]+;/g, " ");
const runs = [...new Set(text.split("\n").map((s) => s.trim()).filter((s) => /[A-Za-z]{3,}/.test(s)))];
console.log(runs.join("\n"));
