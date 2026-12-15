# Change history

Every sourced value in the records is logged with the day it changed and what it was before.
The log is committed files, not git history: the repo's history may be rewritten, and CI clones
shallow, so nothing is read from git when the site builds.

## Files

```
data/history/<year>.jsonl   the log: one event per line, oldest first, append-only
data/history/snapshot.json  the facts as last logged (value and source url per field)
schema/history-event.schema.json
scripts/history.ts          writes both; scripts/history-core.ts decides what a fact is
```

An event:

```json
{"date":"2026-12-07","kind":"actuator","id":"hebi/t5-4","type":"changed","path":"specs.voltage_max_v","old":[48,-48],"new":[48,48],"old_url":[…],"new_url":[…]}
```

`type` is `added`, `changed` or `removed` (one fact), or `record-added` / `record-removed` (a
whole record; its facts go into the snapshot without an event each). `date` is the UTC day.

## What counts

Only sourced facts: specs and attributes, drive type, prices and stock (per source page),
robot availability, a robot's actuators and on-board entries (chips, sensors, models,
software), an actuator's used-in list, a teleop rig's availability, open-source claim, tracking, haptics,
sensors, software, connectivity and the hands and robots it drives, and vendor facts (legal name, parent, headquarters,
founded, product lines). Photos, links, aliases, notes, `about` text, quote wording and
`retrieved` dates are not facts, so editing them logs nothing. A spec with several claims is
one field whose value and url are lists in file order. List entries are keyed by what they
are (part or actuator id, else the label), never by position, so reordering logs nothing; an
entry that only moves key (an on-board entry linked to a part record) logs nothing, or one
`changed` when its source page moved. Prices and stock are keyed by their listing's page, ignoring a `?country=` pin, so
pinning a link to one store market logs a price change, not a removed and an added listing.

## When to run it

After any change under `data/robots`, `data/actuators` or `data/vendors`, before you commit:

```bash
npm run history
```

It compares the records to the snapshot, appends one event per difference, rewrites the
snapshot, and is idempotent: a second run appends nothing. `npm run validate` (and so the
build) checks the log: every line matches the schema, dates never go backwards, and every id
is a record on file unless the log also removes it. A record deleted without a run fails that
check until you run it.

A record taken out for scope (a person's own project, a one-off) should leave no trace: run
`npm run history -- --forget <id>` in place of the plain run. It drops that id's events and
leaves no `record-removed`; it is the one exception to append-only.

The log was backfilled once from the git history of `data/` (first parent, oldest first,
dated by commit) with `--backfill`. Events for records no longer on record were left out, and
so were list entries that went with them, so no removed project's maker or people are named.

## On the site

`/changes/` (the newest 500, filterable by kind, change and field, in the address like the
other tables), the Atom feed `/changes.xml` (newest 50), and a History block on robot,
actuator and vendor pages, shown once a record has more than its `record-added` event. All
three read the log through `src/lib/changes.ts`.

## Drift

`.github/workflows/drift.yml` runs `node scripts/check-claims.mjs --all` every Monday and on
demand: every quote against the page it cites, a robot's `availability` quote included (a maker
that stops selling or shuts down shows up as a failed availability quote). The report is uploaded as the `claims-report`
artifact; the workflow commits nothing, opens no issue and sends nothing. Locally, pages come
from `cad-src/.page-cache`, so clear it to see today's pages.
