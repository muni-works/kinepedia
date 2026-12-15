# Field definitions (schema v0)

The schema is `schema/actuator.schema.json`. This file says what the fields mean and how to map a vendor's wording onto them.

## Record

| Field | Meaning |
|---|---|
| `id` | `<vendor-slug>/<model-slug>`. Must equal the file path under `data/actuators/`. |
| `vendor`, `model` | Names as the vendor writes them. |
| `variant` | Version, winding or revision that separates this record from its siblings, e.g. `V3.0 KV80`. |
| `class` | `integrated_rotary` (motor, gearbox, driver and encoder in one unit) or `smart_servo` (hobby-format bus servo). |
| `transmission.type` | `planetary`, `harmonic`, `cycloidal`, `spur`, `direct`, `other`, or `unknown` when the vendor does not say. |
| `driver` | The motor driver a source names for this actuator: `integrated` (`true` when it sits inside the actuator), `id` of a driver record under `data/drivers/` when the source names one, and `source`, `quote`, `note`. `integrated: false` needs an `id`: a separate drive the maker names. Left out when no source says. Set by `research/actuator-drivers.mjs`. |
| `interfaces` | Control buses the vendor lists. |
| `sources` | Pages the values were read from, keyed by a short local name. |
| `specs` | Numeric claims, keyed by spec name. |
| `attributes` | Text claims: `ip_rating`, `encoder`, `motor_type`, `gear_material`, `connector`. |
| `prices` | Listed prices with currency and source. Not converted between currencies. |
| `notes` | Caveats that apply to the whole record. |

## Source

| Field | Meaning |
|---|---|
| `url` | The page that was read. |
| `type` | `vendor`, `reseller` or `independent`. |
| `retrieved` | Date the page was read. |
| `extraction` | `image` when the values sit in an image on the page, so quotes are transcriptions and not copied text. Absent or `text` otherwise. |

## Claim

| Field | Meaning |
|---|---|
| `value` | The number, in the unit named by the spec key. |
| `kind` | `claimed`: stated by a vendor or reseller. `measured`: from an independent test. `derived`: computed from other values. Converting units does not make a claim `derived`. |
| `source` | Key into `sources`. |
| `vendor_term` | The label the source uses, verbatim. |
| `stated_unit` | The unit the source uses. Keep it even when it matches, because it can carry meaning the canonical unit drops (`Apk` vs `Arms`). |
| `quote` | Text from the source containing the number. Required for `claimed`. |
| `tolerance` | Tolerance as stated, e.g. `± 10%`. |
| `conditions` | What the value holds for: `voltage_v`, `current_a`, `speed_rpm`, `duration_s`, `temperature_c`, `side` (`output` or `motor`). |
| `note` | Anything else: how the value was stated, or why it is doubtful. |

## Specs

All torques and speeds are at the output shaft unless `conditions.side` says `motor`.

| Key | Definition | Mapping notes |
|---|---|---|
| `rated_torque_nm` | Torque the vendor calls rated, nominal or continuous. | Vendors rarely give the thermal condition. ROBOTIS publishes an estimate at 20% of stall; it is stored here with a note. |
| `peak_torque_nm` | Torque the vendor calls peak or maximum. | Add `duration_s` when it is given. Most vendors give none. |
| `stall_torque_nm` | Torque at zero speed. | One claim per voltage or per stall-time point. Can exceed the vendor's own "peak torque". |
| `backdrive_torque_nm` | Torque needed to turn the unpowered output. | |
| `no_load_speed_rpm`, `rated_speed_rpm` | Output speed at no load, and at the rated point. | One claim per voltage. |
| `nominal_voltage_v` | Voltage the vendor calls rated, nominal or recommended. | Several claims when the vendor rates the unit at two voltages. |
| `voltage_min_v`, `voltage_max_v` | Operating range. | |
| `rated_current_a`, `peak_current_a`, `stall_current_a`, `no_load_current_a`, `standby_current_a` | Currents at those points. | Phase and supply current, and peak and rms amplitude, all land here. `stated_unit` and `vendor_term` say which. Do not compare across vendors without reading them. |
| `rated_power_w` | Rated output power as stated. | |
| `torque_constant_nm_per_a` | Torque per amp. | Vendors seldom say motor side or output side, or peak or rms amps. |
| `kv_rpm_per_v` | Motor velocity constant. | |
| `back_emf_v_per_krpm` | Back-EMF constant. | `stated_unit` distinguishes `Vrms` from `Vdc`. |
| `resistance_ohm`, `inductance_mh` | Winding resistance and inductance. | Line-to-line or per phase as stated in `vendor_term`. |
| `poles`, `pole_pairs` | Whichever the vendor states. | |
| `gear_ratio` | Reduction ratio as N in N:1. | |
| `backlash_arcmin` | Output backlash. | Converted from degrees or arcsec when needed. |
| `inertia_kg_m2` | Inertia as stated. | Usually rotor inertia, but vendors seldom say. Set `conditions.side` only when they do. |
| `mass_g` | Mass of the unit. | |
| `outer_diameter_mm`, `length_mm` | For round units: body diameter and axial length. | |
| `width_mm`, `height_mm`, `length_mm` | For units given as three dimensions, in the order stated. | |
| `through_hole_mm` | Hollow-shaft bore diameter. | |
| `encoder_counts_per_rev` | Encoder resolution in counts per revolution. | Bits are converted as 2^n. One claim per encoder when there are two. |
| `max_radial_load_n`, `max_axial_load_n` | Permitted load on the output. | Bearing dynamic and static load ratings are not stored in v0. |
| `operating_temp_min_c`, `operating_temp_max_c` | Ambient operating range. | |

## Used in

An actuator's `used_in` lists the robots a source ties it to: the robot, the page, and the quote
that names the actuator. `where` is the joints, as the source puts it.

A robot record's own `actuators` list takes the same `count`, under the same rule.

`count` is how many the whole robot uses, and it is the source's number, not ours: the quote has
to print it (the validator checks). Leave it out when the source counts per leg or per arm, counts
a different variant than this record, or you would have to add lines up yourself. A robot page
published as open source lists these actuators with their counts and lowest listed prices, and
sums only the lines that have both.

## Hands

A hand or gripper lives at `data/hands/<vendor>/<model>.yaml` (schema `schema/hand.schema.json`).
It takes the robot's `prices`, `actuators`, `sensors` and `documents` shapes, plus `kind`
(`dexterous_hand`, `parallel_gripper`, `adaptive_gripper`, `suction`, `tool_changer`), a quoted
`drive`, and bare `interfaces`.

Joints are counted twice. `dof` is every joint that moves, coupled ones included; `actuated_dof`
only the joints the source calls active or driven, or ties one motor or actuator to each. A bare
"6 DOF" the source ties to six motors is `actuated_dof`, and `dof` stays empty unless the source
counts every joint. Fingertip force and grip force are different quantities and are never mixed:
the site divides each by mass in its own column, and divides `actuated_dof` by the lowest USD price.

A robot's optional `hands` list says which hands it ships with or offers: `hand` (the hand id, when
there is a record), `label`, `fit` (`standard` or `option`), the page and quote, and an optional
`price` whose `basis` is `robot_with_hand` (the whole configuration) or `add_on` (the hand alone).

## Motor drivers

A standalone motor driver (servo drive, BLDC/FOC controller board, stepper or brushed DC driver)
lives at `data/drivers/<vendor>/<model>.yaml` (schema `schema/driver.schema.json`, importer
`research/drivers.mjs`). A driver built into an actuator is the actuator's, not a record here. It
takes the hand's `prices` and `documents` shapes, plus `kind` (`servo_drive`, `bldc_controller`,
`stepper_driver`, `dc_driver`) and four quoted lists, each `{ list, source, quote }`: `interfaces`
(buses), `control` (FOC, torque, velocity, position …), `feedback` (Hall, encoders, resolver …) and
`motors` (BLDC, stepper …). Every item in a list must be named in its quote.

Currents are per axis, and always carry `stated_unit` as the source writes it (`A rms`, `A peak`,
`A`): the importer refuses a current without one, and the pages show it on hover, because one maker's
A rms and another's A peak are not the same number. `hardware_license` and `firmware_license` are
attributes; either one makes the driver open source in the table.

`drives` lists the actuators, robots and hands a source documents running on the driver:
`actuator` (an id), `robot` (a page slug) or `hand` (an id) when there is a record, `label`, and the
quote, which must name the driver and the product together.

## Headline values

Tables and plots need one number per spec, but a record holds a list of claims. The site picks one with a fixed rule, implemented once in `src/lib/headline.ts`:

1. Vendor claims beat reseller claims. A reseller figure is used only when no vendor claim exists, and is marked.
2. Among claims tied to a voltage, use the ones at the nominal voltage (the highest voltage the vendor calls nominal). If none sits at that voltage, use the highest voltage listed.
3. Take the first remaining claim in file order. If the remaining claims do not all agree, the value is marked as disputed with the number of claims on record.

Nominal voltage is the exception: a unit rated at two voltages lists both, and neither is treated as a dispute.

"Top torque" is peak torque, or stall torque where no peak figure is published; it is labelled as stall when so. Torque density is top torque divided by mass, computed at build time and labelled as derived.

## Checked quotes

`scripts/check-claims.mjs` holds every quote below to the page it cites, with the same matching
(normalised text, pieces of 6+ characters, a PDF's `-layout` reading for table rows,
`research/rendered-checks.json` for pages built with JavaScript, image sources left to a
reviewer): changed ones on a pull request, all of them in the
weekly drift job. Add a new quoted field to `claimsOf` there, or it is never re-read.

| Record | Quoted fields |
|---|---|
| actuator | `specs.*`, `attributes.*`, `prices`, `transmission`, `driver`, `used_in` |
| robot | `specs.*`, `prices`, `availability`, `actuators`, `chips`, `sensors`, `models`, `software`, `hands` |
| hand | `specs.*`, `attributes.*`, `prices`, `availability`, `drive`, `actuators`, `sensors` |
| driver | `specs.*`, `attributes.*`, `prices`, `availability`, `interfaces`, `control`, `feedback`, `motors`, `drives` |
| teleop | `specs.*`, `prices`, `availability`, `open_source`, `tracking`, `haptics`, `sensors`, `software`, `connectivity`, `drives` |
| vendor | `facts.*` |
| graph | `edges` (and their `more`), `nodes[].place_source` |

A price's `availability` (e.g. `in_stock`) is a label, not a quote, and is not checked.

## Known gaps in v0

- **Current basis.** Phase vs supply and peak vs rms are free text, not fields.
- **Interfaces.** A plain list with no source or conflict slot. It cannot say that a bus is for tuning only, or that two sources disagree.
- **Transmission type.** Has a source only where the vendor states the type in text. Otherwise it is `unknown`, or (MyActuator) taken from the product naming without a quote.
- **Extraction is per source.** A page with both text and a spec image is marked `image` as a whole.
- **Record notes.** The `notes` fields in the seed are research working notes and need an edit.
- **Curves.** Torque-speed and overload-time curves are not modelled; most vendors publish them only as images.
- **Brake and no-brake variants.** Stored in one record when the vendor uses one datasheet for both; the claim notes say which is which.
- **Not stored yet.** Efficiency, time constants, bearing load ratings, positioning accuracy, protection settings, baud rates, control modes.
- **Prices.** A price is one listing on one day. There is no history.
