# Affiliate programs: what fits Kinepedia

Research for the owner, 2026-12-08. Nothing was signed up for, logged into or submitted. Every claim about a program is followed by the page it comes from and the date it was read. Anything not found on the program's own page is marked **unconfirmed**. Catalog counts are from the repo at commit `d6ba2d7`; other sessions are adding parts, so recount before acting.

A note on the quotes: most program pages were read by fetch agents whose quotes may differ slightly from the page's exact wording. Seeed, AliExpress, NVIDIA, RobStride and the regulator pages were read directly in a browser. Before quoting a figure publicly, open its page.

## Short answer

1. **Seeed Studio:** 3% base commission, 45-day cookie. It sells our two reBot arms, 6 Damiao and RobStride actuator listings, reSpeaker, and Jetson kits; NVIDIA lists Seeed as a Jetson partner. Join first.
2. **OpenELAB:** 5% commission, and it explicitly accepts robotics publishers. It already holds 20 of our 73 actuators (CubeMars, Damiao, MyActuator, RobStride, Steadywin, Feetech), more than any other store.
3. **Amazon Associates:** 2.5–4% commission, a 24-hour cookie, and the strictest terms. It covers parts only; no robots or actuators. Only one item is confirmed: NVIDIA lists amazon.com as a seller of the Jetson Orin Nano Super. Amazon pages couldn't be read for this research, so this rank depends on checking which of our parts Amazon sells. Apply only once the site has traffic, because Amazon closes accounts that make fewer than 3 sales in 180 days.
4. **Logitech (on Impact):** 4–10% commission, 30-day cookie. It covers only our 2 Logitech buy links, but joining Impact is free and it is the cheapest way to join a network.
5. **SparkFun / DFRobot:** small add-ons for Teensy, RPLIDAR and Jetson. SparkFun only pays on its own-brand products.

**Skip:** every robot maker, because none has a program. Also skip Waveshare (its terms ban sending traffic to other sellers, which a store-comparison page does), Robotics Center (referral needs a $4,800/yr membership) and Robots International (can't verify who it is).

**Robots earn nothing.** No robot maker or major robot reseller we cite runs an affiliate program. The money, if any, is on parts and actuators.

**What blocks applying:** the site must be live, with real content and some traffic. It also needs a disclosure page, a "paid link" label next to each affiliate button, and `rel="sponsored"` on those links.

---

## 1. What we link today (inventory)

How links are built today: robot and actuator pages build "Buy at …" and the listings table from `prices[]` plus `sources[p.source].url` (`src/lib/product.ts`: `storeLink`, `listings`). Robots and actuators have **no `links:`**. Part records use `links[]` with `kind: buy`. That gives two paths for tags (see §5).

### Robots: 65 records, 40 with prices

| Where a reader buys | Store (host) | Robot records |
|---|---|---|
| Maker's own store | shop.unitree.com / unitree.com | 6 (R1, R1-A-D, G1, G1+, H2, H2-X) |
| | store.agibot.com | 2 |
| | neura-robotics.com | 2 |
| | store.hightorque.cn, 1x.tech, realbotix.com, robotis.us, huggingface.co (Reachy 2) | 1 each |
| | seeedstudio.com (Seeed's own reBot arms) | 2 |
| Reseller | aifitlab.com | 10 robots (NOETIX, EngineAI, MagicLab, ROBOTERA, Galbot, DEEP Robotics) |
| | generationrobots.com | 4 (Booster K1, T2; ROBOTIS OMX-AI, OpenManipulator-X) |
| | knoxlabs.com | 2 (LimX) |
| | roboticscenter.ai | 2 (I2RT YAM, TRLC-DK1) |
| | robotlab.com, top3dshop.com, stemfinity.com, maverickdrone.com | 1 each |
| Press only (no store) | prnewswire.com, tech.ifeng.com, roboticstomorrow.com | 3 |

Prices run from €444 (ROBOTIS OMX-AI) to about $206,000; most are $4,000–$100,000.

### Actuators: 73 records, 55 with prices

| Where a reader buys | Store | Listings (records) |
|---|---|---|
| Maker's own store | store.westwoodrobotics.io | 8 |
| | robstride.com | 7 |
| | shop.hebi.us | 6 |
| | cubemars.com / store.cubemars.com | 5 / 4 |
| | shop.unitree.com | 5 |
| | myactuator.us | 4 |
| | robotis.us, en.robotis.com, e-shop.robotis.co.jp | 4 each |
| | mjbots.com | 1 |
| Reseller | openelab.io + openelab.com | 20 distinct actuators (CubeMars 4, Damiao 4, MyActuator 5, RobStride 4, Steadywin 2, Feetech 1) |
| | aifitlab.com | 10 (Damiao, Encos, MyActuator) |
| | roboticscenter.ai | 9 |
| | store.foxtech.com | 6 |
| | seeedstudio.com | 6 (Damiao 2, RobStride 4) |
| | switch-science.com | 5 |
| | ozrobotics.com, generationrobots.com, pakronics.com.au | 4 each |
| | robosavvy.co.uk | 2 |
| | robotshop.com | 1 |

USD listings (92) run from $23.90 (ROBOTIS XL330) to $4,200 (Westwood Kodiak Bear); median $368, middle half $186–$780.

### Parts: 200 records, 64 named chips and sensors

Of the 200: 35 chips, 60 sensors, 18 models and 87 software. Only the 64 chips and sensors with a named maker can be bought. Generic entries ("imu", "lidar"), models and software can't.

There are only **13 `kind: buy` links**, all to makers' own stores and none marked `reseller: true`:

| Store | Parts |
|---|---|
| shop.luxonis.com | 3 (OAK-FFC-4P, OAK-1-W, OAK-FFC-ToF-33D) |
| store.realsenseai.com | 3 (D405, D435, D435i) |
| stereolabs.com | 2 (ZED Mini, ZED X) |
| logitech.com | 2 (C920, C922x) |
| robotis.us | 2 (OpenCR, OpenRB-150) |
| shop.unitree.com | 1 (L2) |

Parts readers would buy at a distributor or marketplace, but which have no buy link today: 7 NVIDIA Jetson records, Teensy 4.1, Arduino Nano 33 BLE, Coral, RPLIDAR S2, Livox Mid-360/360S, Orbbec Gemini/Astra, Hesai JT128, reSpeaker ×2, Arducam ×2, Intel NUC ×3.

---

## 2. Programs, from their own pages

### 2a. Makers that sell direct: none have a program

Checked for a footer or page offering an affiliate, referral or ambassador program. A distributor or reseller program is not an affiliate program; where one exists, it is noted.

| Maker | Affiliate program? | Evidence (read 2026-12-08) |
|---|---|---|
| Unitree | No | `shop.unitree.com/pages/affiliate` is 404; the footer has only ["Become A Distributor"](https://shop.unitree.com/pages/become-a-distributor). A third-party directory lists a Sovrn listing with no terms: unconfirmed. |
| ROBOTIS | No (closed) | Its old program pages are 404: [robotis.us/robotis-affiliate-program/](https://robotis.us/robotis-affiliate-program/) and robotis.us/pages.php?pageid=26. The 8%/ShareASale figure seen in search results is unconfirmed; the program appears closed. [Power User program](https://www.robotis.us/pages/power-user-program) is co-promotion, not commission. |
| Trossen Robotics | No | Footer; [distributors](https://www.trossenrobotics.com/distributors) page only. |
| Pollen Robotics / Hugging Face | No | pollen-robotics.com and store footers. |
| AGIBOT | No | store.agibot.com footer. |
| Booster Robotics | No | booster.tech footer. There is a [partnership](https://www.booster.tech/partnership?target=en) page for resellers ("Tiered discount programs and territory protection"). booster.io's affiliate program belongs to a different company. |
| HighTorque | No | store and site footers. |
| HEBI Robotics | No | shop.hebi.us, hebirobotics.com. |
| Westwood Robotics | No | store support menu, site footer. |
| mjbots | No | footer. |
| CubeMars | No | store footer. [Cooperation](https://store.cubemars.com/pages/cooperation) is an email inquiry page for distribution or sponsorship. |
| Damiao | No | mdmbot.com nav and footer. |
| RobStride | No | [robstride.com](https://www.robstride.com/) nav (read in browser). It links to its own [AliExpress store](https://www.aliexpress.com/store/1103506059). |
| MyActuator | No | myactuator.us, myactuator.com footers. |
| Feetech | No | feetechrc.com. |
| Steadywin | No | No official store site found; sold through resellers. |
| Luxonis | No | shop.luxonis.com footer. [Distributors](https://luxonis.com/distributors): "We sell and ship worldwide directly from our shop." |
| Stereolabs | No | store footer. The [partners](https://www.stereolabs.com/solutions/partners) page lists technology partners. |
| RealSense | No | store.realsenseai.com footer. |
| Orbbec | No | store.orbbec.com footer. Orbbec says it sells via DigiKey (from a news post seen in search, not opened: unconfirmed). |
| Livox | No | livoxtech.com. It has a "Become a Dealer" form. |
| Slamtec | No | [slamtec.com/en/home/buy](https://www.slamtec.com/en/home/buy): contact sales, an Alibaba storefront and reseller logos (RobotShop among them). |
| Arduino | No | store.arduino.cc footer. The [Ambassador Program](https://www.arduino.cc/ambassador-program) is a creator program that mentions "paid opportunities", with no commission terms. |
| Raspberry Pi | No | Sells through [Approved Resellers](https://www.raspberrypi.com/resellers/): "We recommend purchasing Raspberry Pi products from our Approved Resellers". It says nothing about affiliates. |
| PJRC (Teensy) | No | pjrc.com. |
| NVIDIA (Jetson) | No | The old affiliate URL now leads to the NVIDIA Partner Network (B2B). The [Orin Nano Super devkit page](https://marketplace.nvidia.com/en-us/enterprise/robotics-edge/jetson-orin-nano-super-developer-kit) ($399) lists these "Buy From Partners": **amazon.com, arrow.com, seeedstudio.com, sparkfun.com, us.rs-online.com**. Its marketplace filter lists **Arrow** as a distributor (read in browser). |
| **Logitech** | **Yes** | See 2b. |

### 2b. Programs that exist

All read 2026-12-08. "—" means the page doesn't say: unconfirmed.

| Program | Network | Commission | Cookie | Who may join / approval | Payout | Deep links | Terms that matter to us |
|---|---|---|---|---|---|---|---|
| **Seeed Studio** · [program](https://www.seeedstudio.com/blog/affiliate-program/) · [terms](https://www.seeedstudio.com/amasty-affiliate-conditions) | own (Seeed account) | "A 3% commission rate applies to all eligible products and will not decrease". The AI robotics campaign is "3-10% commission on every sale". | "45-day cookie tracking" | Join via account settings. Terms (effective Nov 29 2024) leave approval to Seeed. | "The minimum withdrawal amount is $50". PayPal, paid quarterly, invoice required. | — ("tracking link" from a dashboard) | "No PPC advertising bidding"; personal purchases are reviewed; returns are deducted. |
| **OpenELAB** · [program](https://openelab.io/pages/affiliate-program) | UpPromote | "5% Commission on qualified referred sales" | — | "Creators, bloggers, reviewers, educators … publishers, and websites with audiences related to maker electronics… robotics". "Applications are reviewed". | — (after order review) | — | No "unapproved brand keyword ads"; no "coupon-site submissions without written approval"; no "unauthorized official representation". |
| **OzRobotics** · [program](https://ozrobotics.com/affiliate-program/) · [agreement](https://ozrobotics.com/policies-for-affiliates/affiliate-agreement/) · [FAQ](https://ozrobotics.com/faqs-for-affiliates/) | in-house | "5% commission on each successful sale" ("a new product" per the terms) | "stored for a generous 30 days" | Open to anyone, but the FAQ says "invite-only" and "limited to a select number". | PayPal, USD. Minimum is $10 (program page) vs "$15.00" (terms): conflicting. | Yes: "copy any product URL … paste it" | No URL shorteners, no UTM tags, no coupon sites, refund clawback, accounts deleted after inactivity (7 vs 30 days: conflicting). |
| **Amazon Associates (US)** · [home](https://affiliate-program.amazon.com/) · [fee table](https://affiliate-program.amazon.com/help/node/topic/GRXPHT8U84RAYDXZ) · [agreement](https://affiliate-program.amazon.com/help/operating/agreement) · [policies](https://affiliate-program.amazon.com/help/operating/policies) | own | "PC, PC Components" 2.50%; "Business & Industrial Supplies" 3.00%; "Tools" 3.00%; "Toys" 3.00%; "All Other Categories" 4.00%. Which rate our items fall under is unconfirmed. | 24 h ("24 hours elapse from that click"); items added to the cart count if bought within 89 days | "qualifying website", content "recent (generally within the last 60 days)", about "10 posts", publicly available. Needs "at least three [sales] within the first 180 days". A rejection can't be reassessed ([eligibility](https://affiliate-program.amazon.com/help/node/topic/G8TW5AE9XL2VX9VM)). | Held until a minimum; the fetch read $10 for direct deposit or gift card (paraphrase: unconfirmed). Paid "approximately 60 days after the end of the month". | Yes, to "the relevant page of an Amazon Site", using the "tagged" link formats | Required: "As an Amazon Associate I earn from qualifying purchases." Prices may be shown only from Creators API/PA-API, with a date/time stamp and the line "Product prices and availability are accurate as of the date/time indicated and are subject to change"; data cached ≤24 h, images never cached. No offline promotion. No shorteners or cloaking. No incentives. |
| **Logitech** · [program](https://www.logitech.com/en-us/affiliates) | Impact | "4 - 10% Standard Commission*" | "30 Day Cookie" | "Once accepted" (approval required) | — | — ("banners and text links") | Full terms are inside Impact (unconfirmed). |
| **SparkFun** · [program](https://www.sparkfun.com/affiliate-program) · [conditions](https://www.sparkfun.com/affiliate-conditions) | own | "10% commission on eligible SparkFun Original products" only. Third-party kits such as Jetson or Teensy probably don't pay (unconfirmed). | — | "creators, educators, makers, engineers … who produce original content". Approval by SparkFun. | "The minimum payout amount is $10", via PayPal | — | No coupon sites, no self-referral, no bidding on brand terms. |
| **DFRobot** · [program](https://www.dfrobot.com/affiliates) | own | "3%" rising to 6% at $5,000 and 8% at $10,000 cumulative | — | "You don't even need a website!" | $50 minimum, PayPal or store credit (paraphrase) | — | Paid ads need permission. Sells RPLIDAR A1/A2 and Jetson. |
| **Waveshare** · [program](https://www.waveshare.com/join_affiliate.html) | own | "2% commission" | "At least 72 hours" / browser session | YouTube/GitHub/Reddit/Discord creators | "US$5", PayPal | — | **Bans "Promoting or directing traffic to specific third-party sellers of Waveshare® products"**, which conflicts with our listings tables. |
| **AliExpress Portals** · [portal](https://portals.aliexpress.com/) | own | "Up to 9% basic commission rate" | — | "Anyone who has an online presence … with an amount of traffic". "200+ supported countries". Needs an AliExpress account. Content/blog and price-comparison sites are named as welcome (read in browser). | — | Tracking links per product (deep links implied: unconfirmed) | Terms are behind sign-in. |
| **Knoxlabs** · [program](https://www.knoxlabs.com/pages/affiliate-program) | — | "commissions on referred sales" (no rate) | — | VR influencers; reviewed | — | — | Aimed at VR, not robotics. |
| **Robotics Center** · [alliance](https://alliance.roboticscenter.ai/) | member portal | "5–15% of contract value" | n/a | Gold Partner tier "For integrators, VARs, and distributors", "$4,800/yr" | "Paid monthly, no minimums" | n/a | A paid B2B referral scheme, not for a publisher. |
| **Robots International** · [program](https://www.robotsinternational.com/Affiliates.htm) | — | "2–5% commission on the product subtotal" | "90-day cookie window" | "Free to join" | "Monthly payouts, no minimum", bank transfer | — | Sells Unitree, but has no street address and claims no dealer status. **Not recommended.** |
| **Scan (UK)** · [program](https://www.scan.co.uk/affiliate-program) | Awin | "1% commission rate" | — | Awin publisher; Scan reviews. Content "relates to computing products". | ~60 days | — | Sells Unitree in the UK ([brand page](https://scan.co.uk/shop-by-brand/unitree)). Too low to bother. |

### 2c. Resellers with no program found

Checked footers and searched each site (2026-12-08). Dealer claims are quoted from each store's own homepage:

| Store | Program | Dealer status, on its own page |
|---|---|---|
| AIFitLab | none (`/pages/affiliate` 404) | logo strip "Official Strategic Partners" (Unitree, DAMIAO); no wording: unconfirmed |
| Generation Robots | none | "amongst the few Boston Dynamics' official partners"; "exclusive distributor of the Dynamixel range … (France)"; carries Booster |
| RoboSavvy | none | "Unitree Authorised Partner"; "First UK Unitree distributor" |
| Switch Science | none | certified Raspberry Pi reseller |
| RobotLAB | none | "Authorized partner for the world's leading service-robot makers" |
| Foxtech, Pakronics, Top3DShop, Stemfinity, Maverick Drone | none | unconfirmed |
| DigiKey, Adafruit | none (footers read) | — |
| Arrow | none: no affiliate link on its homepage or footer (read in browser) | NVIDIA's listed Jetson distributor |
| Mouser | none found in search; its homepage is behind a bot check (DataDome) in the browser too | — |
| Robostore (robostore.com) | none found | calls itself the official US Unitree distributor (search snippet only: unconfirmed). Sells Livox Mid-360. |
| Micro Center | none: no affiliate link among its 41 footer links (homepage read in browser). A forum reply says it has none (search snippet only). | — |

**Unconfirmed, couldn't read the program's own page:**
- **RobotShop:** 403, and a Cloudflare bot check in the browser, which we did not try to get past.
- **B&H:** own page 403, and a Cloudflare bot check in the browser too. Third-party sites say it runs on Impact.
- **PartnerStack:** refused the connection, and the browser was denied the site. It is a software-referral network, so it doesn't matter for hardware.

### 2d. Networks

| Network | Join | Requirements | Payout | Source (read 2026-12-08) |
|---|---|---|---|---|
| Impact | "free" | Verifies site ownership; no traffic minimum stated; whether the site must be live is unconfirmed | "minimum supported threshold is $10 USD"; ACH free; PayPal 2% fee (up to $20) | [affiliate partners](https://impact.com/partners/affiliate-partners/), [withdrawals help](https://help.impact.com/partner/what-would-you-like-to-learn-about/platform-features/finance/payments-withdrawals-and-balance/payout-setup/withdraw-funds-to-your-bank-account.md) |
| CJ | "free" | "You will need an active website to submit your application" | direct deposit or Payoneer, "two monthly payouts"; threshold unconfirmed | [support](https://www.cj.com/support), [publisher](https://www.cj.com/publisher) |
| Awin (ShareASale is closed and merged in) | "$1 deposit", refunded | "18 years or older", an active site; approval at Awin's "sole discretion" | ACH/SEPA/wire, paid on the 1st and 15th; threshold unconfirmed | [FAQ](https://www.awin.com/us/faqs), [publishers](https://www.awin.com/us/publishers) |
| Rakuten | "free of charge" | 18+ or a legal entity; site requirements unconfirmed | Inactive-account fee is the lesser of 50 currency units or 10% of the balance; threshold unconfirmed | [membership agreement](https://rakutenadvertising.com/legal-notices/publisher-membership-agreement/) |

Only Impact matters to us today, because Logitech runs on it. None of our robotics stores runs on CJ, Awin or Rakuten.

---

## 3. Fit

Coverage counts are exact repo matches (stores already cited in our records) at `d6ba2d7`. "Could add" means the store sells the item according to a page seen during this research, but we don't link it yet.

| Program | Robots covered | Actuators covered | Parts covered | Reader fit | Neutrality risk |
|---|---|---|---|---|---|
| Seeed | 2 (reBot B601-DM, -RS) | 6 | reSpeaker ×2 (maker). Could add: Jetson (NVIDIA-listed partner) | Good: engineers, ships worldwide | Low. Seeed is also a maker we list, so the disclosure must make clear we're paid by the store, not ranking it. |
| OpenELAB | 0 | 20 | 0 | Good for actuator buyers, especially in the EU (prices in EUR) | Low. Already our most-cited actuator reseller. |
| OzRobotics | 0 | 4 (CubeMars) | 0 | Medium | Low. Invite-only and conflicting terms make it a "maybe later". |
| Amazon | 0 | 0 | Could add: Jetson Orin Nano Super (NVIDIA lists amazon.com). Webcams, D4xx and others not checked: Amazon pages weren't indexed in search. | Fine for small parts; poor for anything from China sold direct | Medium: its price-display rules would push us to show Amazon prices via its API, separately from our sourced prices. Don't. |
| Logitech | 0 | 0 | 2 buy links (C920, C922x); C905 is old | Fine | Low |
| SparkFun | 0 | 0 | Teensy 4.1, Jetson kits (would they pay commission? unconfirmed: probably not, since only SparkFun Originals do) | Good | Low, but earns ~0 on our items |
| DFRobot | 0 | 0 | Could add: RPLIDAR (A1/A2 only; we list S2), Jetson | Medium | Low |
| AliExpress | 0 | 0 (RobStride's own AliExpress store; Damiao and Feetech likely, unchecked) | Feetech, generic sensors | Real fit for China-direct makers | Medium-high: many sellers per item, and the counterfeit/grey-market risk is a credibility problem for a reference site. Maker-owned stores only, if at all. |
| Waveshare | — | — | — | — | **Incompatible**: its terms ban sending traffic to other sellers. |

**Robots: no program covers them.** The robot resellers with programs (Robotics Center's paid membership, Robots International, Scan at 1%) are unfit for reasons given above. Robot pages should keep clean maker links.

---

## 4. Recommendation

### Join, in this order

1. **Seeed Studio:** covers the most catalog of any program (arms, actuators, mics, Jetson), has a 45-day cookie, and no network is needed. It takes a Seeed account; ask Seeed whether the 3% base applies to third-party items (Damiao, RobStride, Jetson).
2. **OpenELAB:** 20 actuators at 5%, and its page names robotics publishers and websites. Ask about cookie length and payout method before applying, since the page doesn't say.
3. **Logitech via Impact:** small, but it sets up an Impact account. B&H (unconfirmed) and others run on Impact too.
4. **Amazon Associates:** later, and only once traffic is steady (3 sales in 180 days or the account closes). Use it only for parts we link that Amazon actually sells (check each item). Never show Amazon prices; link only.
5. **DFRobot / SparkFun:** optional, low yield.

Skip: all robot makers (no programs), Waveshare (terms conflict), Robotics Center (paid membership), Robots International (unverifiable), Knoxlabs (VR influencers), Scan (1%), PartnerStack/CJ/Awin/Rakuten (no relevant merchants).

### Proposed approved reseller list (`reseller: true`)

Whether a store is approved shouldn't depend on whether it pays us. The criteria: a robotics or electronics store that sells the exact item, and is either authorised by the maker (on the maker's or the store's own page) or listed by the maker as a partner.

| Store | Why | Pays us? |
|---|---|---|
| Seeed Studio | NVIDIA-listed Jetson partner; maker of reBot/reSpeaker | yes, 3% |
| OpenELAB | already our main actuator reseller | yes, 5% |
| Generation Robots | Boston Dynamics official partner, exclusive Dynamixel distributor (France); carries Booster | no |
| RoboSavvy | "Unitree Authorised Partner" (UK) | no |
| Arrow | NVIDIA's listed Jetson distributor | no |
| SparkFun | NVIDIA-listed Jetson partner | barely |
| Amazon | NVIDIA-listed Jetson partner; parts only | yes, 2.5–4% |
| RobotShop | on Slamtec's buy page | unconfirmed |
| DigiKey | Orbbec distributor (unconfirmed, from Orbbec news in search) | no |

Not yet: AIFitLab, Foxtech, Top3DShop, Stemfinity and Maverick Drone, until their own pages state dealer status. We can keep citing their prices as sources; the question is only whether to give them a buy button.

### What must be true before applying

- **Site live**, with real pages. CJ requires "an active website". Amazon wants recent content, ~10 posts and public access. Programs review sites by hand.
- **A disclosure page** (for example `/about/affiliates`) saying which stores pay us, at what rate, and that payment never changes which facts, prices or listings are shown or their order. Link it from the footer and from each buy panel.
- **Per-link disclosure** right next to each affiliate button, not only in the footer: "paid link", or "we earn a commission if you buy through this link". For Amazon pages, add Amazon's exact sentence.
- **`rel="sponsored"`** on every affiliate link (`rel="sponsored noopener"`). Google: "Mark links that are advertisements or paid placements (commonly called paid links) with the sponsored value." ([Google Search Central](https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links), read 2026-12-08)
- **Sorting stays the same.** Listings already sort by stock, currency and then price (`listings` in `src/lib/product.ts`). Affiliate status must never enter that sort or decide which store gets the big button.

**FTC (US).** The FTC's Endorsement Guides FAQ says an affiliate site "should disclose your relationship to the retailer clearly and conspicuously on your site", and suggests wording like "I get commissions for purchases made through links in this post." It warns that "a 'buy now' button would not be adequate" and that "affiliate link" alone may not be understood. It says "'Paid link' right next to an affiliate link should be an adequate disclosure", and that "the closer the disclosure is to your recommendation, the better." ([FTC, "FTC's Endorsement Guides: What People Are Asking"](https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking), read 2026-12-08; the Guides themselves are [16 CFR Part 255](https://www.ecfr.gov/current/title-16/chapter-I/subchapter-B/part-255).) In practice: a "paid link" label beside every affiliate "Buy at X" button, plus the disclosure page.

**EU.** The Commission's guidance on the Unfair Commercial Practices Directive says "According to Article 7(2) all commercial communications must be clearly indicated as such, unless already apparent from the context." It counts "percentage from affiliate links" as consideration that makes content commercial. Annex I No 11 bans editorial content paid for by a trader "without making that clear". For anything search-like, Annex I No 11a bans "Providing search results … without clearly disclosing any paid advertisement or payment specifically for achieving higher ranking." ([Commission Notice 2021/C 526/01](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:52021XC1229(05)), read 2026-12-08.) In practice: the same per-link label works in the EU. Our search and compare tables must never rank by commission, and if they ever do, that must be disclosed.

### Earnings (estimates only)

Per-sale arithmetic from the stated rates. This is not a forecast; we have no traffic data.

| Page type | Example | Sale × rate | Per sale |
|---|---|---|---|
| Robot | Unitree G1, $13,500, shop.unitree.com | no program | $0 |
| Robot (Seeed arm) | reBot B601-RS, $1,799 | × 3% | ~$54 |
| Actuator (OpenELAB) | CubeMars AK80-9, €612 | × 5% | ~€31 |
| Actuator (Seeed) | RobStride RS03, $225 | × 3% | ~$7 |
| Servo (OpenELAB) | Feetech STS3215, €26 (×6 for an arm) | × 5% | ~€1.30 each |
| Part (Amazon) | Jetson Orin Nano Super, $399 list at NVIDIA | × 2.5–4% (category unconfirmed) | ~$10–16, and only if bought within 24 h |
| Part (Logitech) | C920 | × 4–10% | a few dollars |

The realistic picture: actuator pages and the cheaper arm and part pages might earn something; robot pages, which are most of the catalog's attention, earn nothing. Expect pocket change at small traffic. If the goal is revenue, affiliate links alone won't get there; their main value is that the "Buy" button is a service to readers anyway.

---

## 5. Implementation note (built 2026-12-08, map still empty)

Built as described below, in `src/lib/affiliate.ts` (`AFFILIATES`, `affiliateLink`, `storeRel`), with the disclosure page at `/about/affiliate-links/` (`src/pages/about/affiliate-links.astro`). That page lists stores straight from `AFFILIATES`, so it can't disagree with the links. The map is TypeScript, not YAML. Until a program approves us it is empty, and no link on the site is tagged. Original plan:

Keep records clean and add tags at build time:

- A small file, say `data/affiliates.yaml`, maps store host → `{ program, param | template, disclose: true }`. For example `seeedstudio.com: { param: "<seeed tracking param>" }` and `openelab.io: { template: "<UpPromote link pattern>" }`. Exact formats come from each dashboard after approval.
- One function `affiliateHref(url)` returns `{ href, sponsored }`. It applies the mapping when the host matches and otherwise returns the URL untouched.
- Call it in the **two places links are built**:
  - for robots and actuators: `shopHref` / `storeLink` / `listings` in `src/lib/product.ts`, which derive store URLs from `prices[].source`;
  - for parts: `kind: buy` entries in `links[]` (`src/pages/[parts]/[slug].astro`).
- When `sponsored` is true, render `rel="sponsored noopener"` and the "paid link" label, linking to the disclosure page.
- Source URLs in `sources:` stay clean, and so do the data, the CC BY-SA exports and the JSON downloads. Only the outgoing button changes. Sort order never reads the mapping.

## Follow-ups found (not fixed here)

- **Mislabelled store buttons: fixed 2026-12-08.** Reseller sources were retyped `reseller`, and `storeLink` now requires the link to be on one of the maker's own sites (from `data/vendors`). 18 wrong buttons are gone, and no real maker-store button changed. What was wrong (checked in `dist/`): Several reseller sources are typed `type: vendor`: aifitlab.com, generationrobots.com, knoxlabs.com, top3dshop.com, robotlab.com and maverickdrone.com. `storeLink` therefore labels them "Buy at the ‹maker› store":
  - "Buy at the NOETIX store" → aifitlab.com
  - "Buy at the Booster store" → generationrobots.com
  - "Buy at the LimX Dynamics store" → knoxlabs.com
  - "Buy at the Unitree store" (H1) → top3dshop.com

  Worse, three press-article sources typed `vendor` also get a store button:
  - "Buy at the Kepler store" → a prnewswire.com release
  - "Buy at the Pollen store" (Reachy 2) → a huggingface.co blog post
  - "Buy at the Rainbow store" → a roboticstomorrow.com article These sources should be typed as resellers (or `storeLink` should check that the host is the maker's), so the button text is true. This matters before any affiliate tags go on.
- **Reseller flag on robots and actuators: done 2026-12-08.** The flag was already in the data (`sources[].type: reseller`); now each "Where to buy" row says whose it is: maker store (80), reseller (110) or announced price (4, a maker's press release or blog post, not a store). The label never enters the sort (`listings` in `src/lib/product.ts`).
