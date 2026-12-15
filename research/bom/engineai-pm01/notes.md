# EngineAI PM01 bill of materials: reading notes

Research session: 2026-12-15. The graph is `data/graph/engineai/pm01.yaml`; saved text under
`sources/` (curl, honest user agent). Maker sources only; see research/bom/engineai-t800/notes.md
for the docs site and what was not found for EngineAI as a whole.

## Notes

- Depth camera: the help page says "PM01 内置 Intel RealSense D435i 深度相机"; the sensor page says
  the education edition's head has it; the EN product page lists "Ultra-Wide Field-of-View
  Binocular Camera x2 (Head&Waist)". The component has no `parts` (the record's binocular-camera
  part is a different camera).
- IMU: Yesense is named through the protocol ("Yesense私有协议") and the YIS320 part numbers.
- Lidar: the record's Livox Mid-360 stands in its row. The navigation README says "Validated on
  PM01 + Livox Mid-360", which is the record's claim, so no edge repeats it.
- Compute: docs name "Jetson Orin NX" and a "Nezha" motion-control module without makers; the
  record's parts cover them. A chatbot knowledge file says Intel N97 + NVIDIA Jetson Orin; not
  cited.
- No plant is named for the PM01; the Honghualing base news names the T800 only.

## Read and dropped in review

- IMU: the docs give part numbers YIS320-E11/E30 and the protocol "Yesense私有协议", but no
  sentence says Yesense makes the module. Entered as a `contains` edge for the module as printed;
  a Yesense supplier edge would be inferred.
