# Papers

`/papers/` lists arXiv papers that name the hardware on the site: robots, hands, actuators,
drivers, teleop rigs and named parts (chips, sensors, models). Each record page has an "In
research" section with its newest papers. Papers do two jobs: they're context on a record ("161
papers ran the Unitree G1 on hardware since September"), and they turn up hardware the site
doesn't have yet (Fourier's GR-2 turned up in a paper).

`npm run papers` reads new papers and writes `data/papers/`. It never creates or edits a record.

## What's on file

```
data/papers/2026-12.yaml   one file per month, newest first; a paper is filed by its v1 date
data/papers/leads.yaml     hardware papers name that has no record, for a person to look at
scripts/papers.ts          harvest, match, grade, write
scripts/paper-pages.mjs    page 1 of each paper as a small picture: public/images/papers/<id>.webp
scripts/papers/config.yaml paper-side aliases, bare-name rules, exclusions, makers for leads
src/lib/papers.ts          loads the files; names, trending, title cleanup
src/pages/papers/          the index (?hw=<record key> filters to one record) and a page per paper
src/components/product/Papers.astro   the section on robot, actuator, hand, driver, teleop, part pages
```

A paper keeps its arXiv id, v1 date, title, every author, categories,
DOI and journal ref when arXiv has them, and per record it names: the record key, a grade, and the
one abstract sentence that names it, verbatim. Abstracts stay on arXiv; the page links out.

```yaml
- id: "2612.22832"
  date: 2026-12-14
  title: "Playing to Their Strengths: ..."
  authors: [Xialin He, Runpei Dong, Wentao Ni, ...]
  categories: [cs.RO]
  matches:
    - record: robot:unitree/g1
      grade: hardware
      quote: On tabletop hand motion in simulation and on a real Unitree G1, the weights steer ...
```

`npm run validate` checks each paper: a new-style arXiv id, filed in its month, listed once, and
every match a record on file with a grade and a quote. A removed record fails validation until
its matches go.

## Sources

Compared 2026-12-15. Every term below was read on the source's own page.

| | coverage of robotics | limits | terms | full text | id |
|---|---|---|---|---|---|
| **arXiv OAI-PMH** (`oaipmh.arxiv.org`, format `arXivRaw`, set `cs:cs:RO`) | every cs.RO paper and cross-list, same day | arXiv asks one request per 3 s, one connection | metadata, abstracts included, is CC0 | no (PDF and HTML links) | arXiv id |
| arXiv search API (`export.arxiv.org/api`) | same, plus search | same | same | no | arXiv id |
| arXiv RSS (`rss.arxiv.org`) | today's new listings only | same | same | no | arXiv id |
| Semantic Scholar | broad, conferences and journals too | 1 rps with a key; a shared pool without | API licence restricts use; attribution to "Semantic Scholar" required; data under CC BY-NC / ODC-BY | no | S2 id, DOI, arXiv id |
| OpenAlex | broad, has full-text search | keyless: about $0.10 of queries a day per network (about 100 searches); a free key needs an email | CC0 | n-gram full-text search, no text | OpenAlex W-id, DOI |
| Papers with Code | — | — | shut down; paperswithcode.com redirects to Hugging Face's trending papers | — | — |
| Hugging Face daily papers (`/api/daily_papers`) | a curated few a day, mostly ML | HF rate limits | no terms on the endpoint | no | arXiv id |
| CoRL (PMLR) | CoRL only, once a year | — | authors keep copyright, no licence stated | PDFs | PMLR volume/paper |
| RSS (roboticsproceedings.org) | RSS only, once a year | — | no licence stated | PDFs | per-year pages |
| ICRA, Humanoids (IEEE Xplore API) | ICRA, IROS, Humanoids | key after review, IEEE customers only | can't store content, no bulk display, non-commercial | paid | DOI |

**arXiv OAI-PMH is the one source.** Nearly every robotics paper is on arXiv first (CoRL, RSS
and most ICRA/Humanoids papers too), the metadata is CC0, and the arXiv id is stable. OAI-PMH is
arXiv's channel for harvesting metadata, and its host has no robots.txt rule against it.
`export.arxiv.org`, which serves the search API, has `Disallow: /` in its robots.txt, so the
shared fetcher (`scripts/fetch/fetcher.mjs`) refuses it; OAI-PMH goes through the fetcher like
every other read (its user agent, robots.txt, pacing), plus a 3 s gap between pages.

Semantic Scholar and OpenAlex would add conference versions and citation counts, but S2's licence
and attribution terms and OpenAlex's keyless budget make them a poor fit for a daily job; the
IEEE API's terms rule it out. A later step could add OpenAlex for a "published at ICRA 2026" venue
line, one request per paper, after the arXiv match.

**Volume.** 90 days of cs.RO (2026-09-16 to 2026-12-15) is 9,447 OAI records: every paper whose
metadata changed, revisions of old papers included. 7,130 were first posted in the window, about
80 new papers a day. A day is one or two pages; the 90-day backfill was 8 pages of about 4 MB, a
few minutes.

**Dates.** A paper is dated by its v1, from the `arXivRaw` format's version list. The plain
`arXiv` format's `<created>` can be a later version's date (a 2011 paper came through as
2026-12-10), which first let about 100 revised older papers in as new.

## Matching

The script builds its names from the records, groups records that differ only by variant into a
family (Go2 Air and Go2 Pro, Allegro Hand V4/V5 Plus/V6 F, Revo 2 Basic/Touch), and reads each
paper's title and abstract:

1. **Maker and model**, any case: "Unitree G1", "Boston Dynamics Spot", "NVIDIA Jetson Orin NX".
   Maker names come from the record's vendor (the full name, the site's short name, and the name
   without "Robotics", "Technology", "Dynamics" ...).
2. **Aliases**: the record's own `aliases`, plus paper spellings in `scripts/papers/config.yaml`
   ("Unitree G1 EDU", "Franka FR3", "SO101", "Jetson Orin AGX"). Paper spellings stay out of the
   records, so a paper's wording never becomes a record's alias.
3. **The bare model**, as the record writes it, only when no other family shares it and it is
   four characters or more. A model that is its own brand ("Jetson AGX Orin", "Dex3-1") matches
   alone; any other ("ANYmal", "Spot") needs its maker somewhere in the same abstract. Short
   models never match bare: "G1" is Unitree's and Galbot's, "R1" is Unitree's and also Boston
   Dynamics' Atlas R1, "T1", "K1", "A2", "S1" are several makers'.

Then:

- **A name ends where a word ends, not before a variant**: "H1-2" isn't the H1, "ANYmal C" isn't
  the ANYmal D, "Gemini 2.5" isn't Orbbec's Gemini 2 camera, "Go2-W" isn't the Go2. A DoF suffix
  is fine ("G1-29DoF").
- **The name that runs furthest wins** where two overlap: "Jetson Orin NX" is the NX, not also
  the plain Jetson Orin; "NVIDIA Jetson Orin AGX" is the AGX.
- **Exclusions** in config: "AgileX ALOHA", "Mobile ALOHA", "ALOHA-style" aren't Stanford's ALOHA.
- **A family the text doesn't narrow** goes to every record in it, marked
  `variant_stated: false` ("a Unitree Go2" is on both Go2 records).

Software parts (ROS 2, MuJoCo, Isaac Lab) and generic parts are left out: they are in every
paper and say nothing about hardware.

## Grading: used, simulated, or named

The site separates what a maker states from what a filing documents. A paper's equivalent is what
its abstract says the authors did with the hardware, graded from the **one sentence that names
it**, which is printed beside it, so the grade never rests on anything the reader can't see:

| grade | the sentence says | examples |
|---|---|---|
| `hardware` | they ran it: real-world experiments, deployed on it, trials, the platform they built on, a number measured on a computer | "On a physical Unitree G1, all 45 zero-shot trials ... succeed." · "16 Hz on an NVIDIA Jetson Orin" |
| `simulation` | the record is simulated: "a simulated Unitree G1", "in MuJoCo", a simulated benchmark (LIBERO, RoboTwin, SimplerEnv ...) | "We compare 12 strategies for a simulated Unitree G1 ..." |
| `mention` | it's named, nothing more | "The Universal Manipulation Interface (UMI) provides a scalable data collection paradigm ..." |

"Papers using X" counts only `hardware`. Every grade is machine-read and says so on the page
("read by a script and not yet checked by a person"). A person can fix a grade by editing the
month file; the script keeps the papers it doesn't re-read, and re-reading a paper overwrites it,
so a hand-checked flag (`checked: true`, skipped on re-read) is the next step if grades get edited.

The abstract-only read is deliberate: it's what arXiv licenses (CC0) and it's what the quote can
show. Reading full text (arXiv HTML) would catch the papers that name hardware only in the
experiments section, at about 100 page reads a day; worth a trial once the abstract pass is
trusted.

## Precision on the sample

Backfill: 90 days of cs.RO, **7,130 new papers, 554 name a record (7.8%), 662 matches** to 58
records; 395 papers ran at least one on hardware. Grades: 467 hardware, 80 simulation, 115
mention. The Unitree G1 alone is in 229 (161 on hardware), a third of all papers that match.

Graded by hand (labelled sheets in the side-session notes folder, `papers-grading-sample*.tsv`).
The samples were drawn before the v1-date fix, so they include some revised older papers; that
changes which papers are in, not how a sentence is matched or graded:

| sample | n | right record | `hardware` grade right |
|---|---|---|---|
| random, while tuning (seed 2026) | 150 | 144 (96%) | 95 of 101 (94%) |
| random, held out after the fixes (seed 99) | 80 | 80 (100%) | 57 of 63 (90%) |

The six wrong records in the first sample were Orbbec's Gemini 2 matching "Gemini 2.5 Flash"
(twice), "Atlas R1" matching Unitree's R1, "Jetson Orin AGX" going to the plain Orin, a Go2-W
going to the Go2, and a bare "ANYmal" going to the ANYmal D. Each has a rule now (above).
Wrong `hardware` grades are mostly models (GR00T) named next to a real-robot result that was
someone else's, and "imagined rollouts".

`mention` is conservative: in the first sample about 16 of 38 mentions were real uses the
sentence didn't spell out ("The reported perception latency is 25 ms on a Jetson Orin NX"). Rules
added since catch several; the rest stay `mention`, which under-counts rather than over-claims.

**Misses.** Of the 8,288 papers with no match in the first harvest, 626 name a maker or model
word on the site. Most
are hardware without a record (Franka Panda, Unitree Go1, "inspired"), which is right. Real misses
seen: "a dual 6-DoF Piper platform" (no maker), "real-world ALOHA tasks" (ALOHA isn't matched
bare), "Unitree G1 and H1" (bare "H1" is too short to match).

## Discovery: leads, never records

Two patterns find hardware with no record: a known maker (from the records, plus a list in
config: Fourier, Universal Robots, KUKA, Kinova, Galaxea, Realman, JAKA ...) followed by a
model-like name ("Fourier GR-2", "Galaxea R1 Pro"), and a model-number name before a hardware noun
("the GR-2 humanoid", "a UR5e arm"). Names a record already has bare ("G1") aren't leads.

They go to `data/papers/leads.yaml` with every paper that names them and a quote, `status: new`.
A person reads the paper, and either adds a record (status `added`) or sets `ignore`; a run never
changes a status. The page doesn't show leads.

From the backfill, 76 leads; the strongest:

| lead | papers | |
|---|---|---|
| Unitree Go1 | 16, and 5 as bare "Go1" | the Go2's predecessor, the most-named robot without a record |
| Unitree H1-2 | 5, and 2 as bare "H1-2" | the H1's revision |
| UR5e, UR5 | 5 and 2 | Universal Robots |
| AGIBOT A3, A3 Ultra | 3 (and 3 as bare "A3") | |
| Galaxea R1 Pro | 3 | |
| KUKA LBR iiwa | 2 | |
| Unitree A2-W, B2-W, B1 | 4 | wheeled and older Unitree quadrupeds |
| AgileX LIMO, AgileX NERO | 3 | |
| DOBOT CR3, JAKA Mini2, ABB IRB120, FANUC CRX-25iA | 1 each | |
| Kinova Jaco2, Kinova Gen2 | 2 | |
| BrainCo Revo3, NICO | 1 each | |

Franka Emika Panda (the FR3's predecessor) is in many papers but isn't a lead: "Panda" has
no digit, so neither pattern catches it. Worth a config line once someone decides it belongs.
Fourier GR-2 isn't in these 90 days. Leads are noisy (Apple M4, Xiaomi-Robotics-0, a VLA model):
it's a list to read, not a queue to act on.

## Daily update

| | how | review | runner | verdict |
|---|---|---|---|---|
| **forgejo workflow → data PR** | `.github/workflows/papers.yml`: run the script, validate, AGit push to `refs/for/main` (as `prices.yml`) | a person merges; the PR body has the report and leads | forgejo's, unreliable now | **recommended** |
| Worker cron + D1 | the alerts Worker's 14:00 cron fetches arXiv and writes D1 | none | Cloudflare | no: the pages are static, so D1 rows show nowhere until a build, and nothing gets reviewed |
| local run | `npm run papers`, commit, merge | the person running it | cam's machine | the fallback while the runner is down |

Static data in git, like every other record: the pages build from it, `validate` checks it, the
history is git's, and a bad match is a diff to revert. A month is about 100 KB of YAML.

The script reads from two days before the newest paper on file, so a missed day (or week) heals
itself on the next run, and re-reading a paper replaces it. A run that finds nothing new changes
nothing and opens no PR.

`papers.yml` is in the repo and **off**: it runs only by hand (Actions → papers → Run). To switch
it on, uncomment the `schedule:` (07:23 UTC daily). It needs `DATA_PR_TOKEN`, as `prices.yml`
does. Once the grades have earned trust, the PR could be auto-merged; it touches only
`data/papers/`.

## Alerts: design, not built

Papers are **not** in the change log or `/alerts/feed.json`. The alerts are live: a backfill
landing as events would mail every broad watcher hundreds of "changes".

The tie-in, when wanted:

1. `src/pages/alerts/feed.json.ts` adds paper events from `lib/papers`: one per (paper, record)
   with grade `hardware`, posted after a seed date (as `TELEOP_SEEDED` keeps the teleop seed out),
   kind and row from the record, `type: "paper"`, text "A new paper ran it on hardware: <title>",
   source the arXiv link.
2. `worker/core.ts` adds a `research` category ("New papers") to `CATEGORIES`, and `catOf` sends
   `type === "paper"` there. A watch on a robot gets that robot's papers; a broad watch gets them
   only if it picked "New papers", so nobody who watches "all" today starts getting papers unasked.
3. The digest groups papers under their record like other events. A popular record (G1: about 70
   papers a month) needs a cap per digest: "and 14 more papers →" to `/papers/?hw=...`.

## Pages

- `/papers/`: totals, "Most used lately" (records by papers on hardware in the last 30 days to
  the newest paper, with the 30 days before for comparison; records the papers can't tell apart
  share a row), then every paper, newest first, with filters for hardware, kind and grade (50 at a
  time). Hovering a title shows the authors and each quote; hovering a name shows its quote.
  `?hw=robot:unitree/g1&grade=hardware` links straight to a filter. In the footer under Data, and
  in the sitemap.
- Record pages: "In research", after "Nearest in price" and before "Learn more", on robot,
  actuator, hand, driver, teleop and part pages: the six newest papers, "N of M on hardware", and
  a link to the filtered index. Nothing shows when no paper names the record.
- `/papers/<arxiv id>/`: one page per paper (554), for search. Title, every author, arXiv and
  PDF links, the hardware it names with each grade and quote and a link to that record's other
  papers, and up to 8 related papers (most shared records first). `ScholarlyArticle` JSON-LD
  with `about` pointing at the records, an OG card per paper, and in the sitemap. Every title on
  the index and record pages links here. The abstract is not reprinted, only the one quoted
  sentence per record, so the page adds what arXiv doesn't (which hardware, and how it's used)
  instead of copying it. A sentence that names several records is quoted once, on one row, with
  the records beside it.

### First pages

`npm run paper-pages` makes a picture of page 1 of every paper on file that hasn't one:
`public/images/papers/<id>.webp`, 320 px wide (shown at 160), WebP at quality 60, about 21 KB, so
about 12 MB for the 554 and about 4 MB a month at today's rate. They're committed, like the other
pictures, since the deploy builds from git; `scripts/thumbs.mjs` makes the table-row copies. The
detail page shows it beside the key specs, linked to the PDF, and gives it as the JSON-LD `image`;
the index, the record sections and the related table show the row thumbnail. A paper without one
gets the empty frame, and the build doesn't need them.

- One PDF from `arxiv.org/pdf/<id>` every 15 s, the crawl delay arxiv.org's robots.txt asks for
  (export.arxiv.org disallows everything), through the shared fetcher. The PDF isn't kept: it's
  rendered with poppler's `pdftoppm` and thrown away. The backfill took about 2.3 hours; a day's
  papers take a minute or two. The workflow installs poppler and makes at most 80 a run.
- Rights: most arXiv papers are under arXiv's own non-exclusive licence, not CC, so the picture is
  a reproduction of the authors' page. It's kept small (the body text isn't comfortably readable
  at 320 px) and links to arXiv, as Semantic Scholar's and Hugging Face's paper thumbnails do. If
  that's not enough, arXivRaw gives each paper's `<license>`: store it and keep pictures to CC
  papers.

The grade filter on the index is per paper (any of its matches); a record's own count is on its
page.

## Running it

```bash
npm run papers                                   # since the newest paper on file
npm run papers -- --days 90                      # a backfill
npm run papers -- --from 2026-09-16 --until 2026-12-15 --cached --dry --report r.md --sample s.tsv
```

`--cached` reuses harvested pages (under `cad-src/.page-cache/raw`, git-ignored) while tuning the
matcher; `--sample` writes every match, and every unmatched paper's abstract, as TSV for grading.

## Open

- A `checked: true` flag for grades a person confirmed, kept across re-reads.
- Full-text reading (arXiv HTML) for recall, on trial.
- Venue lines (ICRA, CoRL) from OpenAlex, one request per matched paper.
- Franka Emika Panda and Unitree Go1 as records: the two most-named robots without one.
- Store each paper's licence (it's in the arXivRaw record already harvested).
- Page weight: `/papers/` is about 0.8 MB of HTML for 554 papers (every row is in the page, 50
  shown at a time). Past a few thousand papers, split it by year or month and keep the index to
  the last 90 days.
