# Apptronik Apollo (2023) bill of materials: reading notes

Research session: 2026-12-15. The graph is `data/graph/apptronik/apollo-2023.yaml`.

## Used

- "Apptronik collaborates with NVIDIA" (18 March 2024): Apollo's main computer carries NVIDIA
  Jetson AGX Orin and Jetson Orin NX modules. The robot record names no chips, so the component
  has no `parts`.

- "Apptronik Unveils Apollo" (23 August 2023): "Apollo’s strategic design was pioneered by argo
  design, who created a form ...": the exterior form, designed_by argo design (deep-sources pass).

## Left out, and why

- The same post's "hot swappable battery, each with a four-hour runtime": no maker; a bare
  `contains` adds nothing to the record.
- Jabil: see `research/bom/apptronik-apollo/notes.md`.
- TI case study on ti.com (6 January 2025): "Apptronik incorporated TI’s motor-control
  technologies. TI microcontrollers and gate drivers ..." and "Apollo uses TI technology". A
  supplier's own page, not a maker page or filing; no part number. Left out.
- DXC customer story (argodesign "a DXC Technology company since 2018") and a Pushstart Creative
  profile on Core77: the design firms' own pages; the Apptronik post is the source used.
