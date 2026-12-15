# Fourier GR-3 bill of materials: reading notes

Research session: 2026-12-15. The graph is `data/graph/fourier/gr-3.yaml`; saved text under
`sources/` (curl, honest user agent). All maker sources: Fourier has no exchange filing we could
find (no HKEX application proof; the "招股文件" link on fftai.com's investor page serves this same
GR-3 brochure, so it is cited as a maker brochure, not a prospectus).

## Kept as printed, no maker joined

- "Jetson AGX Orin/Thor" (brochure, optional module) and "RK3588" (head) are named without their
  makers. They are components with a `contains` edge; no NVIDIA or Rockchip node.

## Left out, and why

- Camera (docs: "Monocular camera"; English brochure 2026-10: "Stereo Depth Camera"): the two
  revisions disagree and neither names a maker.
- IMU ("6-axis"), battery ("Lithium-ion battery"; brochure: dual hot-swap packs): no maker.
- Fourier's addresses (Shanghai, Zhuhai) are only in fftai.com's hashed JavaScript bundle and
  neither is said to be a plant; no place entered.
- Fourier GitHub repos (ch108IMU in GR-1/GR-2 tutorials; teleoperation camera options) name no
  GR-3 part.
- FCC: apps.fcc.gov answered 403; not worked around.
