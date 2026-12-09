# Unitree H1 bill of materials: reading notes

Research session: 2026-12-09. The graph is `data/graph/unitree/h1.yaml`. Every quote in it is
found in the raw text under `raw/` by `node research/bom/unitree-h1/scripts/check-quotes.mjs
data/graph/unitree/h1.yaml`: whitespace stripped on both sides, the quote split on ` ... `, the
pieces in order with each starting within 400 characters of the one before, in one extraction of
the source. Translations are mine.

## Why the H1 and not the Go2

- The Go2 has no robot record (`data/robots/unitree/` holds g1, g1-plus, h1, h2, h2-x, r1,
  r1-a-d), and a graph file must sit on a record.
- The H1 is named in Unitree's own filings: the second exchange reply names "G1、H1 系列" for
  bought lidars and "H1 与 G1 系列" for bought cameras (R2 p. 8-1-2-11), and the first reply
  gives the H1's sale date. Unitree's H1 developer docs name the M107 motor, the MID-360, the
  D435 and two Inspire hands.

## When the H1 went on sale

R1 p. 8-1-1-176, table of release and sale dates: "H1 ... 2023 年发布、2023 年发售" (released
2023, on sale 2023). R1 p. 8-1-1-190: "公司于 2023 年 8 月发布首款人形机器人 H1". So filing
rows for 2023 count for the H1 (they do not for the G1, on sale 2024), and rows that end in 2022
do not.

## Raw text kept (`raw/`)

| Source key | File | What | How |
|---|---|---|---|
| `sse_reply_1` | `sse-reply-1.layout.txt`, `sse-reply-1.txt` | R1, first inquiry reply (8-1-1), 283 pp. | `curl -sL` the PDF, then `pdftotext -layout` and plain `pdftotext` (poppler). The layout text keeps a table row on one line; the plain text keeps a wrapped cell (a long company name) contiguous. |
| `sse_reply_2` | `sse-reply-2.layout.txt`, `sse-reply-2.txt` | R2, second inquiry reply (8-1-2), 45 pp. | same |
| `unitree_about_h1` | `about-h1.md` | About H1 (doc-cdn 10/166), served as markdown | `curl -sL`, saved as served |
| `unitree_inspire_dfx` | `inspire-rh56dfx.md` | H1 Dexterous Hand page (doc-cdn 10/200) | same |
| `unitree_inspire_dftp` | `inspire-rh56dftp.md` | H1 RH56DFTP Inspire Hand page (doc-cdn 10/302) | same |
| `unitree_h1_page` | `h1-page.txt` | unitree.com/h1/ (EN) | `curl -sL`, scripts and styles removed, tags turned into line breaks, entities unescaped |

The PDFs are not kept (3.2 MB and 1.6 MB); their URLs are in the graph's `sources`. Page numbers
are the printed footers; in the layout text a page's footer comes after its content. R1 prints
its sourcing table twice (pp. 8-1-1-16 and 130/131); the graph cites 130/131 as the G1 file does.

The doc-cdn page ids for the hands were found by opening support.unitree.com/home/en/H1_developer
in the in-app browser (the menu is drawn by script) and reading which doc-cdn file each menu item
loads. Plain `curl` with its default user agent worked for every file.

## What carried over from the G1 file, re-read

Each quote was re-read in R1 and kept only where the text speaks for all products and the period
covers the H1.

- **Sourcing table, R1 pp. 8-1-1-130/131.** Its lead-in: "公司的四足与人形机器人按照物理结构均可
  大致分为…报告期内，公司机器人产品物理结构及对应主要部组件的研发生产与外部采购情况如下" (the
  company's quadrupeds and humanoids … for the reporting period, 2022 to September 2025). Speaks
  for every product: motor, reducer, encoder, driver, battery pack, cells, compute, storage, IMU,
  structure carry over unchanged.
- **Lidar and camera, R1 pp. 8-1-1-133/134.** "公司人形机器人所使用的激光雷达均为外购款" and the
  Yaoli camera sentence: all humanoids, the whole period. Carried. Added the matching camera line
  the G1 file does not use: "公司人形机器人所使用的光学相机均为外购款" (p. 8-1-1-134).
- **R2 p. 8-1-2-11** names the H1 for both lidar and camera; carried as model scope (see findings
  on "H1 系列").
- **Named suppliers, R1 pp. 8-1-1-157 to 160.** Yichuang, Kaidafeng (2025), Tiandiao (2024),
  Weijian (2025), Yaoli core boards (2023 and 2024). All inside the H1's time on sale. Quotes were
  re-copied from the layout text with the company's row cells, not copied from g1.yaml.
- **Ruifeng, R1 p. 8-1-1-138**: listed for 2023, 2024 and 2025. The G1 file quotes the 2025 row;
  this file quotes the 2023 row, since that is the year the H1 went on sale.
- **Hands, R1 pp. 8-1-1-133 and 163**: Yinshi, Qiangnao. "灵巧手仅限用于人形机器人" (hands are
  only for humanoids), so line scope.
- **Plant, R1 p. 8-1-1-246**: company, as in the G1 file.

## What did not carry over

- **Prospectus p. 1-1-154/155** (planetary reducer "针对腿足机器人冲击工况的齿形优化的行星减速器",
  "双路磁编码"). The table is introduced as "广泛应用在公司多款人形机器人、四足机器人产品中"
  (widely used in *several* of the company's humanoid and quadruped products), and the same row
  claims IP67 sealing. "Several" does not speak for every product, so it is not evidence about the
  H1. Left out; the prospectus is not a source of this file. (The G1 file cites it with
  `scope: company`, which overstates it; flagged in the findings, g1.yaml not edited.)
- **G1-only edges**: the G1 page rows, "The G1 joint adopts…", Dex3-1, the G1 Inspire and BrainCo
  pages. Replaced by the H1's own pages where one exists.

## New for the H1

- **Maker, About H1**: core joint motor row; "The H1 robot uses the self-developed M107 joint
  motor by Unitree"; "The M107 motor is also equipped with dual encoders"; joint output bearing
  row; battery row; "Dexterous Hand ... Optional". The MID-360, the D435 and the Intel/Orin chips
  are on the robot record, so the lidar, camera and compute components point at them with
  `parts`. The record's `sensors/dual-encoder` and `sensors/imu` are not pointed at: the figure
  draws a component's parts in the left column with the makers and suppliers, where "Dual
  encoder" and "IMU" read as companies (see findings). The encoder gets a `contains` edge instead,
  which repeats the record's quote.
- **Hand suppliers in the purchase table** (Qiangnao, Realman): the quote starts with the table's
  lead-in on p. 8-1-1-162, "2024 年和 2025 年 1-9 月的灵巧手采购情况如下", so it says the rows are
  hands. Amounts and counts are left in a note: the header prints "万元、万件" and the counts read
  as units, which is my reading.
- **Maker, product page**: "Battery capacity: 864Wh, quickly replaceable" (H1 column; the page
  covers the H1 and H1-2 side by side, so only H1-column cells were used).
- **Maker, H1 hand pages**: Inspire RH56DFX and RH56DFTP, both "can be equipped".
- **2023 suppliers** (R1 p. 8-1-1-157, mechanical parts, 2023 rows): 深圳市坪山新区裕进康五金制品厂
  "壳体、护罩等结构件" (shells, guards) and 深圳市富顿林电子有限公司 "行星架、壳体等结构件"
  (planet carriers, shells). Both too early for the G1, inside the H1's period.
- **睿尔曼智能科技（北京）有限公司**, R1 pp. 8-1-1-162/163: 2 hands in 2024 (5.66 万元). A line-scope
  hand supplier for 2024; the G1 file, also on sale in 2024, does not list it.

## Left out, and why

- **2022-only suppliers**: 东莞市聚鑫磁材有限公司 (magnets), 深圳市高科世纪电子有限公司 and
  深圳市亚星达电子有限公司 (chips, MOSFETs), 供应商 O (lithium batteries). Period ends before the
  H1 went on sale.
- **2023 electronic-component distributors** 深圳市博科供应链管理有限公司 ("模块") and
  北京品立科技有限责任公司 ("模块、开发板"): inside the period, but "modules" and "development
  boards" name no part of the robot. Fitting them to "Computers" or "Chips and circuit boards"
  would say more than the row says. Not entered; see findings.
- **2023 to 2025 outsourced processors** other than Ruifeng (供应商 U, V: redacted; 东莞市福洋电子
  "其他"; 锦绍 surface treatment, 菱兴 and 达铭 injection moulding, 创奇 cables in 2024/2025): kept
  to what the G1 file enters, so the two files can be compared. They would go under `processed_by`
  on `structure` or `electronics` if wanted.
- **Redacted suppliers** (A, B, C, D, E, I, Q …) stay unnamed. The lidar and camera brands are not
  named in any filing; the record's MID-360 and D435 are Unitree's docs, not a supplier statement.
- **H1-2** rows of the product page: a separate version, not this record.
- **FCC**: the G1 regulatory notes found no FCC grant for the H1 (research/bom/unitree-g1/regulatory.md).
