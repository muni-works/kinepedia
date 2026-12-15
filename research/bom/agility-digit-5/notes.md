# Agility Digit 5 bill of materials: reading notes

Research session: 2026-12-15. The graph is `data/graph/agility/digit-5.yaml`; saved text under
`sources/` (all fetched with curl, honest user agent; HTML stripped by `scripts/graph-text.ts`).

## Sources

- `agility_s1a`: Agility Robotics, Inc. S-1/A (SEC, filed 2026-11-16, CIK 2074973). A filing, so
  its edges grade as documented. It speaks of "Digit" or of the company, never of Digit 5 by
  part, so its edges are scoped `line` or `company`.
- Three Agility newsroom releases (maker): the Digit 5 unveil (2026-09-15), the Nyobolt battery
  release (2026-10-15) and the NVIDIA IGX Thor release (2026-10-22).

## Left out, and why

- S-1/A p. 67: "approximately 66% of Digit’s components were sourced from suppliers in the United
  States". True of the robot but names no part or supplier; the schema has no edge for it.
- S-1/A: Schaeffler as "customer, vendor, and investor" (Other Related Party Arrangements). The
  purchases are not said to be parts of Digit, and a `supplies` edge needs a maker's shared file
  and a named product. Left out.
- S-1/A: exclusive rights to licensed technologies "including its fast-charge battery system".
  Consistent with the Nyobolt release but names no licensor; not joined to Nyobolt.
- S-1/A risk factor: actuators, battery cells, sensors, vision systems and computing hardware "may
  have to be purchased from a single or limited number of sources". No supplier named.
- NVIDIA "Jetson Thor" release (older) and the S-1's "pairing Agility’s systems with NVIDIA IGX
  Thor": the IGX Thor release says the same of Digit 5 more plainly, so only it is cited.
- FCC: apps.fcc.gov answered 403 to the probe; not worked around. A third-party mirror lists
  grantee 2BKMI with one ID, 2BKMIDIGITV4, a Doodle Labs radio module (Digit v4, not Digit 5).
  Not used.
- Press (The Robot Report etc.) not used as a source.

## Read and dropped in review

- Actuators: the S-1/A calls Digit's cycloidal actuators "proprietary" and Agility may license
  them; the unveil says "proprietary cycloidal actuator technology". Neither says Agility designed
  them (the S-1/A's lead-in is "developed, or secured exclusive rights … to"), so no `designed_by`.
  The record's actuator row stands alone.
- Nyobolt: the release body says Nyobolt "is the technology provider to Agility"; that is entered
  as `designed_by` for the battery. Its forward-looking boilerplate ("the risk that Nyobolt may be
  unable to supply battery systems") is not quoted.
