# Galbot G1 bill of materials: reading notes

Research session: 2026-12-15. The graph is `data/graph/galbot/g1.yaml`.

## Used

- galbot.com/g1 规格参数 table: 算力平台 (computing platform) NVIDIA AGX Orin 64GB, 275 TOPS.

- developer.galbot.com (linked from galbot.com/g1), G1 quick-start manual v2.2.4, warranty notice:
  生产者地址 (producer address) in Bao'an, Shenzhen: made_at, line scope (the notice covers all
  Galbot robots and does not call it a plant).
- G1 SDK 1.10.0 set_config reference: the arm cameras 既可能…单目…也可能是 RealSense 深度相机 (may be
  monocular or RealSense depth cameras): supplied_by RealSense, on some units. Tying it to the spec
  table's wrist depth cameras is our reading, noted on the edge.

## Left out, and why

- galbot.com/about: no factory, no other part maker. The sensors in the spec table carry no maker.
- SDK DexHandType enum (Inspire, BrainCo, Sharpa, Linker): supported types, none said to be fitted.
- A "D405" camera_type in a tutorial fallback dict: a part number with no maker sentence.
- 奋达科技 2026 H1 report: co-built Galbot S1, not the G1. 百达精工 JV, 天奇 JV, 中塑, 君逸: no G1 part.
- SZSE 互动易 / SSE e互动 (银河通用): see the Walker S2 notes for the API limits; nothing usable.
