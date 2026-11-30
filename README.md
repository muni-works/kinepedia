# actuator.wiki

An open database of robotic actuators. Every value says where it came from.

Status: schema v0 and a seed of 22 records from 5 vendors. The schema will change.

## Layout

```
data/actuators/<vendor>/<model>.yaml   one file per actuator SKU
schema/actuator.schema.json            JSON Schema for a record
scripts/validate.ts                    schema + reference checks
docs/fields.md                         what each field means
src/                                   the site (Astro, static)
research/raw/*.json                    facts as collected, before mapping to the schema
research/convert.mjs                   maps research/raw onto the schema and rewrites data/
```

## Rules

1. **One record per SKU.** A different gear ratio, winding or hardware revision is a different record.
2. **Every value is a claim with a source.** A claim has a value, a `kind` (`claimed`, `measured` or `derived`), the source page, and a quote: copied text, or a transcription when the source is an image (the source is then marked `extraction: image`).
3. **Specs hold a list of claims.** One per voltage, per source, or per test. Conflicting numbers are all kept; nothing is averaged or picked.
4. **Canonical units are in the field name.** The unit the source used is kept in `stated_unit`.
5. **Unknown stays absent.** Never fill a field from memory or by estimate.
6. **Derived metrics are not stored.** Torque density, price per N.m and the like are computed when the site is built.

## Validate

```bash
npm install
```

```bash
npm run validate
```

## Site

```bash
npm run dev
```

```bash
npm run build
```

`build` runs the validator first, then writes the static site to `dist/`.

## Contributing a record

Copy an existing file, change the values, and make sure every claim points at a page you actually read. CI runs the validator on every pull request.
