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
  `to`), `made_at` (robot to facility), `alternate_for` (component to component).

Every edge has the source, a word-for-word `quote` in the source's language, `says` (what the
quote says in plain English, and no more), a `scope` and, where the source covers a span of
time, a `period`.

The robot's actuators and on-board parts are not entered again. A component lists the part ids
it stands for (`parts`), and the page reads them from the robot record with their own sources.

## Grades

- **stated**: the maker says it. Follows from a `maker` source.
- **documented**: a filing or datasheet shows it. Follows from a `filing` source.
- **inferred**: reasoned from sources and stated by none. The schema has the word so the idea has
  a place, but the validator refuses an inferred edge under `data/`: nothing inferred is published.

## Scope

A filing often speaks for the whole company. `scope` says what the source is about: `model`
(this robot, by name), `line` (every robot of its type from the maker) or `company`. The page
prints the wider scopes beside the line, so "supplies Unitree" is never read as "is in the G1".

## Rules

- A quote is contiguous text from the source. Cells of one table row are joined with ` ... `.
- A supplier a filing redacts stays unnamed. Never match "Supplier D" to a company, and never
  join an unnamed brand ("an international brand") to a part the maker names elsewhere.
- A company is entered under the name its source prints. Two sources naming what may be one
  company in two languages stay two nodes until a source says they are one.
- A supplier whose period ends before the robot went on sale is left out of that robot's graph.
- What other companies say about supplying a maker, relayed by the press, is not a source.
- Graph files are not yet in the change log (`npm run history`).

Reading notes for each graph, with what was left out and why, are under `research/bom/`.
