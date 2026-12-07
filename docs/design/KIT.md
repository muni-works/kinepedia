# The kit

The shared parts of the redesign, drawn on the `Kit-*-v2` boards in [v2/](v2/). Pages are
rebuilt from these and nothing else. A sample of every part, on real records, is at
[`/kit/`](../../src/pages/kit/index.astro) (noindex, not linked, not in the sitemap; delete it once
the pages use the kit).

Rules that hold everywhere (Pilot Light): paper ground, IBM Plex Sans / Mono / Serif, no
rounded corners, orange `--sel` only for focus and hover, sentence case, no needless rules. No
eyebrows above titles, no counts or numbering in titles, no claims or disagreements UI: one
value per spec with a small source number. An empty cell or value is a muted dot (`.k-z`).
Every value comes from records through `src/lib`; components never compute or invent one.

Files:

| what | where |
| --- | --- |
| shell (masthead, find box, footer, tokens) | `src/layouts/Base.astro` |
| kit classes | `src/styles/kit.css` (global, imported by Base) |
| components | `src/components/kit/*.astro` |
| data shapes and record builders | `src/lib/kit.ts` |
| addresses (incl. `termHref`, `slugify`) | `src/lib/routes.ts` |
| find box index | `src/pages/find.json.ts` → `/find.json` |

## Shell: `Base.astro`

Props (all the old ones still work):

| prop | type | |
| --- | --- | --- |
| `title` | string | page title; " \| Kinepedia" is added |
| `description` | string | meta description |
| `section` | `"actuators" \| "robots" \| "vendors" \| "compare" \| "learn"` | lights that nav item |
| `crumbs` | `(string \| { label, href })[]` | the page's path. **Used only with 2+ entries** (detail pages): the last entry shows beside the lit nav item and opens the whole path as a dropdown (`.k-here`) |
| `edit` | string | repo path for the footer's "Edit this page" (a file, or a folder) |
| `image` | string | link-preview picture |
| `home` | boolean | front page title |
| `noindex` | boolean | keeps the page out of search |

Masthead, one row: logo · nav (Actuators, Robots, Vendors, Compare, Learn; on detail pages the
page's name follows the lit item and opens its path) · find box. The find box searches every actuator, robot and vendor with a page
(`/find.json`, built from records, fetched on first focus). `/` focuses it from anywhere but a
text field; arrows move, Enter opens, Escape clears.

Footer, four columns: Kinepedia (tagline, steward), Data, Learn, Contribute (edit, report a
problem, how to contribute, licences).

Content width stays what it was (body max 1240px, gutter `--gutter`), not the boards' 1120px,
so the home hero does not move.

## Tokens (`:root` in Base)

`--bg #f3eee4` paper · `--surface #fbf8f2` panels · `--raised #e9e2d5` picked rows, pressed ·
`--line #d9cfbf` hairlines · `--hi` (= `--line-hi`) `#8a7a64` box outlines, muted dot ·
`--text #1a140e` · `--label #655644` dim text · `--sel #d45500` focus/hover only · `--caret` ·
`--warn` · `--fault` · `--info` · `--sans` `--mono` `--serif` · `--ease` · `--gutter`.

## Global classes (`kit.css`)

All start with `k-`, so they never meet the older global or scoped classes (`.chip`, `.panel`,
`.card`, `.lede`, `.foot` … are taken). Global, so markup you pass into a slot is styled too.

| class | what |
| --- | --- |
| `.k-tt` | serif 64px title (PageTitle uses it) |
| `.k-lede` | 17px one-line lede, label colour |
| `.k-h2` | serif 32px section heading |
| `.k-lbl` | mono 11px label |
| `.k-read` | long-form reading (serif 18/30, h2 28px) |
| `.k-term` | a glossary term in running text (dotted underline); link with `termHref(slugify(term))` |
| `.k-z` | the muted dot for an empty value: `<span class="k-z">·</span>` |
| `.k-a` | a plain link that turns `--sel` on hover |
| `.k-chip` / `.live` / `.on` | small boxed word; `.live` dark outline (e.g. on sale); `.on` filled |
| `.k-btn` / `.k-btn.k-ink` | bordered button; `.k-ink` the one primary per view |
| `.k-in` | text/number input |
| `.k-sel` | a `<select>` drawn as the boards' picker |
| `.k-panel` + `.k-bar` | framed box with a dark title bar; `.k-bar a` / `.k-bar-note` on the right |
| `.k-tool` | toolbar line (mono 12, label) for chart axis pickers |
| `.k-db` | inline bar before a number; set `width` in px (DataTable's bar cell does it) |
| `table.k-table` | the table look, if you hand-write a table (`.l` left, `.v` vendor, `.n` name, `tr.pick`) |

## Glossary links

```ts
import { termHref, slugify } from "../lib/routes";
termHref(slugify("Peak torque")); // "/learn/glossary/peak-torque/"
```

`slugify` is also what the glossary page uses for its anchors, so a spec label from
`lib/specs` always maps to the same slug. The term pages themselves are the learn session's job;
until they exist these links 404, so `datasheet()` only adds them with `terms: true`.

## Components

Each file has a usage comment at the top. Data shapes live in `src/lib/kit.ts`.

### PageTitle

Serif title, one-line lede, optional buttons on the right.

| prop / slot | type |
| --- | --- |
| `title` | string |
| `lede?` | string |
| `as?` | `"h1"` (default) \| `"h2"` |
| slot `actions` | buttons (`.k-btn`) |

```astro
<PageTitle title="Robots" lede="Price, size, joints and the actuators inside.">
  <a slot="actions" class="k-btn" href={COMPARE}>Compare</a>
</PageTitle>
```

### FilterBar

Name box, one button per facet (shows its value when active: "Peak: ≥ 100 N·m",
"Type: humanoid", "Bus: CAN +1"), clear, count ("12 of 73 actuators", or "73 actuators" when
nothing is filtered), sort. Generic: it reads only `data-*` on the rows of the table with id
`for`.

| prop | type |
| --- | --- |
| `for` | id of the table |
| `noun` | plural for the count |
| `placeholder?` | name box placeholder; leave out to hide the box |
| `facets?` | `Facet[]`: `{ key, label, kind: "set", options? }` or `{ key, label, kind: "range", unit?, step? }` |
| `sorts?` | `SortOption[]`: `{ key, label, first?: "asc" \| "desc" }`, each offered in both directions |
| `sort?` | `{ key, dir }` the starting sort (pass the same to DataTable) |

Contract:

- **Rows**: `table#<for> tr[data-row]`, each with `data-id` (the record id).
- **Keys**: `data-<key>` is read by attribute name, so any spelling works. `row`, `id` and
  `name` are reserved (`name` is the name box's text).
- **Name box** searches `data-name` (falls back to the row's text). Every word must match.
- **Set facet** `data-<key>="a|b"`: several values joined with `|`; the row matches when any is
  chosen. Choices are the values found on the rows (or `options`, for order and wording), with
  a count beside each.
- **Range facet** `data-<key>="123.4"`: a plain number. An empty or missing value never matches
  an active range.
- **Sort** by `data-<key>`: numbers when both parse, otherwise text; empty values always last.
- **Out**: the table dispatches `kit:filter` (bubbles) on load and after every change:
  `{ ids: string[] /* shown, in order */, shown, total, sort: { key, dir } | null, filters: Record<key, string[] | { min?, max? }>, q }`.
  The latest detail is also on `table.kitFilter` for scripts that start late.
- **In**: dispatch `kit:set` on the table with `{ key, values }` (set), `{ key, min, max }`
  (range; `null` clears a side), `{ q }`, or `{ clear: true }`. A chart that is dragged across
  sets ranges this way. `kit:sort` `{ key }` sorts by a key (DataTable's headers send it; same key
  again flips direction). A header sort the select doesn't offer is added to it, named after
  the header.

```astro
<FilterBar for="robots" noun="robots" placeholder="name or vendor"
  facets={[{ key: "type", label: "Type", kind: "set" }, { key: "price", label: "Price", kind: "range", unit: "$" }]}
  sorts={[{ key: "price", label: "Price", first: "asc" }]} sort={{ key: "price", dir: "asc" }} />
<DataTable id="robots" columns={columns} rows={rows} sort={{ key: "price", dir: "asc" }} />
<script>document.getElementById("robots")!.addEventListener("kit:filter", (e) => dim((e as CustomEvent).detail.ids));</script>
```

### ChartBand

A framed band with a title bar: the chart on the left, a 250px side panel on the right (drops
under the chart below 760px). The chart is the page's own.

| prop / slot | type |
| --- | --- |
| `title` | string |
| `link?` | `{ label, href }` at the right of the bar ("expand ↗") |
| `note?` | string there instead |
| `id?` | anchor |
| default slot | the chart |
| slot `side` | the side panel: `<div class="k-lbl">under the pointer</div>` + a card, or a `<p>` on how to use the chart |
| slot `tools` | toolbar above the chart (`x <select class="k-sel">…`) |

```astro
<ChartBand title="Price vs mass">
  <MyChart />
  <Fragment slot="side"><div class="k-lbl">in this chart</div><p>Filtered robots stay solid; the rest fade.</p></Fragment>
</ChartBand>
```

### DataTable

The one table look. Mono numbers right-aligned, text columns left, the muted dot in every empty
cell, optional compare ticks and compact/roomy toggle.

| prop | type |
| --- | --- |
| `id` | table id (FilterBar / CompareTray use it) |
| `columns` | `Column[]`: `{ key, label, unit?, align?: "num" \| "text", role?: "vendor" \| "name", title?, sort?: "asc" \| "desc" }` (`sort` makes the header a sort button) |
| `rows` | `Row[]`: `{ id, name?, cells: Record<key, Cell>, data?: Record<key, string \| number \| null>, picked? }` |
| `compare?` | first column of ticks (`input[data-compare]`, value = row id, `data-name` = row name) |
| `density?` | compact/roomy toggle above the table (remembered in localStorage) |
| `sort?` | `{ key, dir }`: rows are sorted by `row.data[key]` at build time, header marked |
| `label?` | accessible name |

`Cell` is one of: `string` / `number`; `null` / `undefined` / `""` (muted dot);
`{ text, href?, title?, card? }` (a link; `card` = actuator id for the existing HoverCard);
`{ chips: string[], live?: string[] }`; `{ bar: 0..1, text }` (the density bar, 56px at 1).
`row.data` becomes `data-<key>` on the `<tr>`; put `name` there for the name box.

```astro
<DataTable id="actuators" compare density sort={{ key: "density", dir: "desc" }}
  columns={[{ key: "vendor", label: "Vendor", role: "vendor" }, { key: "name", label: "Actuator", align: "text", role: "name" },
            { key: "peak", label: "Peak", unit: "N·m", sort: "desc" }]}
  rows={actuators.map((a) => ({ id: a.id, name: a.model, cells: { vendor: shortVendor(a.vendor), name: { text: a.model, href: actuatorHref(a.id) }, peak: … }, data: { name: …, peak: topTorque(a)?.value } }))} />
```

### CompareTray

The dark bar: "N picked · names · clear · Compare →". Follows the ticks of a DataTable with
`compare`, marks picked rows (`tr.pick`), stops picks at `max`, links with `compareHref(ids)`.
Hidden while nothing is picked; sticks to the bottom of the viewport.

| prop | type |
| --- | --- |
| `for` | id of the table |
| `max?` | most picks (default 4, the compare page's limit) |

```astro
<DataTable id="actuators" compare columns={columns} rows={rows} />
<CompareTray for="actuators" />
```

### Section

Section heading, optional mono note, optional button on the right.

| prop / slot | type |
| --- | --- |
| `title` | string |
| `note?` | string (e.g. "most torque per kilogram first") |
| `link?` | `{ label, href }`, drawn as `.k-btn` |
| `id?` | heading anchor |
| slot `end` | anything else for the right side |

```astro
<Section title="Datasheet" link={{ label: "Product manual ↗", href: manual.url }} />
```

### KeySpecs

The headline numbers as a 3-column ruled block.

| prop | type |
| --- | --- |
| `items` | `KeySpec[]`: `{ label, value: string \| null, unit?, note?, span?: 1 \| 2 \| 3, href? }` |
| `max?` | CSS max-width, e.g. `"520px"` |

```astro
<KeySpecs max="520px" items={[
  { label: "Peak torque", value: fmt(top.value), unit: "N·m", href: termHref(slugify("Peak torque")) },
  { label: "Torque density", value: roundText(d.value), unit: "N·m/kg", span: 2, note: "highest on record" },
]} />
```

### Datasheet

Spec groups as panels with title bars, one value per spec, a small source number after it.

| prop | type |
| --- | --- |
| `groups` | `SheetGroup[]`: `{ title, rows: { label, value: string \| null, unit?, source?: number, sourceHref?, term? }[] }` |
| `columns?` | 2 (default, panels flow into two columns at 420px+) \| 1 |

`datasheet(record, { groups?, specs?, terms? })` in `lib/kit` builds the groups: for actuators
(default) groups and labels from `lib/specs` `SPEC_GROUPS`/`SPECS`; for robots pass
`{ specs: ROBOT_SPECS, groups: ROBOT_SPEC_GROUPS }` (the robot pages' labels; height shown in cm).
The value is the headline value from `lib/headline` (full precision via `fmt`); the source
number is the record's `sources` in file order (`sourceNumbers(record.sources)`, use the same
numbering for your source list; `sourceHref` is `#source-<n>`). `terms: true` links each label to
`termHref(slugify(label))`. It is off by default because the term pages do not exist yet: the
learn session must generate a page for every `lib/specs` `SPECS` label (and `ROBOT_SPECS` labels
if robots link them) before the product session turns it on.

```astro
<Datasheet groups={datasheet(a)} />
<Datasheet groups={datasheet(robot.record, { specs: ROBOT_SPECS, groups: ROBOT_SPEC_GROUPS })} />
<ol>{Object.entries(a.sources).map(([k, s], i) => <li id={`source-${i + 1}`}>…</li>)}</ol>
```

### Cards

Tiles. Actuator: dark name bar, two or four specs, a note; a tile with no `href` is a part with
no record yet ("no record yet · add one ↗"). Robot: photo (or an empty frame), name, price, size.

| prop | type |
| --- | --- |
| `kind` | `"actuator"` \| `"robot"` |
| `items` | `ActuatorTile[]` (`{ name, href?, specs: Value[], note?, addHref? }`) or `RobotTile[]` (`{ name, href, photo, price, meta }`) |
| `layout?` | `"row"` (default, fixed width, wraps) \| `"grid"` (auto-fill 200px+) |
| `width?` | px in a row (220 actuator, 200 robot) |

Builders: `actuatorTile(a, { specs?: ("torque" | "speed" | "mass" | "density" | "price")[], note?, vendor? })`
(default torque and speed) and `robotTile(robot)`.

```astro
<Cards kind="actuator" items={uses.map((u) => actuatorTile(u.a, { note: u.where }))} />
<Cards kind="robot" layout="grid" items={robots.map(robotTile)} />
```

## Decisions and gaps

- **Not built**: the vendor map (`Kit-Map-v2`), waiting on a data decision.
- **Left out on purpose** (owner's rules): `.eye` (eyebrows), `.cnt` (counts in titles), `.cl`
  and `.spec .st` (claims and disagreements).
- **KeySpecs labels** are sentence case, not the board's uppercase tracked `.tb .k`.
- **Density toggle** is on no board; it is one prop (`density`) and two words above the table.
- **Footer**: the board's "Made in Cleveland, Ohio" line is not on record anywhere in the repo,
  so it is left out; the blurb is the site's tagline from `lib/site`.
- **Width**: body stays 1240px with the old gutter (not the boards' 1120px) so the home hero
  does not move.
- Old shared components (`RecordsTable`, `RobotsTable`, `Explorer`, `HoverCard`,
  `ProductMedia`, `Plate`, `PageMeta`, `ActuatorCard`) and the old global classes (`.chip`,
  `.section`, `.meta`, `.display`, `.heading`, `.reading`) still work; migrate off them page by
  page. `HoverCard` works with DataTable: give a name cell `card: a.id`.
