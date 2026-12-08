# Kinepedia

An open database of robot parts and the robots built from them, run by Municipal Robotics.
Every value says where it came from. Actuators are the first section; the site was
actuator.wiki before it grew.

It's a wiki kept in git: every page is a YAML file, every page has an "Edit this page"
button, and every pull request is checked. See [CONTRIBUTING.md](CONTRIBUTING.md).

Status: schema v0, 67 actuators and 91 robots. The schema will change.

## Layout

```
data/actuators/<vendor>/<model>.yaml   one file per actuator SKU (the source of truth)
data/vendors/<vendor>.yaml             one file per vendor
schema/                                JSON Schemas for both
docs/fields.md                         what each field means
scripts/validate.ts                    schema and reference checks
scripts/check-claims.mjs               checks new or changed quotes against their pages (--all: every quote)
scripts/history.ts                     the change log, data/history/ (docs/history.md)
src/                                   the site (Astro, static)
public/models/<vendor>/<model>.glb     hosted 3D models (meshopt-compressed)

research/raw/*.json                    facts as collected for the seed
research/convert.mjs                   the one-off seed import (refuses to run over existing records)
research/apply.mjs                     merges importer output into the records in place
research/verify.mjs                    shared page-fetch and quote matching
research/prices.mjs                    checks retailer prices against product pages → research/prices.json
research/used-in.mjs                   checks "used in" quotes → research/used-in.json
research/vendors.mjs                   checks vendor facts → fills gaps in data/vendors/
research/cad.json                      the vendor 3D model behind each record
research/models.mjs                    converts vendor STEP with vcad into public/models/
research/rendered-checks.json          quotes confirmed in a browser for sites built with JavaScript
```

## Rules

1. **One record per SKU.** A different gear ratio, winding or hardware revision is a different record.
2. **Every value is a claim with a source.** A claim has a value, a `kind` (`claimed`, `measured` or `derived`), the source page, and a quote: copied text, or a transcription when the source is an image (the source is then marked `extraction: image`).
3. **Specs hold a list of claims.** One per voltage, per source, or per test. Conflicting numbers are all kept; nothing is averaged or picked.
4. **Canonical units are in the field name.** The unit the source used is kept in `stated_unit`.
5. **Unknown stays absent.** Never fill a field from memory or by estimate.
6. **Derived metrics are not stored.** Torque density, price per N·m and the like are computed when the site is built.

## Run it

```bash
npm ci
```

```bash
npm run dev
```

```bash
npm run build
```

`build` runs the validator first, then writes the static site to `dist/`.

After any data change, before you commit, log what changed (see [docs/history.md](docs/history.md)):

```bash
npm run history
```

## 3D models

Detail pages show the vendor's own 3D model. `research/cad.json` names each source file. To rebuild the hosted copies, put the vendor STEP files in `cad-src/step/` as `<vendor>__<model>.step` (that folder is git-ignored), then run:

```bash
VCAD=/path/to/vcad node research/models.mjs
```

It imports each STEP into a `.vcad` document with the [vcad](https://github.com/muni-works/vcad) CLI, exports a GLB, compresses it with meshopt, and writes `src/data/models.json`. The models remain the vendors' work; each page links the original.

## Licence

Data (`data/`, `schema/`, `research/`): CC BY-SA 4.0, see [data/LICENSE.md](data/LICENSE.md). Code: MIT, see [LICENSE](LICENSE).
