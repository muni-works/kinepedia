# The kit

The shared parts of the redesign, drawn on the `Kit-*-v2` boards in [v2/](v2/). Every page is
built from these.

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

Props:

| prop | type | |
| --- | --- | --- |
| `title` | string | page title; " \| Kinepedia" is added |
| `description` | string | meta description |
| `section` | `"actuators" \| "robots" \| "chips" \| "sensors" \| "models" \| "software" \| "vendors" \| "learn"` | lights that nav item |
| `crumbs` | `(string \| { label, href })[]` | the page's path. **Used only with 2+ entries** (detail pages): drawn as a plain trail (`.k-trail`) in the space above the page title; the header only lights the section |
| `edit` | string | repo path for the footer's "Edit this page" (a file, or a folder) |
| `image` | string | link-preview picture |
| `home` | boolean | front page title |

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
`--text #1a140e` · `--label #655644` dim text · `--sel #d45500` focus/hover only ·
`--warn` · `--info` · `--sans` `--mono` `--serif` · `--ease` · `--gutter`.

Dark theme: the same tokens get night values under `@media (prefers-color-scheme: dark)` in
Base (warm near-black ground, paper-toned ink, orange still only for focus and hover); there is
no toggle, it follows the system. So a colour must come from a token, never a literal. A studio
shot on white is multiplied into its frame, which would turn it black on a dark ground, so a
frame that blends one sets `background: var(--stage, <its light colour>)`: `--stage` exists
only in the dark theme (a light paper), so the light theme keeps its colour. Things drawn on a
stage take `.k-on-stage`, which gives them the light theme's ink. A photo drawn whole (not blended) dims
with its frame in dark: the frame takes `filter: var(--photo-dim, none)`.

Base also keeps three older globals that components still use: `.meta` (mono 14, label
colour), `.chip` (the hover card's tags) and `.tip` (the site tooltip).

## Global classes (`kit.css`)

All start with `k-`, so they never meet the older global or scoped classes (`.chip`, `.panel`,
`.card`, `.lede`, `.foot` … are used by older components). Global, so markup you pass into a slot is styled too.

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
`lib/specs` always maps to the same slug. Each term has its own page
(`src/pages/learn/glossary/[slug].astro`).

## Components

Each file has a usage comment at the top. Data shapes live in `src/lib/kit.ts`.

### PageTitle

Serif title, one-line lede, optional buttons on the right.

| prop / slot | type |
| --- | --- |
| `title` | string |
| `lede?` | string |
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
- **Paging** `page={200}` (optional): only the first 200 matching rows are shown, and a line
  under the table (`.k-more`: "200 of 1394 shown" and a "Show 200 more" button) adds a page at a
  time. Any filter or sort change starts again at the first page. Every row is still in the
  page, so filters, counts and `kit:filter`'s `ids`/`shown` cover every match, not the rows on
  screen. The change log uses it.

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
`{ chips: string[], live?: string[] }`; `{ bar: 0..1, text }` (the density bar, 56px at 1);
`{ links: { text, href, title? }[] }` (a comma-separated list of links that wraps, e.g. "Used in").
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
Allows four picks, the compare page's limit. Hidden while nothing is picked; sticks to the bottom
of the viewport.

| prop | type |
| --- | --- |
| `for` | id of the table |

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
| `quotes?` | id of the element holding quoted rows: adds a "quotes off/on" switch (`.k-qsw`) that prints every quote in it |

```astro
<Section title="Datasheet" link={{ label: "Product manual ↗", href: manual.url }} />
```

### Quotes

A cited row's source number opens the source's own words under the row. Mark the row
`data-quote-row`. Make its number a `<button class="k-ref" aria-expanded="false">`. Put the
words in a `.k-quote` with a `<small>` line giving the source and where it is from: a
`<blockquote>` in a div, a `<span>` inside a `<p>`. Pressing the number, or anywhere in the row
that isn't a link, toggles `data-open` on the row. `<Section quotes="…">` sets
`data-quotes-all` on its target, which shows every quote at once. The behaviour lives in
`kit/Quotes.astro`, which Section includes. On board and the supply chain use it.

### Watch

"Watch" (a record, vendor or part page) or "Watch this filter" (a table), opening a small form
under the button: email, at most once a day or a week, the Turnstile check (loaded on first
open), the consent line. Posts to the alerts Worker's `/api/watch`. Drawn only when the build
has `PUBLIC_WATCH=1`; see [../alerts.md](../alerts.md).

| prop | type |
| --- | --- |
| `target?` | `robot:<slug>`, `actuator:<vendor/model>`, `vendor:<slug>`, `part:<kind/id>` |
| `label?` | what the form calls it ("Unitree G1") |
| `table?` | `robots` / `actuators` / `vendors`: watch that table's current filter (read from `table.kitFilter`) |
| `align?` | `left` / `right` (default): the button edge the form lines up with; it is shifted back inside the window either way |
| `row?` | on its own line at the right (`.k-watch-row`), for a table page under its filter bar |

On product pages it goes in ProductTop's `watch` slot; on a vendor page in PageTitle's
`actions`; on a table page with `row`, under the filter bar.

```astro
<Watch slot="watch" target={`robot:${robot.slug}`} label="Unitree G1" align="left" />
<Watch table="robots" row />
```

### KeySpecs

The headline numbers as a 3-column ruled block.

| prop | type |
| --- | --- |
| `items` | `KeySpec[]`: `{ label, value: string \| null, unit?, note?, span?: 1 \| 2 \| 3, href? }` |

```astro
<KeySpecs items={[
  { label: "Peak torque", value: fmt(top.value), unit: "N·m", href: termHref(slugify("Peak torque")) },
  { label: "Torque density", value: roundText(d.value), unit: "N·m/kg", span: 2, note: "highest on record" },
]} />
```

### Datasheet

Spec groups as panels with title bars, one value per spec, a small source number after it.

| prop | type |
| --- | --- |
| `groups` | `SheetGroup[]`: `{ title, rows: { label, value: string \| null, unit?, source?: number, sourceHref?, term? }[] }` |
| default slot | extra hand-built panels (`<div class="k-panel">`) that flow after the groups, e.g. downloads |

`datasheet(record, { groups?, specs?, terms? })` in `lib/kit` builds the groups: for actuators
(default) groups and labels from `lib/specs` `SPEC_GROUPS`/`SPECS`; for robots pass
`{ specs: ROBOT_SPECS, groups: ROBOT_SPEC_GROUPS }` (the robot pages' labels; height shown in cm).
The value is the headline value from `lib/headline` (full precision via `fmt`); the source
number is the record's `sources` in file order (`sourceNumbers(record.sources)`, use the same
numbering for your source list; `sourceHref` is `#source-<n>`). `terms: true` links each label to
`termHref(slugify(label))`; the product and robot pages pass it. It is off by default: only turn
it on where every label has a term page (the build output is the check).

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
| `layout?` | `"row"` (default: 220px actuator tiles, 200px robot tiles, wrapping) \| `"grid"` (auto-fill 200px+) |

Builders: `actuatorTile(a, { specs?: ("torque" | "speed" | "mass" | "density" | "price")[], note?, vendor? })`
(default torque and speed) and `robotTile(robot)`.

```astro
<Cards kind="actuator" items={uses.map((u) => actuatorTile(u.a, { note: u.where }))} />
<Cards kind="robot" layout="grid" items={robots.map(robotTile)} />
```

### PlaceMap

Board `Kit-Map-v2`. A framed band: the world, an East Asia inset and a list by country. One dot
per city, sized by `weight`; inset dots carry the city's name where there is room.

```astro
<PlaceMap title="Where they are" note="52 of 68 vendors have a headquarters on record" dots={map.dots} groups={map.groups} caption="Dot size follows …" />
```

`dots`: `MapDot[]` (`label`, `count`, `lon`, `lat`, `weight`, `title`, `href?`); `groups`:
`MapGroup[]` (`label`, `href?`, `items: { text, href? }[]`). `vendorMap()` in `src/lib/places.ts`
builds both. Coordinates come from `data/places.yaml` (GeoNames, written by `scripts/places.ts`),
keyed by the vendor's sourced headquarters value; the land outline is `src/data/land.json`
(Natural Earth, `scripts/land.ts`). Neither is edited by hand.

## Generic part pages

A part record with `generic: true` is a kind of part (IMU, depth camera, maker's SDK), not a
product. Its page (`src/pages/[parts]/[slug].astro`) is the same product template as a named
part's, with two sections between the top block and "Used in":

- **What to look for**: the record's `guide`, two to four sentences of the site's own words on
  what tells one of the kind from another. Drawn as `.k-read`. `[[Term]]` or `[[Term|words]]`
  in the text links a glossary term through `term()` in `lib/glossary`, so a missing term fails
  the build; `guidePlain()` in `lib/parts` strips the markers.
- **Named <kind>**: the record's `includes` (ids of named parts of the same kind, checked by
  `scripts/validate.ts`) as a DataTable with the part table's columns less "Named"
  (`NAMED_COLUMNS`, `namedRows()` in `lib/parts`).

A named part that some generic record includes gets one line under its summary in ProductTop
(`kinds` prop, from `kindsOf()`): "A kind of: Depth camera, Stereo camera". A generic page's
title is "<kind> in robots: what it is and what to look for", and its JSON-LD is a
`DefinedTerm` in the kind's `DefinedTermSet`, not a `Product`.

The gallery shows `photo.kind: example`, a freely licensed Commons picture of a typical one,
captioned "a typical example · <author>, <licence>". For a model or software kind it is a
freely licensed diagram where a clear one exists (reinforcement learning loop, transformer,
pub-sub). Where nothing fits (maker's own model, mobile app) the record has no `photo` and the
frame stays, lower (2:1), saying "a kind, not one thing to picture" (Gallery's `none` prop), so
every part page keeps the same layout.

## Decisions and gaps

- **Vendor map** (`Kit-Map-v2`, `PlaceMap.astro`): built. Dots are sized by actuators plus
  robots on record, not actuators alone as on the board, since most vendors make only robots. A
  dot or country filters the table by country. Only organizations are placed; a person who builds
  robots has no headquarters claim and is left off.
- **Left out on purpose** (owner's rules): `.eye` (eyebrows), `.cnt` (counts in titles), `.cl`
  and `.spec .st` (claims and disagreements).
- **KeySpecs labels** are sentence case, not the board's uppercase tracked `.tb .k`.
- **Density toggle** is on no board; it is one prop (`density`) and two words above the table.
- **Footer**: the board's "Made in Cleveland, Ohio" line is not on record anywhere in the repo,
  so it is left out; the blurb is the site's tagline from `lib/site`.
- **Width**: body stays 1240px with the old gutter (not the boards' 1120px) so the home hero
  does not move.
- `HoverCard` is on every page (Base renders it). Any link in a table to an actuator, robot, vendor or part page previews that record, from `/previews.json` (`allPreviews` in `lib/card.ts`). Chart marks without a link use `data-card="<actuator id>"`.
- **Changes** (`/changes/`, `src/lib/changes.ts`, docs/history.md): the change log on the
  table-page template (FilterBar + UrlFilters + DataTable), linked from the footer's Data column,
  not the masthead (already eight items). Robot, actuator and vendor pages end with a History
  block (`components/product/History.astro`: Section + DataTable), drawn only when the record has
  events beyond being added.
