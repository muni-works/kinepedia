# Unitree G1: regulatory and certification filings

Sessions: 2026-12-08 (sections 1 and 3 to 7, from fccid.io index pages) and 2026-12-09 (section 0, from the FCC's own site). Everything was read in the session that wrote it.

## Read this first: source quality and limits

- **Section 0 is read from the FCC's own site** (apps.fcc.gov, Authorization Search, grantee `2A5PE`, product code `-YUSHU008`), in the in-app browser, because apps.fcc.gov refuses plain fetches (HTTP 403). The exhibit PDFs were fetched by that browser from the FCC and read there; none was saved to disk (the browser pane would not hand files out). Attachment ids, sizes and SHA-256 are listed so a copy can be checked.
- Sections 1 to 7 come from the 2026-12-08 session: fccid.io *index* pages (a third-party mirror), relayed through a fetch tool that summarises pages. Where section 0 and those sections differ, section 0 holds.
- The internal photos are scans at about 1382 px across a page with two photos. Most small chips are not legible, and several larger chips on the main board's underside show no marking at all at this resolution. Only what could be read twice, or once clearly, is entered as confirmed.

---

## 0. FCC ID 2A5PE-YUSHU008, read on the FCC's site (2026-12-09)

### Identity: confirmed

- Authorization Search for grantee `2A5PE` lists 58 records; product code `-YUSHU008` gives 8 grant lines, applicant "YuShu Technology Co., Ltd.", "306 Room, Building 1, 88 Dongliu Rd, XiXing Street, Binjiang District,", Hangzhou, Zhejiang, China 310051, Original Equipment, final action 03/03/2025, frequency ranges 2402.0-2480.0, 2400.8-2480.0, 2402.0-2480.0, 2412.0-2462.0, 5180.0-5240.0, 5260.0-5320.0, 5500.0-5720.0, 5745.0-5825.0 MHz.
- The 8 lines belong to three applications (one per test scope), each with its own exhibit list. The 14 public exhibits I first opened are one of them; the BLE & Wi-Fi and LoRa reports sit under the second, the 5G Wi-Fi and DFS reports under the third.
- **It is the G1.** Label & Label Location exhibit (id 8087912), two label drawings, each printing: "Unitree G1", "Humanoid robot", "Input: 54.6V ⎓ 5.5A", "CMIT ID: XXXXXXXXXXXXXXX", "FCC ID: 2A5PE-YUSHU008", a Japanese giteki mark with "211-250121", "W52,W53 Indoor Use only", "HangZhou YuShu TECHNOLOGY CO.,LTD", "杭州宇树科技有限公司". The test reports' EUT description pages say "Tested Model G1", "Product Name Humanoid robot", "Power Supply DC 46.8V from battery" (BLE & Wi-Fi Part 1, id 8087889; LoRa, id 8087891; Test Report, id 8087910).
- LoRa (from the LoRa report): "Operating Band/Frequency: 2400.8- 2480 MHz", "Modulation Type: BPSK", "Antenna Type: Chip Antenna". So the 2400.8-2480.0 MHz grant line is the LoRa radio. The Test Report (8087910) is "RF Function: Classic BT", 2402-2480 MHz.
- Antenna types (BLE & Wi-Fi Part 1): "Antenna Type: 2.4G Wi-Fi: Chip Antenna BLE: Ceramic Antenna", gains 3.0 dBi and 1.5 dBi, "declared by the manufacturer".
- Japan: the label's giteki number **211-250121** is new; section 4 below did not have a plain-G1 entry.

### Exhibits read

| Exhibit | Attachment id | Bytes | SHA-256 |
|---|---|---|---|
| Internal Photos (identical file under all three applications: 8087907, 8087887, 8087859) | 8087907 | 5919032 | 4bdb5da5bd6a3ffb21de93ae35dfadf7c133073d3e4cc4e6a16bd4e497d9d204 |
| Antenna Specification, RainSun (also 8087894) | 8087909 | 282019 | d3d04a6147635100403b967f79677f7cf8897b651d0046289f25422c3d62444f |
| Antenna Specification, Molex (also 8087874) | 8087893 | 1516243 | 7c1dfaf3099fc0d2627f8afa6d647082c0b4ae4c9481f273fe5a4ceac6fcca19 |
| Label & Label Location | 8087912 | 533144 | effe551a41f16d2a37683d15f6e4be4780abc6316e738f81306f96fb0f16d349 |
| Test Report - BLE & Wi-Fi Part 1 | 8087889 | 5918686 | 1c8b351e80b578e519cc3e4af7fd8a534222adabd57d676e8a2b4139effe6c89 |
| Test Report - LoRa | 8087891 | 2409645 | cddcb2f01db5b7698f07ea6753e257005ea586e914f75b58db0820771015366d |
| Test Report (Classic BT) | 8087910 | 5084459 | bcbb6df419bfc48183e73691496017b56e3e6fd993144a78c7689d8fcd51ac29 |

The attachment URL (`https://apps.fcc.gov/eas/GetApplicationAttachment.html?id=…`) returns 403 when opened directly; it opens from the exhibit list page. Not opened: User Manual, External Photos, Test Setup Photos, 5G Wi-Fi and DFS reports, attestation letters.

The Internal Photos PDF has 11 pages, each headed "Bay Area Compliance Laboratories Corp. (Kunshan) Project No.: RKSA241202004" with "n / 11"; page 1 is titled "EXHIBIT B - EUT INTERNAL PHOTOGRAPHS". Page numbers below are those printed numbers (checked against the text layer, not only the page tree).

### Confirmed: markings legible in the photos

Each was read at the scan's full resolution; "twice" means on two chips or two photos.

| Page | What is printed (as read) | Read | Where |
|---|---|---|---|
| 10 | "Rockchip" / "RK3588S" / "SBFXA2PBA 2350" / "CM47020 000" | twice (both photos) | large chip in the middle of the core board |
| 11 | "Rockchip" / "RK806-1" / "HCBH4EM60 2337" / "20W0101 000" | clear on p. 11, soft on p. 10 | QFP chip on the core board |
| 10 | "BIWIN" / "NAND" / "BWCTAKJ11X64G" / "234330602 1974KJ" | twice | core board |
| 10 | "BIWIN" / "BWMZCX32H2A-32G-X" / "242057408 1360ZC" (second chip: "… 1388ZC") | two chips | core board, either side of the Rockchip RK3588S |
| 11 | Realtek logo, "RTL8852BU" / "MCAY1E4 G018S" | once, clear | chip on a green module with two IPEX connectors |
| 11 | "Rainsun" (red ink, part boxed in red by the lab; page caption "BT Antenna") | once, clear | small bar-shaped part on the main board |

Lot and date lines are recorded here but left out of graph quotes; at this resolution single characters in them could be misread.

Board silkscreen (all legible; Unitree's own boards, "711" recurring):
- p. 2: "711-EXT-IMU V0.1" "2024 9 25" (the square board on p. 1 top looks like its other side; its large QFP chip shows no legible marking)
- p. 2: "711 I2S MIC V0.2" "2024 7 25" (flex); p. 3 top: the same microphone flex, lab captions on p. 3: "Wi-Fi Antenna Chain 0", "Wi-Fi Antenna Chain 1", "Lora Antenna"
- p. 3: "711 ANT BOARD V0.2" "2024 7 9"
- p. 4: "711 BAT BOARD V0.2" "2024 7 9" (pads "BAT+", "BAT-", "485-A", "485-B")
- p. 5: "711 MAIN BOARD" "2024/8/15" "ver 0.16"
- p. 6: "711 LED CTL V0.1" "2024 6 28"
- p. 8: "Unitree" "V1.0" "711B_MDRV 2024/5/27"
- p. 9: "711A_MDRV_V1.1" "2024/7/9"
- p. 10: "XF_RK_Core_Board_V10", "8+64G", connector labels "RK_DBG", "SPK", "I2S_MIC", buttons "RST" "REC" "BOOT"
- p. 11: "YS.PPRF.23" "21.11" "3324" on a blue RF board with an IPEX connector (its chips show no legible marking)

### Confirmed from exhibit text

- Antenna Specification (8087909) is RainSun's datasheet: "AN9520 Multilayer Chip Antenna for 2.4GHz Wireless Communication", footer "RainSun Corporation http://www.rainsun.com", "Aug, 2009 Ver.2.3". Agrees with the "Rainsun" marking on the part the lab captions "BT Antenna" (p. 11).
- Antenna Specification (8087893, under the BLE/Wi-Fi/LoRa application; same file under the 5G one) is a Molex application specification, "TITLE: 2.4/5GHz SMT CHIP ANTENNA", document "AS-146175-001", dated 2023/02/15; scope sentence: "the Molex 2.4/5 GHz SMT Chip Antenna". No part marked Molex is legible in the photos. (The document names its authors; left out.)

### Unconfirmed: what I'd guess but the filing doesn't print

- What the chips are: RK3588S as the G1's application processor, RK806-1 as its power-management chip, BWMZCX32H2A-32G-X as LPDDR memory (and "8+64G" as 8 GB RAM + 64 GB storage), RTL8852BU as the Wi-Fi 6 / Bluetooth chip. All from general knowledge of the part numbers, none printed as such in the filing.
- The Realtek maker: shown only as a logo, not in letters.
- "XF_RK_Core_Board_V10": the core board Unitree says it buys ("计算模组外购核心板", SSE reply). "XF" may be its maker's initials; no source names it.
- The two "MDRV" boards (p. 8, p. 9) as joint motor drivers; the "YS.PPRF.23" board as the LoRa radio; "711" as the G1's internal project number. Guesses from layout and silkscreen.
- Which antenna the Molex document covers (Wi-Fi chains on the ANT board?). Not shown.
- Underside of the main board (p. 5 bottom), LED and IMU boards, capacitor bank (p. 7): chips present but tops blank or blurred at this resolution. Nothing read.

### Entered in the graph (`data/graph/unitree/g1.yaml`)

`contains` edges only: one per confirmed marking above, with the marking as `quote`, the printed page as `at`, and a `note` saying it was read from a photo (source `fcc_internal_photos`, `extraction: image`); and one per antenna specification (sources `fcc_antenna_rainsun` and `fcc_antenna_molex`, `extraction: text`). The two datasheets' text is saved at `sources/fcc_antenna_rainsun.txt` and `sources/fcc_antenna_molex.txt`. apps.fcc.gov refuses plain fetches and the in-app browser couldn't write files, so the owner downloaded both PDFs in their own browser from the FCC exhibit list on 2026-12-09; their sha256 matched the copies read in the in-app browser (table above). In the Molex text the three authors' names are replaced with `[name withheld]`. The Molex edge is the weakest: it rests only on the datasheet being filed for the G1.

**What the schema lacks:** a component-to-org relation for "this maker's name is printed on the part". `designed_by` and `supplied_by` both claim more than a marking shows (a brand on a chip says who made it, not who designed it into the G1 or who sold it to Unitree). So no Rockchip, BIWIN, RainSun or Molex org node was added; the printed name sits in the component name. A relation such as `marked` (component to org, grade documented, image sources only) would let these join the org list.

**Follow-up, not done:** the robot record lists `chips/cpu` for the G1's computer; the filing shows a Rockchip RK3588S on the core board. Only `chips/rk3588` exists under `data/parts`, not the RK3588S.

---

## 1. FCC grantee

- **Grantee code: 2A5PE.** Grantee name as shown on https://fccid.io/2A5PE : "YuShu Technology Co., Ltd."; address "306 Room, Building 1, 88 Dongliu Rd, XiXing Street, Binjiang District," Hangzhou, Zhejiang, 310051, China.
- Individual filings up to 2025 show the applicant as "Hangzhou YuShu Technology Co., Ltd." (FRN 0032100059); 2026 filings show "YuShu Technology Co., Ltd." The fccid.io search page also labels the 2022 and 2024 filings (YUSHU001, 002, 004, 005) simply "Unitree". So three applicant forms were seen; the task's guess "Hangzhou Yushu Technology Co., Ltd." matches the 2024-2025 one.
- The responsible party on the YUSHU008 page has a unitree.com email address. This is what ties the grantee to Unitree.
- Only one grantee code was found for Unitree. No second code turned up in fccid.io searches for "unitree" or "yushu".

All FCC IDs under 2A5PE (source: https://fccid.io/2A5PE and https://fccid.io/search.php?q=yushu):

| FCC ID | Described as | Date |
|---|---|---|
| 2A5PE-YUSHU001 | Quadruped Robot | 2022-05-05 |
| 2A5PE-YUSHU002 | Remote control | 2022-04-21 |
| 2A5PE-YUSHU004 | Quadruped Robot | 2024-05-27 |
| 2A5PE-YUSHU005 | Tracking Remote Control (UWB, 6200.16-6773.24 MHz) | 2024-05-27 |
| 2A5PE-YUSHU006 | Quadruped Robot | 2024-10-16 |
| 2A5PE-YUSHU007 | Remote Control | 2024-11-18 |
| **2A5PE-YUSHU008** | **Humanoid robot** | **2025-03-03** |
| 2A5PE-YUSHU010 | R1 Humanoid Robot | 2026-06-22 |
| 2A5PE-YUSHU011 | A2 Quadruped Robot | 2026-06-30 |
| 2A5PE-YUSHU012 | H2 Humanoid Robot | 2026-06-30 |
| 2A5PE-YUSHU015 | R3-1 Remote Control | 2026-12-02 |

No filing under 2A5PE is described as a battery, charger or standalone radio module.

---

## 2. FCC ID 2A5PE-YUSHU008 ("Humanoid robot"): the probable G1 filing

URL: https://fccid.io/2A5PE-YUSHU008

**Is it the G1? Settled 2026-12-09: yes, see section 0 (label and test reports say G1).** What follows is the 2026-12-08 reasoning by elimination, kept for the record.
- The filing itself says only "Humanoid robot", model "YUSHU008". I re-fetched the index page (https://fccid.io/2A5PEYUSHU008) asking specifically: none of "G1", "H1", "R3" or any marketing name appears on it.
- Elimination: grantee 2A5PE has exactly three humanoid filings; two are named (R1 = YUSHU010, H2 = YUSHU012). Unitree's board secretary is quoted by Digital Today (https://www.digitaltoday.co.kr/en/view/91186/unitree-survives-us-china-tech-robot-curbs-existing-six-models-can-still-be-sold) saying "humanoid robots G1, H2 and R1 and quadruped robots Go2, B2 and A2 all received FCC equipment approvals". That leaves YUSHU008 for the G1, and implies the H1 has no approval. This is a press report of a company statement, not a filing.
- The index page alone does not exclude the H1 (also on sale by March 2025); only the statement above and the blog below do.
- A secondary source, https://blog.robozaps.com/b/humanoid-robots-legal-in-us , lists G1 as "2A5PE-YUSHU008 (3 Mar 2025)" and says the grant "describes the device only as "Humanoid robot"" with the G1 identification resting on the user manual filed with the application. That is a blog's reading of the exhibit, not mine.
- A distributor page (globaldronehq.com G1 listing) was reported by search to cite the same ID; the page itself returned HTTP 429 three times, so unread.
- Settled by the label exhibit instead (section 0).

**Applicant:** Hangzhou YuShu Technology Co., Ltd. **Test lab:** Bay Area Compliance Laboratories Corp. (Kunshan). **TCB:** Bay Area Compliance Laboratories Corp., Sunnyvale CA. **Grant date:** 03/03/2025.

**Radios granted** (this is the one substantive finding about internals):

| Class | Rule | MHz | Watts | Notes |
|---|---|---|---|---|
| Part 15 Spread Spectrum Transmitter | 15C | 2402.0-2480.0 | 0.00693 | |
| Unlicensed NII TX | 15E | 5180-5240 | 0.1596 | MIMO |
| Unlicensed NII TX | 15E | 5260-5320 | 0.1435 | MIMO, DFS |
| Unlicensed NII TX | 15E | 5500-5720 | 0.1419 | MIMO, DFS |
| Unlicensed NII TX | 15E | 5745-5825 | 0.2223 | MIMO |
| Digital Transmission System | 15C | 2412-2462 | 0.74817 | MIMO |
| Digital Transmission System | 15C | 2402.0-2480.0 | 0.00458 | |
| Digital Transmission System | 15C | 2400.8-2480.0 | 0.00348 | |

Reading (mine, an inference from the grant table plus exhibit titles): dual-band MIMO Wi-Fi with 20/40/80 MHz channels is clear. Exhibit titles "Test Report - BLE & Wi-Fi" and "Test Report - LoRa" show BLE and a LoRa radio were tested. Beyond that, which grant line is which protocol is **not determined**: the spread-spectrum line is a frequency-hopping 2.4 GHz transmitter (could be Bluetooth classic or the controller link; controller YUSHU007 holds a spread-spectrum grant too), and no sub-GHz band is granted, so the LoRa radio is presumably one of the 2.4 GHz lines. (2026-12-09: the LoRa report gives 2400.8-2480 MHz, so it is the 2400.8-2480.0 line; section 0.) No chip or module maker is named on the index page.

**Withheld (confidential, metadata only, no file public):** Block Diagram (293.6 KB), Schematics (5.1 MB), Operational Description (856.5 KB), Software Security Description (503 KB). A "FCC Long-term Confidential Request" letter is on file. These are withheld permanently, not missing; a parts list or block diagram will not be obtainable from the FCC.

**Public exhibits, blocked to automated fetch (HTTP 403).** 2026-12-09: the starred ones were read in the in-app browser from apps.fcc.gov (section 0). In priority order for component identification:

1. ★ Internal Photos (5.6 MB), where chip and module markings would be visible: https://fccid.io/2A5PE-YUSHU008/Internal-Photos/Internal-Photos-8087907
2. User Manual (5 MB), would confirm or refute G1 identity; may name sensors, battery and charger: https://fccid.io/2A5PE-YUSHU008/User-Manual/User-Manual-8087916
3. ★ Test Report - BLE & Wi-Fi Part 1 (5.6 MB), EUT description page usually names the radio chip/module, adapter and battery: https://fccid.io/2A5PE-YUSHU008/Test-Report/Test-Report-BLE-Wi-Fi-Part-1-8087889
4. ★ Test Report - LoRa (2.3 MB): https://fccid.io/2A5PE-YUSHU008/Test-Report/Test-Report-LoRa-8087891
5. ★ Test Report (4.8 MB): https://fccid.io/2A5PE-YUSHU008/Test-Report/Test-Report-8087910
6. 5G Wi-Fi Test Report Part 1 (5.5 MB): https://fccid.io/2A5PE-YUSHU008/Test-Report/5G-Wi-Fi-Test-Report-Part-1-8087865
7. ★ Antenna Specification (1.4 MB), may name the antenna maker: https://fccid.io/2A5PE-YUSHU008/Test-Report/Antenna-Specification-8087893
8. ★ Antenna Specification (275.4 KB): https://fccid.io/2A5PE-YUSHU008/Test-Report/Antenna-Specification-8087909
9. Test Setup Photos (1.1 MB), may show the charger/adapter label: https://fccid.io/2A5PE-YUSHU008/Test-Setup-Photos/Test-Setup-Photos-8087908
10. ★ Label & Label Location: https://fccid.io/2A5PE-YUSHU008/Label/Label-Label-Location-8087912
11. External Photos: https://fccid.io/2A5PE-YUSHU008/External-Photos/External-Photos-8087906
12. DFS Report (2 MB): https://fccid.io/2A5PE-YUSHU008/Test-Report/DFS-Report-8087875
13. Attestation Letter (1.1 MB): https://fccid.io/2A5PE-YUSHU008/Attestation-Statements/Attestation-Letter-8087902

Also present, low value for parts: 5G Wi-Fi Test Report Parts 2-9 (ids 8087866 to 8087873), Test Report - BLE & Wi-Fi Part 2 (8087890), two more Test Setup Photos (8087860, 8087861), three RF Exposure files (8087899, 8087862, 8087911), 2.911 attestations (8087903, 8087904), US Agent letter (8087905), agent authorization (8087900), confidentiality request (8087901).

The FCC's own copy of any exhibit is at `https://apps.fcc.gov/eas/GetApplicationAttachment.html?id=<number>` using the trailing number above (2026-12-09: confirmed as the FCC's link from its exhibit list; it returns 403 when opened directly and loads from the list page).

---

## 3. Remote controller filings

Which one ships with the G1 is **not established from the filings**. The only link I read: a G1 remote manual hosted on iFixit (https://www.ifixit.com/Document/2ksBRIbPDNwLBXrl/G1-Remote_Control.pdf , "User Manual V1.3") says "The R3 remote control is part of the G1 remote control module" and lists communication as "a digital transmission module and a Bluetooth module". That is not an FCC document.

### 2A5PE-YUSHU007 "Remote Control": best candidate for the G1's controller, confidence low-medium
URL: https://fccid.io/2A5PE-YUSHU007
- Granted 11/18/2024, about 3.5 months before the humanoid filing. Test lab BACL (Kunshan).
- Radios: 2401.6-2480 MHz at 0.0015 W and 2402-2480 MHz at 0.0004 W (15C). Two 2.4 GHz transmitters, which would fit the manual's "digital transmission module and a Bluetooth module" (protocols not determined from the index page), but the filing does not say "R3" or "G1" on its index page.
- Withheld: Block Diagram, Schematics, Circuit Description.
- Blocked, for a human:
  - Internal Photos: https://fccid.io/2A5PE-YUSHU007/Internal-Photos/Internal-Photos-7831537
  - User Manual (will say which robot it is for): https://fccid.io/2A5PE-YUSHU007/User-Manual/User-Manual-7831546
  - Test Reports: https://fccid.io/2A5PE-YUSHU007/Test-Report/Test-Report-7831540 and https://fccid.io/2A5PE-YUSHU007/Test-Report/Test-Report-7831523
  - Antenna Specification: https://fccid.io/2A5PE-YUSHU007/Test-Report/Antenna-Specification-7831539

### 2A5PE-YUSHU015 "R3-1 Remote Control": a later R3 variant, confidence low for the G1 as shipped
URL: https://fccid.io/2A5PE-YUSHU015
- Granted 12/02/2026 (six days ago). Radios: 2402.0-2480.0 MHz 0.00053 W, 2401.6-2480.0 MHz 0.00388 W, and 920.6-923.4 MHz (15C). The sub-GHz band is new compared with YUSHU007.
- Blocked: Internal Photos Part 1 https://fccid.io/2A5PE-YUSHU015/Internal-Photos/Internal-Photos-Part-1-9863773 , Part 2 https://fccid.io/2A5PE-YUSHU015/Internal-Photos/Internal-Photos-Part-2-9863774 , User Manual https://fccid.io/2A5PE-YUSHU015/User-Manual/User-Manual-9863784

### 2A5PE-YUSHU005 "Tracking Remote Control": probably not the G1's
URL: https://fccid.io/2A5PE-YUSHU005 . UWB transmitter, 6200.16-6773.24 MHz, granted 05/27/2024 alongside quadruped YUSHU004 (which the robozaps blog maps to Go2). Test firm: China Certification ICT Co., Ltd (Dongguan).

---

## 4. Japan (MIC giteki)

Source: fccid.io search results, which mirror giteki data (https://fccid.io/search.php?q=yushu , ?q=unitree , ?q=G1+EDU , ?q=Unitree+G1). The MIC's own API (https://www.tele.soumu.go.jp/giteki/list?NAM=YuShu...) returned 403.

Entries seen for applicant YuShu / Unitree:
- 211-260506: "G1-D Flagship, G1-D Universal". A G1-series variant with a chassis, not the plain G1: Unitree's page (https://www.unitree.com/G1-D) says it is "Built on the same core architecture as the Unitree G1."
- 201-260328: R1 AIR, R1, R1 EDU
- 201-260520: H2, H2 EDU, H2 PLUS
- 201-260399: A2 family; 211-260719: As2 family; 211-240317: B2, B2-W
- 018-220007: Go1 family; 018-220008: "Unitree remote control V2"; 018-220099: Unitree PUMP

**No giteki entry naming the plain G1 was shown.** (2026-12-09: the G1's FCC label prints giteki number 211-250121; section 0.) Caveat: the "yushu" search showed 8 of 1,961 matches, so this is "not seen", not "does not exist". The detail page https://fccid.io/giteki/211-260506 returned 403. A person can search the MIC giteki database on www.tele.soumu.go.jp for applicant "YuShu" (I did not load any page on that host, so no verified URL).

---

## 5. Searched, nothing found

One or two web searches each; none of these registries was queried directly, so these are "not found by search", not proof of absence.

- **UN38.3 / battery MSDS / battery safety report for the G1 pack:** nothing. Query: `Unitree G1 battery UN38.3 test report OR MSDS "Unitree" G1 battery cell manufacturer 9000mAh`. Battery cell maker: unknown.
- **CE / RED Declaration of Conformity for the G1:** nothing. Query: `Unitree "Declaration of Conformity" G1 humanoid CE RED 2014/53/EU "Hangzhou Yushu"`.
- **Bluetooth SIG listing:** nothing indexed. The listing database (https://launchstudio.bluetooth.com/Listings/search) needs an interactive search for company "Unitree" / "Yushu".
- **Wi-Fi Alliance, IMDA (Singapore):** nothing. Query: `Unitree OR "Yushu Technology" "Wi-Fi CERTIFIED" Wi-Fi Alliance certificate OR IMDA Singapore equipment registration humanoid robot G1`.
- **KC (Korea RRA), SRRC / CMIIT ID (China):** nothing surfaced. Query: `Unitree G1 OR "Hangzhou Yushu Technology" Bluetooth SIG qualified listing OR "SRRC" OR "CMIIT ID" OR "KC certification" OR "TELEC" humanoid robot`.
- **Exhibit text rehosted elsewhere:** searches for `"2A5PE-YUSHU008" G1` and `"YUSHU008" ... "EUT" OR "adapter"` found only the fccid.io pages. manuals.plus copies (https://manuals.plus/m/acbad18595c3d429d79d1a4b7b5fc4c392a81c6ea422a609ff9fcaba0c1be564.pdf , https://manuals.plus/unitree-robotics/g1-humanoid-robot-manual-2.pdf) returned 403; these may be the FCC-filed manual and are worth a human look.

---

## 6. Third-party sensors: FCC IDs only

- **Livox Mid-360: no FCC ID found.** fccid.io search for "livox" (https://fccid.io/search.php?q=livox) returned no FCC filings and no giteki entries. Web search found no FCC ID. It has no radio, so it would fall under Supplier's Declaration of Conformity rather than certification; I did not read a Livox document saying so. The official FAQ lists a question "What standards are met for the Mid-360 EMC test?" (https://www.livoxtech.com/mid-360/faq) but the answer did not load.
- **Intel RealSense D435i: no FCC ID found.** The RealSense regulatory page (https://realsenseai.com/?p=1297 ; www.intelrealsense.com did not resolve this session) lists for D435i: CB certificates to IEC 60950-1, IEC 62368-1 and IEC 60825-1, an Australia/NZ supplier's declaration, EAC, an EU Declaration of Conformity (https://www.realsenseai.com/download/36998/?tmstv=1752680316), Israel and South Korea certificates (https://www.realsenseai.com/download/37100/?tmstv=1752682608). The page does not mention the FCC. Not opened; none were checked for internals.

---

## 7. Not official records, context only

A distributor-written manual (MYBOTSHOP, https://www.docs.mybotshop.de/downloads/G1_User_Manual.pdf , 74 pages, text read) states, as the distributor's words rather than a filing:
- "Cameras: Intel RealSense D435 for depth sensing." (says D435, not D435i)
- "LIDAR: LIVOX-MID360 for precise mapping."
- "Battery Life: Approx. 2 hours with a 13-string lithium battery."; spec table "Smart Battery (Quick Release) 9000mAh", "Charger 54V 5A", "WiFi 6, Bluetooth 5.2", "High Computing Power Module ... NVIDIA Jetson Orin (optional)" for G1 EDU.
- Remote: "Battery Capacity 780mAh Lithium Battery", "Communication Mode Data Transmission, Bluetooth".

The official Unitree G1 user manual page 25 on ManualsLib (https://www.manualslib.com/manual/3693046/Unitree-G1.html?page=25) carries a standard FCC Part 15 Class B statement and a 20 cm RF exposure note, footer "© 2024 All rights reserved, Unitree Robotics." No FCC ID, no component names on that page.

---

## Blocked sites (ordinary fetch refused; requests were not disguised)

| Site | Result |
|---|---|
| fccid.io document/exhibit pages and pdf.php | 403 (index and search pages load) |
| fccid.io/giteki/211-260506 | 403 |
| apps.fcc.gov (search, exhibit list, attachment) | 403 |
| www.fcc.gov/oet/ea/fccid | 403 |
| fcc.report/FCC-ID/2A5PE-YUSHU008 | 403 |
| device.report/fccid/2A5PE-YUSHU008 | 403 |
| manuals.plus PDFs | 403 |
| www.tele.soumu.go.jp giteki API | 403 |
| globaldronehq.com G1 product page | 429, three attempts |
