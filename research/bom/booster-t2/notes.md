# Booster T2 bill of materials: reading notes

Research session: 2026-12-15. The graph is `data/graph/booster/t2.yaml`; saved text under
`sources/` (curl, honest user agent; HTML stripped by `scripts/graph-text.ts`). All maker sources:
Booster is private and files nothing public that we found.

## Why the T2 and not the T1 or K1

The T1 and K1 spec pages name compute products by edition ("Jetson AGX Orin 32GB",
"Jetson Orin NX 8GB", "Express-i7") but no company; NVIDIA appears only in an SDK comment
("Face tracking requires an NVIDIA perception board", booster_robotics_sdk client.hpp), which
is a feature note, not a statement of what is installed. The T2's pages name NVIDIA, Hesai and
three hand makers.

## Places

- Inspire and BrainCo carry the places entered for the G1 graph, from the sites Booster's
  end-effector page links (inspire-robots.com, brainco-hz.com). "Inspire Robots" is the name
  Booster prints; the G1 graph's node is "Inspire Robotics", as Unitree prints it. Kept apart.
- Booster's own address (privacy policy: "Beijing Booster Robotics Technology Co., Ltd. ...
  Haidian District, Beijing") is not on the graph: no edge reaches a Booster node, since Booster
  names no part as its own design.
- No plant: "factory-tested at the factory" names none.

## Left out, and why

- Wrist cameras: "the OAK-1-W, an RGB camera from the DepthAI series". The maker is named only
  as link text ("Luxonis OAK-1 W specifications") on a developer page, and the product link goes
  to oakchina.cn. No supplier edge; the record's part stands in the camera row.
- Sharpa Wave W01 hand: the page names the product, not a company. Not entered.
- Head and waist RGB-D cameras, motors ("High-speed inner-rotor PMSM"), bearings
  ("Industrial-grade cross-roller bearing"), battery (48 V, 10 Ah): no maker named.
- FCC: apps.fcc.gov answered 403; not worked around. A mirror lists grantee 2BVIP with one ID, a
  remote control (2BVIP-BRRC1DMBK), no robot. Not used.
- Booster's news articles are on mp.weixin.qq.com, which served a verification page; not read.
- robocup_demo camera config ("# d-robotics", alternatives orbbec, realsense, zed) names no robot.
- Hesai JT128 lidar: the spec page's sentence is the record's own quote for the part; the figure
  draws the part with its maker already, so no `supplied_by` edge repeats it.
