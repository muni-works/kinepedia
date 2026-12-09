# Does the G1-shaped graph schema fit a second robot? Findings from the H1

Written 2026-12-09 while adding `data/graph/unitree/h1.yaml`. No change was needed to the schema,
`scripts/validate.ts`, `src/lib/graph.ts` or `SupplyChain.astro`: the H1 file validates and
renders with them as they are. Everything below is friction, not breakage.

## 1. Company and line edges are duplicated across robots (the big one)

**Built, 2026-12-09:** `data/graph/unitree/_maker.yaml` now holds the filing edges once, with an
explicit `applies_to` list per edge in place of the machine-readable period proposed below
(`docs/graph.md`, "A maker's shared file"). The three G1 drifts listed here are fixed with it: the
two prospectus edges are out of the G1 graph, table cells are joined with ` ... `, and Realman and
the humanoid-camera line are entered for the G1 too. Findings 2 to 5 were settled the same day; each says how below.

Of the H1's 36 edges, 27 come from R1/R2 and 25 of those are `scope: company` or `line`. 23 match
an edge in g1.yaml on component, relation, target, source and scope. With them come 2 duplicated
filing `sources` and 11 duplicated org/facility nodes (the maker, 9 suppliers, the plant). Two
robots in, the copies already drift:

- quote spelling: g1.yaml joins table cells with no space ("杭州锐锋电子科技有限公司351.47贴片、线材定制"),
  h1.yaml with ` ... `; the same company row is quoted from different years;
- coverage: the H1 enters 睿尔曼 (2024 hands) and the extra humanoid-camera line; the G1 file,
  covering the same period, does not;
- the G1 file cites the prospectus core-technology table as `company`, which the H1 reading found
  to say only "several products" (`sources.md`).

Each new Unitree robot repeats the same ~20 edges, and a correction has to be made in every file.

**Proposal: a maker-level file the robot files draw from.** Not built: it needs changes in the
schema, validator and loader, not just a data file.

- `data/graph/unitree/_company.yaml` (or `data/graph/vendors/unitree.yaml`) with `vendor: unitree`
  instead of `robot:`, holding the filing sources, the supplier and facility nodes, and edges whose
  `from` is a component *kind* rather than a robot's node (`structure`, `compute` …), each with
  `scope: company | line`, `period`, and optionally `applies_to` (see 2).
- A robot file keeps its model-scope edges and its own component nodes; the loader merges the
  vendor file's edges onto components with the same id, keeping a robot's period filter:
  an edge is dropped for a robot whose sale date is after the edge's period ends. That needs a
  machine-readable period (`period: {from: 2023, to: 2025-09}`) and the robot's sale date (on
  the record or in the graph file), which would also turn the "left out because too early" rule
  in docs/graph.md into a check instead of a reading.
- Validator: the vendor file is not a robot file. Today every YAML under `data/graph` must have
  `robot` equal to its path and a robot record, so the file would need its own branch (and a
  leading `_` or a separate folder so `graphFiles` can tell them apart). Component ids would need a
  shared vocabulary (they are already identical across g1 and h1).
- Size: schema (a second top-level shape), validator (~30 lines), loader (merge + period filter,
  ~20 lines), docs. Moderate; worth doing before a third Unitree robot.

## 2. `scope` has no level for a named series

**Settled:** `scope: series`, only in the maker's shared file; the page prints the models the
edge is entered for ("the G1 and H1 series").

R2 says "G1、H1 系列人形机器人" and "H1 与 G1 系列人形机器人". "H1 系列" is the H1 and the H1-2
(R1 p. 8-1-1-176 calls the H1-2 "H1 的强化版产品"). These are entered as `scope: model`, which
the page prints with no qualifier. Neither `model` (this robot) nor `line` (every humanoid) is
right. Options: a `series` scope with the series named, or an `applies_to: [unitree/h1, unitree/g1]`
list that the page prints ("the G1 and H1 series"). The list would also serve the vendor file
above. Same issue in g1.yaml.

## 3. One quote per edge cannot show a supplier across years

**Settled:** an edge takes `more`, further rows each with `period`, `at` and `quote`, all checked
against the saved text. Ruifeng, Yichuang, Yaoli (core boards and cameras) and Yinshi carry their
other years' rows.

Ruifeng is in the 2023, 2024 and 2025 rows; Yichuang in 2022 to 2025. An edge holds one quote, so
`period` ("2023 to September 2025") claims more than the quoted row shows, and a `note` says the
rest. Either allow `quote` to be a list (one per row, each with its `at`), or narrow `period` to
the quoted row and accept one edge per year. Precedent in g1.yaml is the wide period.

## 4. Purchase categories that name no part of the robot

**Settled:** relation `supplies` (org to `maker`), only in the maker's shared file. The two 2023
distributors are entered for the H1 and listed under "Also supplying Unitree", apart from any
component.

R1 lists 2023 distributors of "模块" (modules) and "模块、开发板" (modules, development boards).
They fall in the H1's period, but no component fits without inference. The schema has nowhere to
say "supplies Unitree, part unknown". A company-level `supplied_by` from a generic node (e.g. a
component `unknown` or an org-to-maker edge `supplies`) would let them be shown with their scope,
instead of only in notes.

## 5. Smaller points

**Settled:** `at` may be a web page's heading; `column` records a comparison table's column (no
edge needs it yet: the one quote taken from unitree.com/h1/ is not from its comparison table);
the loader already keeps generic parts out of the figure's names, so the encoder and IMU now
point at the record's parts and the repeated encoder edges are gone from both files; and a
`contains` edge that repeats the record's quote now fails validation.

- **No `at` for maker pages.** Section names ("M107 Joint Motor", "Robot Specifications") would
  help on long doc pages; `at` says "page number as printed", which a web page does not have.
- **The figure puts a component's `parts` in the suppliers' column.** `graphView` turns each part
  a component names into a left-column node beside the makers. For a branded part (Mid-360,
  RealSense D435, Intel Core i5) that reads well; for the record's generic parts
  (`sensors/dual-encoder`, `sensors/imu`) it puts "Dual encoder" and "IMU" in a list of companies.
  The H1 file therefore does not point at those two, and repeats the encoder sentence as a
  `contains` edge instead, which is the duplication `parts` exists to avoid. Fix belongs in the
  loader (only parts with a maker go left; generic ones go in the component's "On the H1" cell),
  not in the data. Not changed here (the figure session owns those files).
- **A component with `parts` and a `contains` edge duplicates the record.** Nothing warns if the
  same sentence is entered both ways.
- **Pages that cover two versions.** unitree.com/h1/ is an H1 / H1-2 comparison table; a quote
  has to be taken from the right column by hand and nothing records which column. A `column` or
  `variant` note on the edge would make it checkable. (Used About H1, which is H1-only, wherever
  it had the same row.)
- **Groups held.** joints / power / computing / sensing / body fit the H1 without change. The
  optional hand is still in `body` with `note: optional`.
- **Quote checking.** Now done by the build (`scripts/graph-text.ts`) against `sources/`. The
  two filings' text is kept once, with the maker's shared file.
