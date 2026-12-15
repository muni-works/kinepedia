# Bill of materials graph

What a robot is made of, who designs each part, who supplies it and where it is built. One file
per robot at `data/graph/<vendor>/<model>.yaml`, checked against `schema/graph.schema.json` by
`npm run validate`, read by `src/lib/graph.ts` and drawn on the robot's page as "Supply chain"
(`src/components/product/SupplyChain.astro`). A robot with no file has no section.

## Shape

- `sources`: the documents cited, each `maker` (the robot maker's own pages, docs and code) or
  `filing` (a prospectus, an exchange or regulator reply, a certification exhibit, a datasheet).
- `nodes`: `component` (our plain name, with a `group`), `org` (a company, under the name its
  source prints, with our `gloss` in Latin letters) and `facility` (with a `place` from
  `data/places.yaml`). The robot itself is the id `robot`. An org may carry a `place` too, with
  `place_source` (url, word-for-word quote, retrieved) from a page that says where the company is:
  a filing's supplier description, or the company's own site (one that prints the name the node
  carries, or that the node's source links for it).
  Never read a place off a company's name. New place keys come from `scripts/places.ts`.
- `edges`: `contains` (robot to component), `designed_by`, `supplied_by`, `processed_by`
  (component to org), `bought_in` (a component bought from a seller the source does not name; no
  `to`), `made_at` (robot to facility), `alternate_for` (component to component), and, in a
  maker's shared file only, `supplies` (org to `maker`): a company a source lists as a supplier,
  naming what it sells ("modules") but no part of a robot. The page lists these apart, under
  "Also supplying", and never draws them into a component.

Every edge has the source, a word-for-word `quote` in the source's language, `says` (what the
quote says in plain English, and no more), a `scope` and, where the source covers a span of
time, a `period`. `at` says where the quote is: the page number as printed, or on a web page the
heading it sits under; `column` says which column of a table that compares versions it was read
from. Where a source lists the same thing period by period (a supplier in each year's table),
the further rows go in `more`, each with its `period`, `at` and `quote`, so `period` claims no
more than the rows quoted. Each is checked like `quote`.

The robot's actuators and on-board parts are not entered again. A component lists the part ids
it stands for (`parts`), and the page reads them from the robot record with their own sources.
A part with a maker or product name (Mid-360) is drawn as a name in the figure; a generic one
("IMU", "dual encoder") only fills its row. A `contains` edge that repeats the record's own
quote for such a part fails validation.

The robot record's actuators make a "Joint actuators" row of their own. A component with the id
`actuators` is that row: its edges (Tesla-designed actuators) join it rather than drawing a second
row. Use another id only for a part of the actuators the record does not list (a reducer, an
encoder). A graph with no components (only `made_at`) draws the map and no figure.

## Grades

- **stated**: the maker says it. Follows from a `maker` source.
- **documented**: a filing or datasheet shows it. Follows from a `filing` source.
- **inferred**: reasoned from sources and stated by none. The schema has the word so the idea has
  a place, but the validator refuses an inferred edge under `data/`: nothing inferred is published.

## Scope

A filing often speaks for the whole company. `scope` says what the source is about: `model`
(this robot, by name), `series` (several models the source names, such as "G1、H1 系列"; only in
a maker's shared file, where `applies_to` lists them and the page prints "the G1 and H1
series"), `line` (every robot of its type from the maker) or `company`. The page
prints the wider scopes beside the line, so "supplies Unitree" is never read as "is in the G1".

## A maker's shared file

What a filing says about all of a maker's products, or all its robots of one type, holds for
every robot it makes. It is entered once, in `data/graph/<vendor>/_maker.yaml`, not copied into
each robot's file:

- the file has `vendor` where a robot's file has `robot`, and holds the filing sources, the
  orgs and facilities, and the edges. It holds no components: a component is a robot's, and the
  robots share the ids (`structure`, `compute`, `hand` …) the edges start from;
- every edge carries `applies_to`, the robots it is entered for. That list is a reading, like the
  rule below on periods: a supplier listed only for 2023 is entered for the H1 (on sale from
  2023) and not the G1 (2024). One edge has one quote, so the quote must hold for every robot
  listed; if no one row does, enter two edges;
- an edge whose source names several robots ("G1、H1 系列") goes here too, as `scope: series` with
  those robots listed;
- a robot's own file keeps what is said of that model, and names the maker's orgs by id (a hand
  supplier named on the robot's own page is still the node in the maker's file). It may cite no
  source of its own (`sources: {}`, `edges: []`) when all its edges come from the maker's file; it
  still declares the components those edges start from (the AgiBot A2 Lite).

A robot's graph is its own file with the maker's edges for it laid over (`src/lib/graph-merge.ts`,
the one place this is done: the page, the validator and the change log all read through it). A
node or source of the maker's comes along only when an edge of that robot uses it. The saved text
of the maker's sources is at `research/bom/<vendor>/sources/`.

## Rules

- A quote is contiguous text from the source. Cells of one table row are joined with ` ... `.
- A supplier a filing redacts stays unnamed. Never match "Supplier D" to a company, and never
  join an unnamed brand ("an international brand") to a part the maker names elsewhere.
- A company is entered under the name its source prints. Two sources naming what may be one
  company in two languages stay two nodes until a source says they are one.
- A supplier whose period ends before the robot went on sale is left out of that robot's graph.
- What other companies say about supplying a maker, relayed by the press, is not a source.
- Every source has its text saved in the repo, and every quote must be found in it (below).
- A statement about "several" of a maker's products names no robot and is not `company` scope:
  it stays in the reading notes. (Unitree's prospectus says its joint technology, planetary
  reducer and dual magnetic encoding included, is used "在公司多款人形机器人、四足机器人产品中";
  that does not say the G1 has it.)

Reading notes for each graph, with what was left out and why, are under `research/bom/`.

## Saved source text and the quote check

The text of each source a graph cites is kept at
`research/bom/<vendor>-<model>/sources/<source id>.txt` (for `data/graph/unitree/g1.yaml`, that
is `research/bom/unitree-g1/sources/`); a maker's shared file keeps its own at
`research/bom/<vendor>/sources/`). The fetched file itself (PDF, HTML) is not committed; its
size and sha256 are, so a later read can tell whether the document changed. A saved file starts
with a header, then `---`, then one or more sections:

```
source: sse_reply_1
url: https://static.sse.com.cn/…/002178_20260320_OE27.pdf
retrieved: 2026-12-08
read with: curl, default user agent (not disguised)
document: application/pdf, 3205674 bytes, sha256 7b5e…
---
==== pdftotext version 25.09.1 ====
…
==== pdftotext version 25.09.1, -layout ====
…
```

`url` and `retrieved` must match the graph file's `sources` entry. A filing whose tables read
differently in reading order and in layout order keeps both extractions as two sections; a quote
is checked against one section at a time. Save a source with

```bash
npx tsx scripts/graph-text.ts save data/graph/unitree/_maker.yaml sse_reply_1 ~/Downloads/OE27.pdf --read-with "curl, default user agent (not disguised)" --extraction default,layout
```

(`--html` strips a saved web page to its text; a `.txt` or `.md` as served, or page text copied
from the in-app browser for a site that refuses plain fetches, is kept as is, with `--read-with`
saying so.) Re-read a source by saving it again with a new `retrieved` in the graph file.

`npm run validate`, and so `npm run build`, fails when:

- a source has no saved text, or its header's `url` or `retrieved` disagrees with the graph file;
- a saved file belongs to no source the graph cites;
- an edge cites a source read from photographs (`extraction: image`, such as an FCC internal
  photos exhibit) without an `at` page and a `note` saying what was read. Such a source has no
  text to save, so its quotes, the markings as printed, are not machine-checked;
- an edge's `quote` is not in its source's saved text. The check ignores whitespace (PDF text
  breaks lines and pads table cells) and forgives nothing else: no case, width or punctuation
  folding. A quote of table cells joined with ` ... ` passes when each piece is there, in order,
  in the same section. The pieces aren't required to sit near each other, so keep ` ... ` for
  the cells of one row as the rules say.

The error names the edge, e.g. `edges[12] (battery-cells bought_in): quote not in the saved text
of "sse_reply_1" (…)`. `npx tsx scripts/graph-text.ts check` runs the same check alone.

## Drift and the change log

Edges are claims like a record's. `scripts/check-claims.mjs` reads them (`claimsOf` turns each
edge into `{ where: "edges (<from> <relation> <to>)", url, quote }`) and holds them to the live
page, not the saved text: on a pull request it fetches only new or edited edges, and with
`--all` (the weekly `drift.yml`) every edge in every file under `data/graph`. The live match is
looser than the build's (node `place_source` quotes go the same way: `nodes (<id>) place`) (the shared page text is lower-cased and stripped of punctuation), it
ignores spaces so short Chinese cells aren't skipped, and for a PDF it also tries pdftotext's
`-layout` reading, as the saved text does.

`npm run history` logs edges as facts of their robot, the maker's shared edges under each robot they
are entered for: `graph[<from> <relation> <to>]` (`-` for a
`bought_in` with no `to`), valued in words with the scope, e.g. "Joint motor designed by Unitree
Robotics (company)", against the source url. Two sources for one edge are one fact with a list of
values and urls. Adding, removing, retargeting or rescoping an edge, or moving it to another
source, is an event; editing `says`, a quote's wording or `at` is not. Run it after a graph
change like after a record change. The first run after this landed logs every G1 edge as `added`
(29 facts from 33 edges).

What a scheduled job needs to call, without anything graph-specific of its own:

- `node scripts/check-claims.mjs --all`: every record claim and every graph edge against today's
  pages; exit 1 if a quote is gone, warnings for pages it can't fetch. Needs network and
  `pdftotext` (poppler) on the runner. A gone quote is a reason to re-read the source and save
  its text again, never to edit the saved text by hand.
- `npm run validate`: the offline check above; it needs neither network nor `pdftotext`.
- `npm run history`, only if the job also commits data changes.
