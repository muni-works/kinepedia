// The incremental run shared by images.mjs and robot-images.mjs.
//
// Each script hosts copies of photos listed in research and writes a JSON map of them for the
// site. A manifest next to the research (committed) records, for every id, the source entry its
// hosted photo was made from, or that it has none ({ hosted: false }). A run then fetches only:
//   - ids whose source entry differs from the manifest's (new or edited research)
//   - ids whose hosted file or JSON entry has gone missing
//   - ids named on the command line (always re-checked and re-downloaded)
// Everything else is kept as it is, byte for byte, without a request. A failed fetch never drops
// anything: the old photo, its JSON entry and its manifest entry stay, so the next run tries
// again. Only an id removed from the research is removed from the JSON (its file is left).
//
// The site JSON is edited in place, not rebuilt, so its key order and any hand edits to kept
// entries survive (src/data/images.json's HEBI pages were pointed at the product page by hand).
//
// Flags: --dry-run lists what would be fetched and fetches nothing.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { blockedHosts } from "../scripts/fetch/fetcher.mjs";

const readJson = (file, fallback) => (existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : fallback);
const writeIfChanged = (file, data) => {
  const text = JSON.stringify(data, null, 2) + "\n";
  if (existsSync(file) && readFileSync(file, "utf8") === text) return false;
  writeFileSync(file, text);
  return true;
};

/**
 * @param {object} o
 * @param {string} o.label          what the photos are, for the log ("images", "robot photos")
 * @param {string} o.outFile        the site JSON
 * @param {string} o.manifestFile   the manifest
 * @param {string} o.about          the manifest's _about line
 * @param {{id: string, source: object}[]} o.entries  the research, in order, one per id
 * @param {(id: string) => string} o.fileOf          absolute path of an id's hosted photo
 * @param {(id: string, source: object) => Promise<{entry: object} | {fail: string}>} o.fetchOne
 *        checks and downloads one photo, writes its file only on success, returns its JSON entry
 */
export const runHosted = async ({ label, outFile, manifestFile, about, entries, fileOf, fetchOne }) => {
  const args = process.argv.slice(2);
  const dry = args.includes("--dry-run");
  const named = args.filter((a) => !a.startsWith("--"));
  const ids = new Set(entries.map((e) => e.id));
  for (const id of named) if (!ids.has(id)) console.log(`unknown id ${id}: not in the research`);

  const out = readJson(outFile, {});
  const hasManifest = existsSync(manifestFile);
  const recorded = readJson(manifestFile, { entries: {} }).entries;

  // first run with a manifest: take what is hosted today as made from today's research
  if (!hasManifest) {
    for (const { id, source } of entries)
      recorded[id] = { source, hosted: !!out[id] && existsSync(fileOf(id)) };
    console.log(`no manifest yet: recorded ${entries.length} entries as they stand`);
  }

  let fetched = 0;
  let failed = 0;
  for (const { id, source } of entries) {
    if (named.length && !named.includes(id)) continue;
    const m = recorded[id];
    const why = named.length
      ? "named"
      : !m
        ? "new"
        : !isDeepStrictEqual(m.source, source)
          ? "research changed"
          : m.hosted && !(out[id] && existsSync(fileOf(id)))
            ? "hosted file missing"
            : null;
    if (!why) continue;
    if (dry) {
      console.log(`would fetch ${id} (${why})`);
      continue;
    }
    const r = await fetchOne(id, source).catch((e) => ({ fail: e.message }));
    if (r.entry) {
      fetched++;
      out[id] = r.entry;
      recorded[id] = { source, hosted: true };
      console.log(`hosted ${id} (${why})`);
      continue;
    }
    failed++;
    if (out[id] && existsSync(fileOf(id))) {
      // keep the photo and the old manifest entry, so a changed source is tried again next run
      console.log(`failed ${id}: ${r.fail}; kept the photo already hosted`);
    } else {
      recorded[id] = { source, hosted: false };
      console.log(`failed ${id}: ${r.fail}; no photo (name it to try again)`);
    }
  }

  for (const id of Object.keys(out))
    if (!ids.has(id)) {
      if (!dry) delete out[id];
      console.log(`${dry ? "would remove" : "removed"} ${id}: no longer in the research`);
    }

  const blocked = blockedHosts();
  for (const { host, status } of blocked) console.log(`refused: ${host} answered ${status}`);
  if (dry) return;

  // manifest in research order, so it diffs cleanly
  const entriesOut = Object.fromEntries(entries.filter((e) => recorded[e.id]).map((e) => [e.id, recorded[e.id]]));
  const wroteOut = writeIfChanged(outFile, out);
  const wroteManifest = writeIfChanged(manifestFile, { _about: about, entries: entriesOut });
  console.log(
    `${Object.keys(out).length} ${label} hosted; ${fetched} fetched, ${failed} failed` +
      `${wroteOut ? "" : "; site JSON unchanged"}${wroteManifest ? "; manifest updated" : ""}`,
  );
};
