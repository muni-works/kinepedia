# Dobot Atom-W bill of materials: reading notes

Research session: 2026-12-15. The graph is `data/graph/dobot/atom-w.yaml`. Source: Dobot's ChiNext
prospectus (上会稿, 2026-07-15).

## Used

- p. 1-1-69: the Rizhao subsidiary's role, 协作机器人核心零部件及其整机产品的生产，具身智能机器人的生产
  (cobot parts and robots; embodied robots). Line scope: the Atom-W is not named there.

- Atom-W User Guide V1.0 (2026-08-07), © Shenzhen Dobot, hosted on RBTX's Storyblok (the same
  file the robot record cites; dobot-robots.com has no Atom-W page to link it). p. 21: the 6-DoF hand
  is an option fitted before shipment (contains). p. 14, 2.5 Hand accessories: "compatible with the
  OYMotion dexterous hand, the Linker dexterous hand, or the DH gripper"; Appendix C names them
  OYMotion (ROH-A001), LinkerBot (Linker Hand O6), DH-Robotics (AG-160-95): supplied_by, options.
  The guide says "compatible", the weakest wording entered, and `says` keeps that word.

## Left out, and why

- p. 1-1-190, 轮式人形机器人项目 (wheeled humanoid project): reuses the Atom upper body, chassis
  bought in (底盘采用外购定制方案). The project is not named Atom-W; matching them would be inferred.
- p. 1-1-158: the Atom's upper limbs reuse Dobot's arm technology; Atom, not Atom-W.
- 2025 top suppliers (Leaderdrive harmonic reducers, Changzhou Baolong motors): company-wide, mostly
  the cobot business, no humanoid part named.
- Atom-W brochure (Dobot-made, hosted by a distributor): the Intel i9 is an off-board module.
- dobot.cn Atom page (RealSense D455): names Atom Max, Trainer and D, not Atom-W. HKEX annual and
  interim reports: nothing on Atom-W parts.
- ChiNext inquiry replies (2026-06-22, 2026-07-08): Atom W only in product lists; p. 1-52's
  harmonic drives "在轮式人形机器人中" are generic, no org.
- ATOM SDK guide v2.1: RealSense D455FC/D435CB/D405 and RoboSense Airy are said of ATOM, and the
  camera and LiDAR layout differs from the Atom-W's. Not entered.
- SZSE 互动易 (越疆): 信维通信 "战略合作意向" (cooperation intent, not supply); 力源信息 lists 越疆
  among customers with no part. SSE e互动: nothing.
- GitHub dobot_atom_urdf models a dh_robotics_ag95 gripper: a code identifier, not a sentence.
- User guide p. 6 and 4.5.2: "the manufacturer's chassis user manual" / "Chassis Mapping Guide".
  Suggests an outside chassis maker but never says bought (no 外购 / "purchased"): not entered as
  bought_in. Not joined to the prospectus's 底盘采用外购定制方案 either (not named Atom-W).
