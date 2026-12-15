# AgiBot bill of materials: reading notes (A2 Ultra, A2 Lite, X2 Neo)

Research session: 2026-12-15. Graphs: `data/graph/agibot/_maker.yaml` (Ningbo Huaxiang's reports),
`a2-ultra.yaml`, `a2-lite.yaml`, `x2-neo.yaml`. Saved text under `research/bom/agibot/sources/`
(shared) and `research/bom/agibot-<model>/sources/`.

## Used

- Ningbo Huaxiang (宁波华翔, SZSE 002048), 2026 interim report p. 20 and 2025 annual report p. 28:
  Huaxiang is responsible for joint-module assembly and final assembly of AgiBot's full-size biped
  humanoids; the Shanghai Lingang factory shipped 1,198 in 2025 and 950 in H1 2026. Entered for the
  A2 Ultra and A2 Lite (both full-size bipeds), not the X2. The reports print 上海临港工厂 without
  saying whose it is; the facility node keeps that name. Huaxiang's contract announcement
  (2025-06-27) covers 部分 ("some") of AgiBot's full-size bipeds, so the edges' notes say not every
  A2 need be built there.
- zhiyuan-robot.com/products/A2 (legacy 远征 A2 page, 69 kg): 量产自研一体化关节. Entered for the A2
  Ultra only; the page predates the Ultra/Lite split and its mass is the Ultra's.
- agibot.com/products/A2_Ultra: High-Performance Board NVIDIA Jetson Orin 64G; the LITE column "/".
- agibot.com/products/X2: "Developed by AGIBOT, PowerFlow motors". The page covers Neo and Ultra.

## Left out, and why

- Huaxiang's SZSE 互动易 reply of 2026-11-03 ("智元的远征系列确由公司代工生产制造", the 远征 series
  is contract-made by Huaxiang): says the same as the reports; only reachable as search-API JSON.
- Huaxiang announcement 2025-06-27 (三年内生产其部分全尺寸双足机器人产品): a contract to produce,
  not production; the reports supersede it. Huaxiang's 2025-12-24 joint order: customer unnamed.
- X2 Neo: NVIDIA Jetson Orin NX is in the X2 Ultra column only; the Neo's "RK3588 ×2" has no maker
  sentence. A2 Lite: no board, no part maker named.
- AgiBot news (10,000th and 15,000th units): a 量产工厂, no city.
- Swancor (上纬新材) tender offer report: only generic in-house R&D and manufacturing.
- Laimu (徕木) 2025 annual report: products "取得智元…客户认证" (passed AgiBot's qualification), not
  a supply statement. Wolong, Fulin, Zhaowei, Yongzhen 2025/2026 reports: no 智元 supply line.
  IR replies from 永贵, 力源, 爱仕达, 格力博: no A2/X2 part.
- Not checked: Kinco reports, 鸣志, 中大力德, 双环, 汇川, 拓普, 三花, 领益, 北特 individually; older
  SSE e互动 replies.

## X2 Neo, deep-sources pass (2026-12-15)

Nothing new entered.
- SZSE 互动易 (智元, 10 pages): no X2 or 灵犀 part. Huaxiang's 远征 contract manufacturing is the A2 line.
- SSE e互动 (灵犀, 智元): nothing relevant.
- FCC 2BTPT-LX2501 "Humanoid Robot" (granted 2026-04-17, TÜV Rheinland Shenzhen): every exhibit
  page on fccid.io, gov.fccid.io and fcc.report gave 403 or a Cloudflare check; not read. Nothing
  read ties LX2501 to the X2.
- AgiBot brochures (cms-tos.agibot.com, 2026-10-29): X2 Neo column "RK3588 (Motion Control) /
  RK3588S (Interaction)", no chip maker named.
- 均普智能 688306 inquiry reply (2026-03-07): 均普 resells A2 and X2 robots (a customer, not a
  supplier); its 1,000-biped contract production names no robot. 上纬新材 (Swancor) filings: 灵犀 X2
  market only. 征和工业: 灵犀 only in a company description.
- X2 manuals: Feishu wiki behind a login. GitHub x2 URDF: link names only.
