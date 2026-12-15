# EngineAI T800 bill of materials: reading notes

Research session: 2026-12-15. The graph is `data/graph/engineai/t800.yaml`; saved text under
`sources/` (curl, honest user agent). The docs pages at engineai.com.cn/open/docs are server-rendered
with the page's JSON payload inline; `graph-text.ts --html` keeps both, and every quote is in the
plain text. Maker sources only: EngineAI has no exchange filing we found (an HK IPO is only
reported as planned), and apps.fcc.gov answered 403 to the probe.

## Conflicts between EngineAI's own pages (left to the record, not settled here)

- Base compute: docs "NEZHA" (with "NeZha N97" in the interface table); CN product page
  "RK3588S"; EN product page "8 CORE High-performance CPU". Only the high-compute module, named
  "NVIDIA Jetson AGX Orin 64GB" in the docs, gets a supplier edge.
- Head sensor: docs "Odin2相机" / "Odin2 激光雷达相机"; docs p. 2 "自研双目+激光雷达"; EN product
  page "Intel Wide Field-of-view Binocular Camera" (Basic edition). The Odin2 is entered with no
  maker (Manifold Tech is a guess from topic names, not a source).
- Battery: docs "三元锂电池（1.22KWh）"; EN product page "modular solid-state lithium battery". No
  cell maker named, so no battery component.

## Left out, and why

- Dexterous hand (PRO only): specs but no maker; "全栈自研" is only in a chatbot knowledge file.
- Zhengzhou base: the same news item calls it planned; press on a July 2026 line-off not used.
- Company names: 深圳众擎机器人科技股份有限公司 (privacy page) vs 深圳市众擎…; the node keeps
  "EngineAI", the name its vendor record uses.

## Read and dropped in review

- IMU: the docs give part numbers YIS320-E11/E30 and the protocol "Yesense私有协议", but no
  sentence says Yesense makes the module. Entered as a `contains` edge for the module as printed;
  a Yesense supplier edge would be inferred.
