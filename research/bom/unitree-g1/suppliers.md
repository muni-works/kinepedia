# Unitree G1 supply chain: corporate disclosures and suppliers' own statements

Research session: 2026-12-08. Everything below was read this session. Translations are mine.
Scope tags: **[G1]** names the G1; **[humanoid]** all Unitree humanoids (G1 was the main seller but the figure is not G1-only); **[Unitree]** company-wide.

## 0. Source documents

| ID | Document | Date | URL | Read? |
|---|---|---|---|---|
| P | 宇树科技首次公开发行股票并在科创板上市招股说明书 (final prospectus, 688836) | signed 2026-08-14 | http://static.cninfo.com.cn/finalpage/2026-08-14/1225472621.PDF | Yes, text-extracted and searched; key sections read |
| P-上会稿 | 招股说明书（上会稿） | 2026-05-25 (SSE listing date) | https://dataclouds.cninfo.com.cn/sjother2/documents/2026/2026-05-25/3d7fc0538abe281340a95c9c77a90525.pdf (same document on SSE: https://static.sse.com.cn/stock/disclosure/announcement/c/202605/002178_20260525_7RVL.pdf) | Yes; first read here, then every P quote below was located in the final P text (script check of whitespace-stripped quotes; a few quotes span a page break or table cell and are joined) |
| R1 | 预先审阅 8-1-1 发行人及中介机构关于首轮预先审阅问询函的回复 (first-round inquiry reply, 283 pp.) | published by SSE 2026-03-20; data to 2025-09-30 | https://static.sse.com.cn/stock/disclosure/announcement/c/202603/002178_20260320_OE27.pdf | Yes, sections on sourcing/outsourcing/suppliers/sites |
| R2 | 预先审阅 8-1-2 关于第二轮预先审阅问询函的回复 (45 pp.) | published by SSE 2026-03-20 | https://static.sse.com.cn/stock/disclosure/announcement/c/202603/002178_20260320_BLK4.pdf | Yes, section on bought-in lidar/camera/hands |
| R3 | 8-1 关于审核中心意见落实函的回复 (14 pp.) | 2026-05-25 | https://static.sse.com.cn/stock/disclosure/announcement/c/202605/002178_20260525_V4H0.pdf | Keyword-searched only: no sourcing content |
| SSE | SSE project page listing all of the above (status 注册生效) | n/a | https://www.sse.com.cn/listing/renewal/ipo/index_listing_detail.shtml?auditId=2178 | Yes (opened in a browser; the list is loaded by script) |

Other SSE documents not read: 申报稿 (https://static.sse.com.cn/stock/disclosure/announcement/c/202603/002178_20260320_QY8F.pdf), 注册稿 (…/202606/002178_20260602_SU4G.pdf), audit reports, legal opinions, 保荐书.

Redaction note: Unitree anonymises many suppliers (供应商 A, B, C, D, E, I, Q, U, V, Z, AB, AC …). Their identities are not disclosed anywhere I read. Do not map them to real companies from press reports.

---

## 1. In-house vs bought-in (Unitree's own filings)

### 1.1 Component-by-component table **[Unitree; applies to quadrupeds and humanoids, G1 is the humanoid example diagram]**
Source: R1 p. 8-1-1-130/131 (same table at p. 8-1-1-16). 2026-03-20.

Verbatim rows (物理结构 / 主要部组件 / 研发生产及采购模式):
- 本体结构 · 机械结构: "自主设计研发，零部件定制采购，自主装配"
- 关节模组 · 减速器: "自主设计研发，零部件定制采购，自主装配"
- 关节模组 · 电机: "自主设计研发，零部件定制采购，自主装配"
- 关节模组 · 编码器: "自主设计研发，采购元器件、外协贴片组装，自主开发设计功能软件"
- 关节模组 · 驱动器: "自主设计研发，采购元器件、外协贴片组装，自主开发设计驱动软件"
- 能源系统 · 电池组件: "自主设计研发，采购结构件，自主装配，自主开发设计电池管理系统（BMS）"
- 能源系统 · 电池电芯: "外购电芯"
- 能源系统 · 电源管理模组: "自主设计研发，采购元器件、外协贴片组装，自主开发设计功能软件"
- 计算平台 · 计算模组: "外购核心板，集成自主开发的系统"
- 计算平台 · 存储模块: "外购存储模组"
- 运动控制系统 · 计算模组: "外购核心板，集成自主开发的运动控制系统"
- 运动控制系统 · 惯性测量单元: "自主设计研发，采购元器件、外协贴片组装"
- 感知系统 · 自研款激光雷达: "自主设计研发，零部件定制采购，自主装配"; 外购款激光雷达: "外购成品"
- 感知系统 · 自研款相机: "自主设计研发，零部件定制采购，自主装配"; 外购款相机: "外购成品"
- 灵巧手 · 自研款: "自主设计研发，定制采购零件和部分部件（如电机、直线传动套件、传感器等），自主装配"; 外采款: "外购成品"

Translation: reducers, motors and structure are "designed in-house, parts custom-purchased, assembled in-house"; encoders, drivers, power management and IMU are "designed in-house, components purchased, SMT outsourced, own software"; battery pack designed and assembled in-house with own BMS but **cells are bought**; compute is a **bought core board** with Unitree's system; storage modules bought; bought-in lidar, cameras and third-party hands are bought as finished goods.

Summary sentence (R1 p. 8-1-1-17): "外购部组件为电池电芯、计算模组、存储模块、灵巧手、激光雷达、相机等标准化产品，部分具有选配属性，不属于机器人的专用核心部组件。" (Bought-in assemblies are battery cells, compute modules, storage modules, dexterous hands, lidar and cameras: standardised products, some optional, not robot-specific core parts.)

Cost share (R1 p. 8-1-1-17): "除选装较高规格外购激光雷达或灵巧手外，外购部件采购成本占总成本的比例约为 14%-18%" (apart from higher-spec optional lidar or hands, bought-in parts are about 14%-18% of total cost). Also: "某型号的灵巧手采购价为 1.60 万元、某型号的激光雷达采购价为 1.15 万元".

### 1.2 Which raw materials go into which part **[Unitree]**
Source: R1 p. 8-1-1-154. Verbatim rows (机械零部件 / 电子元器件 / 电气类材料):
- 减速器: "轴承、铁芯、磁钢" / - / - (as printed; the row lists bearings, cores, magnet steel under the reducer)
- 电机: "壳体、五金件、轴承、铁芯、磁钢、紧固件" / - / -
- 编码器: "轴承、铁芯、磁钢" / "芯片、模块" / -
- 驱动器: "五金件、紧固件" / "芯片、MOS 管、PCBA" / -
- 电池组件: "壳体、五金件" / - / "电池电芯"
- 计算模组: "五金件、紧固件" / "芯片、模块、PCBA" / -
So bearings, laminations (铁芯) and magnets (磁钢) are bought as parts; no supplier of bearings is named anywhere in P, R1, R2.

### 1.3 Lidar on humanoids is 100% bought-in **[humanoid, includes G1]**
Source: R1 p. 8-1-1-133/134. "公司人形机器人所使用的激光雷达均为外购款；四足机器人中，Go2 型消费级产品全部配置自研款激光雷达" (all lidars used on the company's humanoids are bought-in models; Go2 consumer quadrupeds all carry the in-house lidar). Table: humanoids sold 2025 Jan-Sep 3,551, "含外购激光雷达 3,551 100%"; 2024 410 / 100%; 2023 5 / 100%.
Suppliers: "公司外购激光雷达主要供应商为供应商 D、供应商 C、供应商 E" — names redacted. Purchases 2025 Jan-Sep (万元): 供应商 D 1,983.74 (66.59%), 供应商 C 458.76, 供应商 E 535.78, 供应商 X 0.98; total 2,979.26. 供应商 D is a 代理商 (agent/distributor); C and E are 直接供应商 (R1 p. 8-1-1-158/159).
R2 p. 8-1-2-11 explains why, naming G1: "对于 B1 与 B2 系列行业级四足机器人及 G1、H1 系列人形机器人等产品，由于部分客户会在防水、耐高温、大范围探测等方面存在差异化需求…采取了外购不同型号激光雷达的方案。" **[G1]**
Not disclosed in the filings: the lidar brand. Unitree's developer docs name LIVOX-MID360 for G1 (5.1b); whether Livox corresponds to 供应商 D/C/E is not stated anywhere.

### 1.4 Cameras on humanoids are 100% bought-in; distributor named **[humanoid, includes G1]**
Source: R1 p. 8-1-1-134. "公司人形机器人所使用的光学相机均为外购款" (all optical cameras on the company's humanoids are bought-in). "报告期内，公司外购光学相机主要供应商为上海曜励电子科技有限公司，其主要代理某国际专业品牌深度相机" (main supplier of bought-in cameras is Shanghai Yaoli Electronic Technology Co., Ltd., which mainly distributes a certain international professional brand of depth camera). Purchases from 上海曜励: 2025 Jan-Sep 1,526.19 万元 (96.16% of bought-in cameras); 2024 591.34; 2023 160.29; 2022 61.59. Second supplier: 思翼科技（深圳）有限公司 58.85 (2025 Jan-Sep), 48.65 (2024).
R2 p. 8-1-2-11 **[G1]**: "公司外购相机以某国际知名品牌的专业 3D 深度感知相机为主…对于具有开发需求的产品如 B 系列四足机器人、H1 与 G1 系列人形机器人，公司主要采用外购相机的方案。"
Not disclosed in the filings: the camera brand ("某国际专业品牌"). Unitree's developer docs name the D435i for G1 (5.1b).
Figure mismatch to flag: 上海曜励 2022 is 61.59 万元 in the camera table (p. 8-1-1-134) but 110.48 万元 in the electrical-materials table (p. 8-1-1-159); the latter may include other items.

### 1.5 Third-party dexterous hands **[humanoid]**
Source: R1 p. 8-1-1-133 and 8-1-1-162/163. "公司外购灵巧手的主要供应商为北京因时机器人科技有限公司". Purchases: 因时机器人 1,720.00 万元 / 1,210 units (2025 Jan-Sep), 297.70 万元 / 197 units (2024); 浙江强脑科技有限公司 68.19 万元 / 94 units (2025 Jan-Sep); 睿尔曼智能科技（北京）有限公司 5.66 万元 / 2 units (2024). (The table header prints "万元、万件"; quantities read as units.) Of 3,551 humanoids sold 2025 Jan-Sep: 445 with bought-in hands, 521 with in-house hands, 2,585 without hands.

### 1.6 Production model and outsourcing **[Unitree]**
- P p. 1-1-107: "公司采取整机与核心部组件自主装配、零部件及部分工序外采加工相结合的生产组织模式…公司对大部分机械零部件采取定制化采购模式…公司对于大部分 PCBA 贴片、注塑及部分机加工等工序采取外协加工模式，由外协厂商根据公司提供的原材料及相关技术要求进行外协加工。" (Whole machines and core assemblies assembled in-house; most mechanical parts custom-purchased; most PCBA SMT, injection moulding and some machining outsourced on Unitree-supplied material.)
- P p. 1-1-144: "公司主要生产环节包括电机、减速器及关节模组、电池模块、电路模块、结构部件等各部组件与整机产品的生产、装配及测试，属于柔性生产模式…不存在相对确定的设计产能。" (No fixed design capacity.)
- P p. 1-1-150, outsourced processes table: 贴片, 注塑, 表面处理, 线材定制, "绕线 | 将导线缠绕于电机转子上" (winding: winding wire onto the motor rotor [sic]), 机加工, 其他. Outsourcing spend 238.81 / 701.18 / 2,354.67 万元 in 2023/2024/2025 (2.72% / 4.17% / 3.50% of cost of sales).
- P p. 1-1-44 (risk factor): "公司在聚焦全栈自研的基础上，对产品及部组件的装配环节主要采取了劳务外包的生产加工方式…2023 年至 2025 年劳务外包费用分别为 1,161.69 万元、1,922.26 万元、6,802.65 万元。" (Assembly is mainly done by outsourced labour.) Labour contractors are redacted (供应商 J, N, M; R1 p. 8-1-1-142).
- P p. 1-1-155/156 (core technology table; cells re-joined across the table layout): joint is “电机‑减速器‑驱动‑传感‑散热‑结构”全栈自主研发; "公司自研高功率密度永磁同步电机以及针对腿足机器人冲击工况的齿形优化的行星减速器"; "全内走线+双路磁编码、IP67 等级的密封"; "公司实现机器人核心零部件关节模组的自研自产…降低了对外部供应链的依赖". (In-house PMSM and planetary reducer; dual magnetic encoders.) "自研机器人电源管理模块和核心算力组件". **Not in the graph:** the table is introduced as “广泛应用在公司多款人形机器人、四足机器人产品中” (used in several of the company's humanoid and quadruped products), which names no robot, so its two edges (planetary reducer, dual magnetic encoding) were taken out of `g1.yaml` on 2026-12-09 and the prospectus is no longer a source of the graph.
- Tension to keep visible, not resolve: Unitree says motors/reducers/encoders are "自研自产", while the same filings show parts are custom-purchased, rotor [sic] winding and SMT are outsourced, and assembly labour is outsourced. The exchange's question in R1 (p. 8-1-1-3) quotes the application as saying "公司对电机、减速器、编码器等机器人核心零部件均实现了自产自研".

### 1.7 Things the filings do not name
Searched P (full text) and R1/R2 (full-text keyword scan; hits, if any, were in market/competitor discussion, not sourcing) for: Jetson, Orin, NVIDIA/英伟达 (as supplier), RealSense, Intel/英特尔, Livox/览沃, 禾赛, 速腾, 瑞芯微, RK35, 电芯 supplier, 磁钢, 钕铁硼, MCU, 谐波, 中大力德, 绿的, 卧龙, 长盈, 宁德, 亿纬, 比亚迪: zero hits as suppliers. No bearing, encoder-IC, MCU/driver-chip or battery-cell maker is named in P, R1 or R2. Magnets: one named supplier, 2022 only (section 2).

---

## 2. Named suppliers in Unitree's own filings (strongest tier)

All **[Unitree]** (not split by product). "Category" is Unitree's purchase category; do not read it as a specific component unless the 采购内容 column says so.

### 2.1 Top-five raw-material suppliers (P p. 1-1-149; 2026-08-14)
| Year | Supplier | Amount (万元) | Content | Share |
|---|---|---|---|---|
| 2025 | 供应商 AB | 4,320.34 | 机械零部件、辅材 | 5.44% |
| 2025 | 供应商 I | 3,789.07 | 机械零部件 | 4.77% |
| 2025 | 上海曜励电子科技有限公司 | 3,725.74 | 电子元器件、电气类材料 | 4.69% |
| 2025 | 供应商 AC | 3,052.16 | 机械零部件、辅材 | 3.85% |
| 2025 | 供应商 D | 3,003.53 | 电气类材料 | 3.78% |
| 2024 | 供应商 B | 1,259.21 | 电子元器件 | 6.50% |
| 2024 | 上海曜励电子科技有限公司 | 1,170.05 | 电气类材料、电子元器件 | 6.04% |
| 2024 | 供应商 I | 1,042.43 | 机械零部件 | 5.38% |
| 2024 | 宁波一创金属科技有限公司 | 828.48 | 机械零部件、基础材料 | 4.28% |
| 2024 | 浙江天雕精密制造有限公司 | 821.12 | 机械零部件 | 4.24% |
| 2023 | 深圳市坪山新区裕进康五金制品厂 | 459.09 | 机械零部件 | 6.51% |
| 2023 | 上海曜励电子科技有限公司 | 427.41 | 电气类材料、电子元器件 | 6.06% |
| 2023 | 深圳市博科供应链管理有限公司 | 258.66 | 电子元器件 | 3.67% |
| 2023 | 深圳市富顿林电子有限公司 | 212.80 | 机械零部件 | 3.02% |
| 2023 | 宁波一创金属科技有限公司 | 199.45 | 机械零部件、基础材料 | 2.83% |

Verbatim: "报告期内，公司向前五大供应商采购额占当期原材料总采购额的比例分别为 22.07%、26.44%及 22.54%，集中度较低…公司与报告期内主要供应商不存在关联关系。" Total raw-material purchases 2025: 79,378.00 万元 (机械零部件 50.71%, 电子元器件 22.40%, 电气类材料 22.23%) (P p. 1-1-148).

### 2.2 Main suppliers by material, with what they supply (R1 pp. 8-1-1-157 to 161; 2026-03-20; "2025" = Jan-Sep)
Structural / mechanical (all 直接供应商; R1: "该等供应商多为长三角或珠三角加工厂商"):
- 宁波一创金属科技有限公司 — "主要业务：金属产品的锻造及加工"; supplies "转轴、连杆、行星架等结构件" (shafts, links, planet carriers); 2,044.22 (2025 Jan-Sep), 767.11 (2024), 189.29 (2023), 226.59 (2022) 万元. (My inference, not the filing's: 行星架 are planet carriers, i.e. planetary-reducer parts.)
- 深圳市凯达丰精密五金制品有限公司 — "支架、轴承端力臂等结构件"; 1,803.03 (2025 Jan-Sep).
- 浙江天雕精密制造有限公司 — "外壳、行星架等结构件" (housings, planet carriers); 819.95 (2024).
- 深圳市坪山新区裕进康五金制品厂 — "壳体、护罩等结构件"; 458.50 (2023), 347.37 (2022).
- 深圳市富顿林电子有限公司 — "行星架、壳体等结构件"; 212.80 (2023).
- 供应商 I (redacted) — "外壳、行星架等结构件"; 2,372.54 (2025 Jan-Sep), 1,042.43 (2024).
- **Magnets**: 东莞市聚鑫磁材有限公司 — "主要业务：磁性材料的生产销售"; supplies "磁钢、磁环等五金件" (magnet steel, magnet rings); 241.84 万元, 8.03% of mechanical parts, **2022 only** (R1 p. 8-1-1-158). Not in the top three for later years.

Electrical materials:
- 供应商 D (redacted, 代理商) — 激光雷达; 1,983.74 (2025 Jan-Sep), 411.83 (2024).
- 北京因时机器人科技有限公司 — 灵巧手; 1,720.00 (2025 Jan-Sep).
- 上海曜励电子科技有限公司 — 相机, "作为某国际品牌的代理商进行合作"; 1,526.19 (2025 Jan-Sep), 591.34 (2024), 160.29 (2023), 110.48 (2022).
- 供应商 C, 供应商 E (redacted, 直接供应商) — 激光雷达.
- **Battery cells**: 供应商 Q (redacted) — "主要业务：代理销售电池产品…作为某国际品牌代理商进行合作"; "锂电池、电芯"; 197.21 万元 (2023). 供应商 O (redacted, 直接供应商) — 锂电池; 127.13 (2022). Cell maker not named.

Electronic components:
- 供应商 B (redacted, 代理商) — "模块"; 2,212.43 (2025 Jan-Sep), 1,259.21 (2024), 314.60 (2022).
- 供应商 A (redacted, 直接供应商) — "核心板、语音芯片" (core boards, voice chips); 2,013.61 (2025 Jan-Sep), 503.03 (2024).
- 上海曜励电子科技有限公司 — "核心板" (core boards), "作为某国际品牌进行合作"; 578.39 (2024), 267.12 (2023). So the same distributor supplies both the international-brand depth cameras and core boards.
- 威健国际贸易（上海）有限公司 — "主要业务：芯片等电子元器件贸易"; "芯片、MOS 管等"; 1,098.50 (2025 Jan-Sep).
- 深圳市博科供应链管理有限公司 — "模块", "某国际品牌产品代理商"; 258.66 (2023).
- 北京品立科技有限责任公司 — "模块、开发板", "某国际品牌产品代理商"; 187.38 (2023).
- 深圳市高科世纪电子有限公司, 深圳市亚星达电子有限公司 — "芯片、MOS 管等" (2022).
R1 p. 8-1-1-161: "电子元器件的主要供应商包括供应商 A，以及海外半导体等电子元器件厂商的国内代理商等" (…and domestic distributors of overseas semiconductor makers). Chip brands not named.

### 2.3 Outsourced-process vendors (R1 pp. 8-1-1-138/139)
- 杭州锐锋电子科技有限公司 — 贴片、线材定制 (SMT, cable assemblies); 351.47 万元 (2025 Jan-Sep), the largest every year.
- 杭州亿生德科技有限公司 — 贴片; 83.82 (2025 Jan-Sep). 供应商 U, V, W (redacted) — 贴片.
- 嘉善县陶庄镇菱兴塑料五金厂 — 注塑; 161.48. 余姚市达铭精密模具科技有限公司 — 注塑、机加工; 146.74. 杭州创奇电子有限公司 — 线材定制; 141.87. 杭州锦绍机械科技有限公司 — 表面处理; 49.42 (2024).
- **Motor winding**: 广东宇川智能科技有限公司 — "绕线"; 14.18 万元 (2023), 2.67 (2022).

### 2.4 Large purchase contracts (P p. 1-1-278)
苏州同灿精密科技有限公司 — 机械零部件类, 529.70 万元 (2025-02); 深圳市金胜电子科技有限公司 — 电气类材料, 742.50 万元 (2025-11) (category only; the item is not stated); 北京金山云网络技术有限公司 — cloud/compute rental; 朴赛计算机（上海）有限公司 — servers ("某国际品牌服务器", R1 p. 8-1-1-155; training servers, not on-robot compute); redacted 供应商 A1, B, D, Z, AA.

---

## 2.5 Where Unitree does the work itself (R1 pp. 8-1-1-135/136) **[Unitree]**
"在生产方面，公司采取整机与核心部组件自主装配、零部件及部分工序外采加工相结合的生产模式". Production-assembly row: "外包：外包人员主要参与生产装配环节中部分重复性较高、技术要求相对简单的组装、测试等生产辅助工作；外协：公司对于大部分 PCBA 贴片、注塑及部分机加工等工序采取外协加工模式。" On outsourced machining: "外协加工的图纸内仅包括材料、尺寸等信息，外协厂商按图加工即可，无法了解相关核心零部件的整体核心参数" (outside shops get drawings with material and dimensions only). Labour outsourcing is done on Unitree's premises ("在公司经营场所完成"); 外协 at the vendor's premises.

## 2.6 G1 cost structure and margins **[G1]** (R1 pp. 8-1-1-179, 8-1-1-194/195)
- G1 cost mix: 直接材料 83.02% / 直接人工 6.79% / 制造费用 10.19% (2025 Jan-Sep); 79.83% / 9.62% / 10.54% (2024). "G1 销售成本占人形机器人总成本的比例从 2024 年的 53.00%上升至 2025 年 1-9 月的 92.40%".
- G1 share of humanoid revenue: 88.90% (2025 Jan-Sep), 40.27% (2024). G1 gross margin 61.45% (2025 Jan-Sep), 58.46% (2024). G1 unit cost change 2025 Jan-Sep vs 2024: -13.66%; unit price -6.95%.

## 3. Units, prices **[humanoid]**
P pp. 1-1-145/146 (2026-08-14): humanoid output 9 / 545 / 5,716 units (2023/2024/2025); shipments 9 / 537 / 5,511; sales 5 / 412 / 5,215; average price 59.34 / 26.04 / 16.64 万元; revenue 296.71 / 10,729.76 / 86,783.19 万元. "全年出货量和销量分别为 5,511 台和 5,215 台". Not split by model; P p. 1-1-100 says "G1 是 2024 年至 2025 年全球最畅销的人形机器人" **[G1]**. Quadrupeds: 3,121 / 7,136 / 23,037 sold.

---

## 4. Facilities (Unitree's own statements) **[Unitree]**
- Registered address: "浙江省杭州市滨江区西兴街道东流路 88 号 1 幢" (P cover).
- P p. 1-1-151: "截至报告期末，公司及其子公司无自有房产。" 19 leased properties. Items 1-10: 杭州市滨江区东流路 88 号 1 幢/2 幢 (lessor 浙江泰灏信息技术有限公司), use "生产、研发、办公". Items 11-15: 杭州市滨江区长江路 365 号 1#、2#、5#、6#、7# 楼 (lessor 杭州白马湖生态创意城投资开发有限公司), 11,019.83 + 5,970.80 + 979.12 + 4,405.22 + 4,278.06 ㎡, "研发、生产、办公", leases 2025 to 2028. Item 19: 中国数谷大厦 3 号楼 3 楼-12 楼, 15,830.44 ㎡, office (from 2025-12-31). Offices: Beijing (北京灵翌, 中关村东路 1 号院 8 号楼), Shanghai (上海高羿, 宝山区纪蕰路 588 号, 研发、办公), Shenzhen (深圳天羿, 南山智谷, "未用于生产").
- R1 p. 8-1-1-246: "公司主要生产经营场所仅为上表列示的两处场地": 总部办公 "杭州市滨江区东流路 88 号峰达创意园 1、2 幢" 10,058.00 ㎡; 生产厂房 "杭州市滨江区长河街道 365 号冠山数智产业园 1、2、5、6、7 号楼", "生产检测、仓储", 26,653.03 ㎡. (R1 writes 长河街道 365 号; P's lease table writes 长江路 365 号: same five buildings and areas.)
- P p. 1-1-255: "当前生产场地均为租赁厂房". Planned: 智能机器人制造基地建设项目, "拟建设地址位于杭州市高新技术产业开发区（滨江）", "建设面积共计 78,690.00 平方米", 24-month build (P pp. 1-1-379/380). No land-use rights held (P p. 1-1-152).
- P p. 1-1-110: the UnifoLM-X1-0 model "在自有工厂中完成试点部署测试，可自主完成关节电机装配等任务" (humanoids assembling joint motors in Unitree's own factory).

---

## 5. Unitree's own product page and partner statements

### 5.1 unitree.com G1 page **[G1]** — https://www.unitree.com/g1 (fetched 2026-12-08, undated page)
Verbatim spec rows: "Joint output bearing | Industrial grade crossed roller bearings (high precision, high load capacity)"; "Joint motor | Low inertia high-speed internal rotor PMSM(permanent magnet synchronous motor,better response speed and heat dissipation)"; "Joint Encoder | Dual encoder"; "Sensing Sensor | Depth Camera+3D LiDAR"; "Power Supply | 13 string lithium battery"; "Smart Battery (Quick Release) | 9000mAh"; "Basic Computing Power | 8-core high-performance CPU"; High computing power module (EDU): "Multiple brands and models available such as Orin, etc.".
No vendor is named on this page except "Orin"; the lidar, camera and compute models are named in Unitree's developer documentation (5.1b).
### 5.1b Unitree developer documentation, "About G1" **[G1]** — https://support.unitree.com/home/en/G1_developer/about_G1 (undated page; script-rendered, so an ordinary fetch returns only the title; read in a browser 2026-12-08). This is Unitree's own statement and the only place found where Unitree names G1 component brands/models.
- Lidar: "The G1 head is equipped with LIVOX-MID360 laser radar, which provides excellent environmental perception capabilities for robots." Also "a FOV level of up to 360° and a maximum vertical angle of 59°".
- Depth camera: "The G1 head is equipped with a D435i depth camera". (The page says "D435i" without the words Intel or RealSense. The IPO reply calls it "某国际专业品牌深度相机" bought through 上海曜励.)
- Compute: "G1-EDU onboard standard with 1 operation and control computing unit, and one development computing unit." Development computing unit (PC 2): "Model | Jetson Orin NX", "Memory | 16G", "Storage | 2T"; "Unitree does not deploy services on the NVIDIA Jetson Orin module."; "CPU modules may ship to a more advanced version with no less than the above performance." The motion-control computing unit's model is not named ("dedicated to Unitree motion control program and not open to the public").
- Motor: "The G1 joint adopts Unitree self-developed motor… The maximum torque of the motor is 120N.m, and the design of the hollow axis makes the motor more lightweight and compact in structure. The motor is also equipped with dual encoders".
- Connectors named in the interface table: XT30UPB-F, RJ45, Type-C (connector types, not suppliers).
- Page text beyond the first ~9,000 characters (spec table, battery rows) was not read.

### 5.2 NVIDIA **[humanoid: H2 Plus, not G1]**
Unitree press release, PRNewswire, 2026-06-01: https://tools.prnewswire.com/en-us/live/20823/release/20260601EN72140
"Unitree today announced the H2 Plus, the first humanoid robot reference design built on the NVIDIA Isaac™ GR00T development platform." Wang Xingxing: "H2 Plus combines Unitree's humanoid with NVIDIA Jetson Thor and the NVIDIA Isaac GR00T development platform". Also names "Sharpa Wave tactile five-finger hands". This concerns H2 Plus; it is not a statement about G1 hardware.
NVIDIA's own release (https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Announces-NVIDIA-Isaac-GR00T-Reference-Humanoid-Robot-for-Academic-Research/default.aspx) returned HTTP 403 to an ordinary fetch: blocked, not read.

### 5.3 Livox/DJI, Intel RealSense, battery or chip makers
No Unitree press release or IPO filing names them. The only Unitree-authored naming found is the developer documentation in 5.1b (LIVOX-MID360, D435i, Jetson Orin NX). No battery-cell, MCU, driver-chip, encoder-IC, bearing or magnet brand is named by Unitree for G1.

---

## 6. Unitree patents on reducers / motors / joints (titles only)
Source: P 附件七 pp. 1-1-357 to 361 (list as of 2026-01-31; 262 patents: 169 domestic of which 20 invention, 76 utility, 73 design; 93 overseas). I read titles and numbers only, not claims or abstracts.
- ZL201811561682.8 (发明, 2018-12-20) 一种高集成度高性能机器人关节单元
- ZL201910172037.5 (发明, 2019-03-07) 一种机器人集成关节单元及应用其的足式机器人
- ZL201811222243.4 (发明, 2018-10-19) 机器人双关节单元及应用其的足式机器人和协作机械臂
- ZL202020916355.6 (实用新型, 2020-05-26) 一种减速器以及应用其的电驱动动力单元和四足机器人
- ZL202023175351.6 (实用新型, 2020-12-25) 一种抗过载冲击的行星减速器及机器人关节和四足机器人
- ZL202221590221.5 (实用新型, 2022-06-23) 一种电机外转子结构及回转动力单元和四足机器人
- ZL202223015402.8 (实用新型, 2022-11-11) 一种回转动力单元和两级减速回转动力单元以及机器人
- ZL202322017704.7 (实用新型, 2023-07-28) 具有内外双面齿偏心齿圈的减速器、偏心结构和关节模组
- ZL202322378533.0 (实用新型, 2023-09-01) 一种复合减速结构、关节动力机构和机器人
- ZL202420032730.9 (实用新型, 2024-01-05) 一种多级减速结构、关节动力单元及足式机器人和灵巧手
- ZL202420418098.1 (实用新型, 2024-03-05) 一种带变形部扭力感知的减速器、关节结构和机器人关节
- ZL202420836784.0 (实用新型, 2024-04-20) 一种人形机器人的腿部动力结构和人形机器人 **[humanoid]**
- ZL202422894195.0 (实用新型, 2024-11-26) 一种能够变转速比的机器人腿部结构和机器人
- ZL202122654934.5 (实用新型, 2021-10-29) 一种关节内走线结构以及关节机构及足式机器人
- Lidar: ZL202122495427.1, ZL202221717205.8, ZL202222114215.9 (实用新型); ZL202510823606.3, ZL202510823539.5 (发明, 2025).
P p. 1-1-156 also lists "抗过载冲击的减速器设计" as a core technology at 试生产阶段: "采用浮动均载齿轮，高强度齿轮和弹性缓冲隔震环组合协同".

---

## 7. Listed companies' statements about supplying Unitree

I could not open any of these at the primary source. SZSE 互动易 keyword search (https://irm.cninfo.com.cn/ircs/search?keyword=宇树, opened in a browser) only returns roughly the last three months (85 hits, 2026-09 to 2026-12; earlier date windows, including 2025-02 to 2025-03, returned 0); none of those is an affirmative component-supply statement. cninfo full-text announcement search returned only Unitree's own 26 filings. 上证e互动 (sns.sseinfo.com) was not searched. So everything in this section is **company's own statement as relayed by media; primary not opened**, unless marked secondary only. None is G1-specific unless stated.

Relayed in 新浪财经 (article dated 2026-08-06), https://finance.sina.com.cn/wm/2026-08-06/doc-inimkwsv2929069.shtml (quotes are the article's wording of each company's statement):
- 长盛轴承 — self-lubricating bearings: "与宇树科技的合作正在有序推进中，已签订合作协议并取得订单" (互动易, 2025; under 1% of revenue per article).
- 蔚蓝锂芯 — lithium cells via subsidiary: "公司子公司天鹏电源是宇树科技的重要供应商，双方合作可追溯到2020年" (channel not given).
- 深圳华强 (000062) — distributor: "公司与宇树科技已建立合作关系，向宇树科技提供芯片等电子元器件" (互动平台).
- 奔图科技 (code 002180 as printed by 同花顺, https://news.10jqka.com.cn/20260526/c676971689.shtml) — "数模混合芯片产品已实现对宇树科技的批量出货" (互动平台). Possibly related and conflicting: a search result headline (网易, https://www.163.com/dy/article/JPQSVUU10512B07B.html, not opened) reads "纳思达：公司暂未向宇树机器人供货"; I did not verify how the two entities relate or the dates.
- 帝奥微 — "公司的低电压/超低功耗USB3.2 Gen1 Redriver产品已经应用到宇树科技人形机器人中" **[humanoid]**.
- 凯旺科技 — "与宇树科技已合作两年以上，主要供应线缆及精密线缆组件等产品" (业绩说明会).
- 创世纪 (300083) — product not stated in what I read: "2022年至今公司向宇树科技持续供货" (互动易; a search summary dates it 2025-02-28 and adds that the share of revenue is small).
- The same article reports Unitree saying (Yabuli Forum, July 2026) "不外购成品电机、电机模组、定子转子半成品" and "公司电机上游仅铜线、磁铁等原材料供应商". Unitree's own statement as relayed; primary not found.

美湖股份 — relayed by 同花顺 2025-11-17, https://stock.10jqka.com.cn/20251117/c672525182.shtml: company answer "公司为客户配套的减速器关节模组零部件已按客户要求正常量产交付。" The answer says "客户" and does not itself name Unitree; Unitree is named in the investor's question and the headline. Weak.

Secondary only (no company statement found; do not use as facts): 中大力德 (reducers, "63%"), 绿的谐波 (harmonic reducers; Unitree's filings describe planetary reducers only), 卧龙电驱 (motors; contradicted by Unitree's relayed statement above), 鸣志电器 (coreless motors), 奥比中光 (vision; a search of Orbbec material found no statement naming Unitree), 汉威科技/柯力传感 (tactile/force), 长盈精密 (structure), 拓邦股份 (BMS; Unitree's filing says BMS is in-house), 金发科技 (PEEK), 瑞芯微 (SoC), 豪能股份 (reducers), 洛阳佰纳 (crossed-roller bearing, from a brokerage teardown), all from https://finance.ifeng.com/c/8tWC1JEFo0I and similar unsourced lists.

Recent 互动易 replies read directly (irm.cninfo.com.cn search page, 2026-12): 强瑞技术 (301128), 2026-12-01: "公司暂未与宇树机器人开展业务对接"; 皇冠新材 (001381), 2026-11-27: "您提到的终端品牌目前不是公司的客户" (denials).

---

## 8. Blocked / unread
- NVIDIA investor release: HTTP 403 to ordinary fetch. https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Announces-NVIDIA-Isaac-GR00T-Reference-Humanoid-Robot-for-Academic-Research/default.aspx
- Unitree developer docs: ordinary fetch returns only the title; read in a browser instead (5.1b), first ~9,000 characters only. https://support.unitree.com/home/en/G1_developer/about_G1
- 36kr article (bot check on www.36kr.com; eu.36kr.com mirror was readable and was used only as a pointer to R1): https://www.36kr.com/p/3738412716458246
- CSRC registration approval page timed out: https://www.csrc.gov.cn/csrc/c105906/c7642867/content.shtml (the approval is also on SSE: https://static.sse.com.cn/stock/disclosure/announcement/c/202607/002178_20260702_TIY7.pdf, not read)
- SSE query API (query.sse.com.cn) rejects plain requests; project page had to be opened in a browser. kcb.sse.com.cn / listing.sse.com.cn did not resolve.
- irm.cninfo.com.cn older Q&A (before ~2026-09) and sns.sseinfo.com: not retrievable / not searched. Supplier statements in section 7 need a person to open each company's Q&A page.
- Not read: 申报稿, 注册稿, audit report, legal opinion, 招股意向书附录, Unitree's 2026 Q3 report (http://static.cninfo.com.cn/finalpage/2026-10-29/1225637442.PDF), 2026-10-28 related-party capital increase notice. The 2026-09-29 related-party notice (http://static.cninfo.com.cn/finalpage/2026-09-30/1225588574.PDF) concerns 杭州具身智能中试基地 (a 10% affiliate); only its first page was read.
- Patent claims/abstracts: not fetched (titles only).
