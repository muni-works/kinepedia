# Unitree G1: regulatory and certification filings

Session date: 2026-12-08. Everything below was read this session.

## Read this first: source quality and limits

- **No exhibit PDF was opened.** Every document body (internal photos, test reports, FCC-filed user manual) returned HTTP 403 to ordinary fetches, on fccid.io document pages, fcc.report, device.report and apps.fcc.gov itself. So **zero component markings, chip names, module makers or battery cell makers were read from any filing.** Nothing in this file should be entered as a component claim.
- What was read: fccid.io *index* pages (a third-party mirror of the FCC database), relayed through a fetch tool that summarises pages. Field values (IDs, names, frequencies, exhibit names, URLs) are as the tool reported them; they are **not checked against the FCC's own site** and should not be treated as character-exact quotes of an FCC document.
- For a human: the FCC's own equipment authorization search on apps.fcc.gov (grantee code `2A5PE`, product code `YUSHU008`). I never loaded any apps.fcc.gov page (403 to curl and to the fetch tool), so I give no FCC URL as verified.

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

**Is it the G1? Confidence: medium-high, by elimination, not confirmed from the filing.**
- The filing itself says only "Humanoid robot", model "YUSHU008". I re-fetched the index page (https://fccid.io/2A5PEYUSHU008) asking specifically: none of "G1", "H1", "R3" or any marketing name appears on it.
- Elimination: grantee 2A5PE has exactly three humanoid filings; two are named (R1 = YUSHU010, H2 = YUSHU012). Unitree's board secretary is quoted by Digital Today (https://www.digitaltoday.co.kr/en/view/91186/unitree-survives-us-china-tech-robot-curbs-existing-six-models-can-still-be-sold) saying "humanoid robots G1, H2 and R1 and quadruped robots Go2, B2 and A2 all received FCC equipment approvals". That leaves YUSHU008 for the G1, and implies the H1 has no approval. This is a press report of a company statement, not a filing.
- The index page alone does not exclude the H1 (also on sale by March 2025); only the statement above and the blog below do.
- A secondary source, https://blog.robozaps.com/b/humanoid-robots-legal-in-us , lists G1 as "2A5PE-YUSHU008 (3 Mar 2025)" and says the grant "describes the device only as "Humanoid robot"" with the G1 identification resting on the user manual filed with the application. That is a blog's reading of the exhibit, not mine.
- A distributor page (globaldronehq.com G1 listing) was reported by search to cite the same ID; the page itself returned HTTP 429 three times, so unread.
- **To settle it: open the User Manual exhibit (URL below); its title page would confirm or refute G1.**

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

Reading (mine, an inference from the grant table plus exhibit titles): dual-band MIMO Wi-Fi with 20/40/80 MHz channels is clear. Exhibit titles "Test Report - BLE & Wi-Fi" and "Test Report - LoRa" show BLE and a LoRa radio were tested. Beyond that, which grant line is which protocol is **not determined**: the spread-spectrum line is a frequency-hopping 2.4 GHz transmitter (could be Bluetooth classic or the controller link; controller YUSHU007 holds a spread-spectrum grant too), and no sub-GHz band is granted, so the LoRa radio is presumably one of the 2.4 GHz lines. No chip or module maker is named on the index page.

**Withheld (confidential, metadata only, no file public):** Block Diagram (293.6 KB), Schematics (5.1 MB), Operational Description (856.5 KB), Software Security Description (503 KB). A "FCC Long-term Confidential Request" letter is on file. These are withheld permanently, not missing; a parts list or block diagram will not be obtainable from the FCC.

**Public exhibits, all BLOCKED to automated fetch (HTTP 403). A person needs to open these in a browser.** In priority order for component identification:

1. Internal Photos (5.6 MB), where chip and module markings would be visible: https://fccid.io/2A5PE-YUSHU008/Internal-Photos/Internal-Photos-8087907
2. User Manual (5 MB), would confirm or refute G1 identity; may name sensors, battery and charger: https://fccid.io/2A5PE-YUSHU008/User-Manual/User-Manual-8087916
3. Test Report - BLE & Wi-Fi Part 1 (5.6 MB), EUT description page usually names the radio chip/module, adapter and battery: https://fccid.io/2A5PE-YUSHU008/Test-Report/Test-Report-BLE-Wi-Fi-Part-1-8087889
4. Test Report - LoRa (2.3 MB): https://fccid.io/2A5PE-YUSHU008/Test-Report/Test-Report-LoRa-8087891
5. Test Report (4.8 MB): https://fccid.io/2A5PE-YUSHU008/Test-Report/Test-Report-8087910
6. 5G Wi-Fi Test Report Part 1 (5.5 MB): https://fccid.io/2A5PE-YUSHU008/Test-Report/5G-Wi-Fi-Test-Report-Part-1-8087865
7. Antenna Specification (1.4 MB), may name the antenna maker: https://fccid.io/2A5PE-YUSHU008/Test-Report/Antenna-Specification-8087893
8. Antenna Specification (275.4 KB): https://fccid.io/2A5PE-YUSHU008/Test-Report/Antenna-Specification-8087909
9. Test Setup Photos (1.1 MB), may show the charger/adapter label: https://fccid.io/2A5PE-YUSHU008/Test-Setup-Photos/Test-Setup-Photos-8087908
10. Label & Label Location: https://fccid.io/2A5PE-YUSHU008/Label/Label-Label-Location-8087912
11. External Photos: https://fccid.io/2A5PE-YUSHU008/External-Photos/External-Photos-8087906
12. DFS Report (2 MB): https://fccid.io/2A5PE-YUSHU008/Test-Report/DFS-Report-8087875
13. Attestation Letter (1.1 MB): https://fccid.io/2A5PE-YUSHU008/Attestation-Statements/Attestation-Letter-8087902

Also present, low value for parts: 5G Wi-Fi Test Report Parts 2-9 (ids 8087866 to 8087873), Test Report - BLE & Wi-Fi Part 2 (8087890), two more Test Setup Photos (8087860, 8087861), three RF Exposure files (8087899, 8087862, 8087911), 2.911 attestations (8087903, 8087904), US Agent letter (8087905), agent authorization (8087900), confidentiality request (8087901).

The FCC's own copy of any exhibit is at `https://apps.fcc.gov/eas/GetApplicationAttachment.html?id=<number>` using the trailing number above (URL pattern assumed; the one I tried, id=8087907, returned 403, so unverified).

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

**No giteki entry naming the plain G1 was shown.** Caveat: the "yushu" search showed 8 of 1,961 matches, so this is "not seen", not "does not exist". The detail page https://fccid.io/giteki/211-260506 returned 403. A person can search the MIC giteki database on www.tele.soumu.go.jp for applicant "YuShu" (I did not load any page on that host, so no verified URL).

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
