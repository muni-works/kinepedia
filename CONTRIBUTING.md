# Contributing to Kinepedia

Kinepedia is a wiki kept in git. Every page is a file:

- an actuator: `data/actuators/<vendor>/<model>.yaml`
- a hand or gripper: `data/hands/<vendor>/<model>.yaml` ([schema](schema/hand.schema.json)).
  Count joints honestly: `dof` is every joint that moves, `actuated_dof` only the joints the
  source says are active or driven by a motor of their own. A bare "6 DOF" that the source ties
  to six motors or actuators is the actuated count, and the total stays empty unless the source
  prints a joint count; one it doesn't tie to motors goes under `dof`.
- a vendor: `data/vendors/<vendor>.yaml`

Edit a file, open a pull request, and CI checks it. Once merged, the site rebuilds.

## Three ways to help

1. **Edit this page.** Every page has an "Edit this page" button. It opens the record's
   file on GitHub; GitHub forks the repository and opens a pull request for you.
2. **Suggest a fix.** Hover a value and choose "suggest a fix", or use "report a problem" at
   the foot of the page. It opens a short form: what's wrong, what it should be, and where
   that's published.
3. **Suggest an actuator.** Open a [New actuator](https://github.com/muni-works/kinepedia/issues/new?template=new-actuator.yml) issue with its product page.

## The one rule: every value has a source

A value is a **claim**. Each claim says what the number is, where it came from, and quotes
the source:

```yaml
specs:
  peak_torque_nm:
    - value: 60
      kind: claimed            # claimed (vendor/reseller), measured (independent test), derived
      source: robstride_com    # a key in this record's `sources`
      vendor_term: Peak Torque # the label the source uses
      stated_unit: N.m         # the unit the source uses, before conversion
      quote: Peak Torque 60N.m # text copied from the source
      conditions:              # what the value holds for, when the source says
        voltage_v: 48
sources:
  robstride_com:
    url: https://www.robstride.com/products/robStride03
    type: vendor               # vendor, reseller or independent
    retrieved: 2026-11-29
```

- **Quote the source exactly.** CI fetches the page and checks the quote is there.
- **Never fill a value from memory** or from an estimate. If it isn't published, leave it out.
- **Keep disagreements.** If two sources disagree, record both claims. Don't average or pick.
- **Convert units to the field's unit** (the field name says it: `_nm`, `_g`, `_rpm`) and
  keep the source's unit in `stated_unit`.
- **One record per SKU.** A different gear ratio, winding or hardware revision is a new file.
- **Read from an image?** Mark the source `extraction: image`. The quote is then your
  transcription, and a reviewer checks it by eye.

What each field means: [docs/fields.md](docs/fields.md). The schema:
[schema/actuator.schema.json](schema/actuator.schema.json).

## What CI checks on a pull request

- Every record matches its schema and every `source` key exists (`npm run validate`).
- The site builds (`npm run build`), and the change log in `data/history/` is in order: run
  `npm run history` after your data change and commit what it writes ([docs/history.md](docs/history.md)).
- Every claim you added or changed has its quote on the page it cites
  (`node scripts/check-claims.mjs`): specs, prices, availability, parts lists and every other
  quoted field ([docs/fields.md](docs/fields.md#checked-quotes)). Pages that block scripts or are images produce a
  warning for a reviewer instead of a failure.

Run them locally before you push:

```bash
npm ci
```

```bash
npm run build
```

```bash
node scripts/check-claims.mjs --base origin/main
```

## Importers

Bulk research (prices, robots, CAD) is gathered into `research/*.json`, checked against
the live pages (`research/prices.mjs`, `research/used-in.mjs`), then merged into the records
with `node research/apply.mjs`. The importers own only the `prices`, `used_in` and `cad`
sections; hand edits to specs, attributes and notes are never overwritten.

`research/convert.mjs` was the one-off seed import and refuses to run over existing records.

## Licence

Data in `data/`, `schema/` and `research/` is CC BY-SA 4.0
([data/LICENSE.md](data/LICENSE.md)); code is MIT ([LICENSE](LICENSE)). By contributing,
you agree your contribution is released under those licences. 3D models in
`public/models/` are the vendors' work and aren't edited through the wiki.
