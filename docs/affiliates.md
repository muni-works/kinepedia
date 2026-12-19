# Affiliate programs: what fits Kinepedia

Research for the owner. First pass 2026-12-08; inventory, link formats and the stores it never checked redone 2026-12-10, after launch. Nothing was signed up for, logged into or submitted, and no bot check was got past. Claims about a program cite the page they come from; anything not on the program's own page (or its platform's public help docs) is marked **unconfirmed**, and a link format no public page shows is marked **confirm in dashboard**. Most pages were read by fetch agents, whose quotes may differ slightly from the page: open the page before quoting a figure publicly.

## Short answer

1. **OpenELAB** (UpPromote, 5%, `?sca_ref=`): 23 of our products, almost all actuators, and the most links of any store that has a program. Its page invites robotics sites. **Join first.**
2. **Seeed Studio** (in-house, 3%, 45-day cookie): 14 products (reBot arms, Damiao and RobStride actuators, reSpeaker, Jetson kits). Join second; the link parameter is only in the dashboard.
3. **Knoxlabs** (GoAffPro, `?ref=`, 7-day cookie): 7 products, $209k listed (LimX robots, hands). The program is pitched at VR influencers and publishes no rate: apply and ask.
4. **Amazon Associates**: we link nothing on Amazon today. Only worth it if parts pages start linking Amazon listings, and its price rules mean **link only, never an Amazon price** (§5).
5. **Small ones:** Logitech via Impact (2 parts), DFRobot and SparkFun (1 part each, SparkFun only pays on its own products), OzRobotics (invite-only, 5 products), WowRobo (UpPromote is installed but has no public sign-up page: ask the store).

**The biggest stores have no program.** AIFitLab, the #1 store by far (38 products, $928k listed), roboticscenter.ai (#2; its referral scheme is a $4,800/yr B2B membership), Top3DShop (its Affiliatly program is closed), Maverick Drone, Neura, Stemfinity, Unitree, Generation Robots, RBTX and AGIBOT have none. RobotShop's program (FlexOffers) is no longer offered. For the top three, the only route is to **email and ask** (checklist below).

**Skip:** Waveshare (its terms ban sending traffic to other sellers, which a store-comparison list does), Robotics Center's paid membership, Robots International (unverifiable), Scan (1%), Mouser, Digi-Key, Adafruit and Pololu (no programs).

**What's built:** `src/lib/affiliate.ts` now lists every program above with its link format and an **empty ID**. Nothing on the site changes until an ID is pasted in: the build with empty IDs is byte-identical to main's (all 745 pages, `diff -rq`). With an ID filled in, that store's buy links get the tag, `rel="sponsored noopener"`, the "affiliate" label, and a row on `/about/affiliate-links/` (checked with dummy IDs for each link format).

---

## 1. What we link to for buying (inventory, 2026-12-10)

Counted from every `prices[]` entry in `data/**` (robots, actuators, hands, teleop; the source's URL host) plus every `kind: buy` link on parts, at commit `41e0974`. Hosts of one store are grouped before counting, so a product on two of them counts once. "Not checked" in the table means the store wasn't looked at for a program. **Listed value** adds, for each product, the lowest price that store lists, converted to USD at rough rates (EUR 1.08, GBP 1.27, JPY 0.0067, CNY 0.14, AUD 0.66, CAD 0.73); parts buy links carry no price. **Links** counts every link to that store's hosts in the built pages (`dist/`, 745 pages, all link kinds, so a maker's docs links count too); it is a rough measure of exposure. Press releases and blog posts that quote a price (prnewswire, roboticstomorrow, a Hugging Face post, a GitHub page, ifeng, MacStories) are left out: they aren't stores.

58 stores in all, $2.96M listed. Six-figure robots dominate the value column, so read it with the product count.

| # | Store (hosts) | Products | Listed value | Links | Kind | Program |
|---|---|---|---|---|---|---|
| 1 | aifitlab.com | 38 | $927,913 | 130 | reseller (robots, actuators, hands) | **none found** |
| 2 | roboticscenter.ai | 23 | $221,642 | 61 | reseller | B2B referral, $4,800/yr membership: no |
| 3 | knoxlabs.com | 7 | $208,510 | 24 | reseller (LimX, hands) | **yes: GoAffPro** |
| 4 | top3dshop.com | 2 | $171,805 | 5 | reseller | Affiliatly, **closed** |
| 5 | openelab.io, openelab.com | 23 | $141,352 | 88 | reseller (actuators) | **yes: UpPromote, 5%** |
| 6 | maverickdrone.com | 2 | $138,600 | 7 | reseller | none found |
| 7 | neura-robotics.com | 2 | $127,439 | 17 | maker | none |
| 8 | stemfinity.com | 1 | $112,388 | 2 | reseller | none found |
| 9 | shop.unitree.com, unitree.com | 15 | $101,098 | 115 | maker | none (distributors only) |
| 10 | generationrobots.com | 14 | $97,896 | 38 | reseller | none found |
| 11 | rbtx.de | 1 | $96,309 | 3 | reseller (igus) | none (an old Webgains listing is closed) |
| 12 | scan.co.uk | 2 | $89,306 | 5 | reseller | Awin, 1%: skip |
| 13 | store.agibot.com | 4 | $77,458 | 15 | maker | none found |
| 14 | shop.dexmate.com | 1 | $75,000 | 3 | maker | none found |
| 15 | realbotix.com | 1 | $59,950 | 13 | maker | none |
| 16 | canadasatellite.ca | 1 | $36,554 | 3 | reseller | none found |
| 17 | robotis.us, en.robotis.com, e-shop.robotis.co.jp | 16 | $28,108 | 65 | maker | old 8% ShareASale program, pages now 404: dormant |
| 18 | robostore.com | 1 | $25,000 | 2 | reseller | none found |
| 19 | unchainedrobotics.de | 2 | $21,546 | 6 | reseller | none found |
| 20 | robosavvy.co.uk | 5 | $21,205 | 12 | reseller | none found |
| 21 | inspire-robots.store | 1 | $20,600 | 5 | maker (hands) | not checked |
| 22 | shop.hebi.us | 6 | $20,000 | 18 | maker | none |
| 23 | 1x.tech | 1 | $20,000 | 12 | maker | not checked |
| 24 | usrobotstore.com | 1 | $19,500 | 3 | reseller | not checked |
| 25 | mybotshop.de | 2 | $18,733 | 4 | reseller | reseller scheme only |
| 26 | robotlab.com | 1 | $16,990 | 3 | reseller | none found |
| 27 | store.westwoodrobotics.io | 8 | $10,474 | 24 | maker | none |
| 28 | senseglove.com | 1 | $7,299 | 5 | maker (teleop) | not checked |
| 29 | shop.wowrobo.com | 3 | $7,018 | 15 | reseller (SO-101 kits) | UpPromote installed, no public sign-up |
| 30 | kingbarcode.com | 2 | $6,310 | 6 | reseller | not checked |
| 31 | seeedstudio.com | 14 | $4,472 | 54 | maker + reseller | **yes: in-house, 3%** |
| 32 | apple.com | 1 | $3,499 | 5 | maker (Vision Pro) | not checked |
| 33 | ufactory.cc | 1 | $2,999 | 12 | maker | not checked |
| 34 | cubemars.com, store.cubemars.com | 6 | $2,883 | 43 | maker | none |
| 35 | myactuator.us | 4 | $2,781 | 12 | maker | none |
| 36 | ozrobotics.com | 5 | $2,726 | 10 | reseller | yes, invite-only, 5% |

The rest each list under $3,000: switch-science.com, store.foxtech.com, robstride.com, pakronics.com.au, mjbots.com (none has a program), global.agilex.ai (none), and one-off makers (Rokoko, Vention, StretchSense, MangDang, Petoi; not checked), plus parts buy links with no price: shop.luxonis.com 3, store.realsenseai.com 3, estore.st.com 3, stereolabs.com 2, logitech.com 2 (**Impact program**), uctronics.com 2, lcsc.com 2, sparkfun.com 1 (**program**, own products only), dfrobot.com 1 (**program**), robotshop.com (closed). We link nothing on Amazon, AliExpress, Waveshare, Pololu, Adafruit, Mouser or Digi-Key.

To redo the count: the script is short (walk `data/**/*.yaml`, take `sources[p.source].url` for each `prices[]` entry and each `links[]` entry with `kind: buy`, group by host).

## 2. Programs for the stores we link (2026-12-10)

| Store | Network | Commission | Cookie | Link format | Deep links | Approval | Watch out for |
|---|---|---|---|---|---|---|---|
| **OpenELAB** · [program](https://openelab.io/pages/affiliate-program) | UpPromote (sign-up on af.uppromote.com) | "5%" "on qualified referred sales" | not stated | `?sca_ref=<code>` on any store URL. UpPromote's docs: links are "your store URL with our tracking parameters"; example `/?sca_ref=2790269.CxNjAMzvhi` ([docs](https://docs.uppromote.com/settings/affiliate-link-settings/default-affiliate-link), [custom links](https://docs.uppromote.com/settings/affiliate-link-settings/custom-link)). Confirm in dashboard. | yes, any URL on the store | "Applications are reviewed by the OpenELAB team" | no "unapproved brand keyword ads"; coupon sites need written approval |
| **Seeed Studio** · [terms](https://www.seeedstudio.com/amasty-affiliate-conditions) | in-house (Amasty affiliate extension) | 3% base (2026-12-08 read) | 45 days (2026-12-08 read) | **confirm in dashboard**: Amasty lets each store name its own URL parameter (Amasty's guide, search snippet: "used in URLs such as: ?c=123") | not stated | at Seeed's discretion | PayPal quarterly, $50 minimum; no PPC bidding |
| **Knoxlabs** · [page](https://www.knoxlabs.com/pages/affiliate-program) (redirects to its VR influencers hub) | GoAffPro (portal theknox.goaffpro.com) | not published | 7 days, last touch (store's live GoAffPro config: `"cookie_duration":604800`, `"first_touch_or_last":"last_touch"`) | `?ref=<code>` on any store URL (config: `"autolink_ref_parameter":"ref"`; GoAffPro [docs](https://docs.goaffpro.com/program-settings/referral-link-configuration/set-referral-link-style): `https://example.com/?ref=5k2pAo40Xf`) | yes (the tracker runs on every page) | apply form on the page | pitched at VR creators; no terms published: ask about rate and whether a database site qualifies |
| **WowRobo** | UpPromote (app on its storefront; its script looks for `?sca_ref=`) | unknown | unknown | `?sca_ref=<code>` | likely | no public sign-up page found | ask the store for its UpPromote sign-up link |
| **OzRobotics** · [program](https://ozrobotics.com/affiliate-program/) · [terms](https://ozrobotics.com/policies-for-affiliates/terms-and-conditions-for-affiliates/) | in-house (WordPress) | "5% commission on each successful sale" | "stored for a generous 30 days" | **confirm in dashboard**: terms give only examples, "?ref=123 or /ref/123"; links come from a Link Generator | yes ("copy any product URL") | "invite-only" | no coupon sites, no shorteners, no UTM tags on affiliate links; accounts removed after inactivity (14 or 30 days: conflicting) |
| **Logitech** · [program](https://www.logitech.com/en-us/affiliates) | Impact | "4 - 10% Standard Commission" | "30 Day Cookie" | Impact redirect: `https://<tracking domain>/c/<account>/<ad>/<campaign>?u=<encoded store URL>`; `u=` deep-links if the brand allows it ([Impact help](https://help.impact.com/partner/)) | if allowed | "Once accepted" | terms inside Impact |
| **DFRobot** · [program](https://www.dfrobot.com/affiliates) | in-house | 3%, 6% past $5,000, 8% past $10,000 cumulative | not stated | **confirm in dashboard** | not stated | open | paid ads need permission; no "DFRobot" in site name; $50 minimum |
| **SparkFun** · [program](https://www.sparkfun.com/affiliate-program) | in-house | "10% commission on eligible SparkFun Original products"; third-party items excluded | not stated | **confirm in dashboard** | not stated | reviewed | our one SparkFun link may not be a SparkFun Original: may earn nothing |
| **Amazon Associates** · [policies](https://affiliate-program.amazon.com/help/operating/policies) | own | 1–4% by category (PC components 2.5%, industrial/tools/toys 3%, "All Other Categories" 4%) | 24 h; cart adds count for 89 days | `?tag=<store id>` on an amazon.com product URL ([help](https://affiliate-program.amazon.com/gp/associates/help/t5/a3)). One US account covers CA, UK, ES, DE, FR, IT through OneLink; JP, AU, NL and others need their own account ([help](https://affiliate-program.amazon.com/help/node/topic/G2L3ZBRGXTS7EMEY)) | yes | needs 3 sales in 180 days or the account closes | see §5 |
| **AliExpress Portals** · [portal](https://portals.aliexpress.com/) | own (also on Awin) | by category, roughly 0–9% (third-party reviews; official page needs sign-in) | 3–30 days by channel (unconfirmed) | `s.click.aliexpress.com/e/<code>` links made one product at a time in the portal or its API; no parameter you can build | per product | AliExpress account | many sellers per item: counterfeit risk for a reference site. Only for maker-owned stores (e.g. RobStride's), if ever |

**No program** (checked 2026-12-10 by footer, page probes and search; "none found" where only that): AIFitLab, Maverick Drone, Stemfinity, Generation Robots, RoboSavvy, Canada Satellite, RobotLAB, RBTX, Dexmate, AGIBOT, Unchained Robotics, Unitree (distributor form only; a Sovrn listing on a directory is unverified), AgileX, Trossen, HEBI, Westwood, CubeMars, MyActuator, Switch Science, Foxtech, Pakronics, Pololu, Adafruit, Mouser, Digi-Key. Top3DShop's Affiliatly panel says "The program is closed". RobotShop: FlexOffers says it is "not currently offering" the program (was 3.2% new / 5.6% existing customers, 30 days). ROBOTIS's old 8% ShareASale pages are 404 (ShareASale has since merged into Awin; ask ROBOTIS if wanted). RobStride's site returned no content: unknown.

**Shopify stores and their apps.** AIFitLab, Knoxlabs, Maverick Drone, Stemfinity, Dexmate, AGIBOT, WowRobo and OpenELAB run on Shopify, so each could switch on an affiliate app cheaply. Formats by app, from their help docs: UpPromote `?sca_ref=`, GoAffPro `?ref=`, Refersion `?rfsn=` ([help](https://support.refersion.com/), search snippets), **Shopify Collabs** makes links per product inside the Collabs app (or personalised links like `store.com/name`); no public format, so a Collabs store would go in as hand-made links (`kind: "links"`).

**Waveshare** (2%, [program](https://www.waveshare.com/join_affiliate.html)) still bans "directing traffic to specific third-party sellers of Waveshare® products instead of the official Waveshare® store". Incompatible with a list of stores; we link none of its products anyway.

## 3. Sign-up checklist for the owner

You sign up yourself; nothing here was submitted. The site has been live at kinepedia.com since 2026-12-10, with the disclosure page at `/about/affiliate-links/`, an "affiliate" label beside every affiliate link (and "affiliate: we earn a commission" under the buy button) and `rel="sponsored"`: give reviewers that page's URL. Programs review by hand, so a few weeks of pages and some traffic help.

1. [ ] **OpenELAB:** apply at [openelab.io/pages/affiliate-program](https://openelab.io/pages/affiliate-program) (goes to UpPromote). Ask the cookie length and payout method. After approval, copy your referral link and check it ends `?sca_ref=<code>`; paste `<code>` into `openelab`'s `tag.id`. Our OpenELAB links go to both openelab.io and openelab.com, which share one config entry: ask whether one code tracks on both, and if not, give `openelab.com` its own entry (or remove it) so its links aren't labelled paid while earning nothing.
2. [ ] **Seeed Studio:** sign in to a Seeed account and join the affiliate program from account settings ([program page](https://www.seeedstudio.com/blog/affiliate-program/)). Ask whether 3% applies to third-party items (Damiao, RobStride, Jetson). From a tracking link in the dashboard, read the parameter name and your code: put them in `seeed`'s `tag.param` and `tag.id`.
3. [ ] **Knoxlabs:** apply on [the affiliate page](https://www.knoxlabs.com/pages/affiliate-program). Ask the rate and say the site is a robot database with a store list per product. Paste the `ref` code into `knoxlabs`'s `tag.id`, and replace `rate: "as agreed"` with the agreed rate: it shows on the public disclosure page.
4. [ ] **Ask the three biggest stores directly** for a referral arrangement, since none has a program: AIFitLab (38 products), roboticscenter.ai (23) and Top3DShop (closed program). Show them the links count above. If one offers a code or a tracking link format, add it as a new entry (see §4).
5. [ ] **WowRobo:** email the store for its UpPromote sign-up link (the app is installed, `sca_ref`). Then fill `wowrobo`'s `tag.id` and its `rate` ("as agreed" today, shown on the disclosure page).
6. [ ] **Logitech via Impact:** create an Impact partner account (free), apply to Logitech. Copy the full tracking link for a text ad (`https://<domain>/c/<account>/<ad>/<campaign>`) into `logitech`'s `tag.id`; check deep links are allowed, and that they track to non-US pages: our two Logitech links go to `logitech.com/en-gb/`.
7. [ ] Optional: **DFRobot** ([dfrobot.com/affiliates](https://www.dfrobot.com/affiliates)) and **SparkFun** ([sparkfun.com/affiliate-program](https://www.sparkfun.com/affiliate-program)): one part each; fill `param` and `id` from the dashboard.
8. [ ] Optional: **OzRobotics** is invite-only: ask for an invite. Fill `param` and `id` from its Link Generator.
9. [ ] Later, only if parts pages link Amazon: **Amazon Associates**. Read §5 first.
10. [ ] After pasting any ID: run `npm run build`, open a product page for that store and check the buy link carries the tag, the "affiliate" label shows, and the store appears on `/about/affiliate-links/`. Then click through once to see the program's dashboard count it.

## 4. Where each ID goes

All in `src/lib/affiliate.ts`. Each program is a constant near the top; `AFFILIATES` maps store hosts to them (subdomains match, so `openelab.io` covers `www.openelab.io`). A program is on only when `paying()` is true: its `id` is filled **and** its link format is (`param` non-empty, or a `template` with `{url}`, or at least one hand-made link). The links and the disclosure page both use `paying()`, so they can't disagree.

| Program | Constant | Link format (`tag`) | What to paste |
|---|---|---|---|
| OpenELAB (openelab.io, openelab.com) | `openelab` | `param: "sca_ref"` | `id`: the code after `sca_ref=` |
| Seeed Studio | `seeed` | `param: ""` | `param` and `id`, from a dashboard tracking link |
| Knoxlabs | `knoxlabs` | `param: "ref"` | `id`: your GoAffPro code |
| WowRobo | `wowrobo` | `param: "sca_ref"` | `id` |
| OzRobotics | `ozrobotics` | `param: ""` | `param` and `id` |
| DFRobot | `dfrobot` | `param: ""` | `param` and `id` |
| SparkFun | `sparkfun` | `param: ""` | `param` and `id` |
| Logitech (Impact) | `logitech` | `kind: "redirect"`, `template: "{id}?u={url}"` | `id`: the full tracking link, `https://<domain>/c/<account>/<ad>/<campaign>` |
| Amazon (amazon.com) | `amazon` | `param: "tag"` | `id`: your store ID (`yourname-20`) |
| AliExpress | `aliexpress` | `kind: "links"` | each product: clean store URL → its `s.click.aliexpress.com` link, in `links` |

To add a store not listed: add a constant like the others and a host line in `AFFILIATES`. Use `kind: "param"` when the program tags any store URL with a query parameter, `kind: "redirect"` when it wraps the URL in a tracking redirect (`{id}` is pasted as given, `{url}` is the URL-encoded store URL; Awin would be `https://www.awin1.com/cread.php?awinmid=<mid>&awinaffid={id}&ued={url}`, [Awin help](https://success.awin.com/articles/en_US/Knowledge/What-does-an-affiliate-link-look-like)), and `kind: "links"` when the dashboard makes links one by one (Shopify Collabs, AliExpress). `rate` and `program` show on the disclosure page; `statement` is a sentence a program requires on the site.

What tagging never touches: the records (they keep the clean URL, so the CC BY-SA data has no affiliate links), the seller name shown (read from the record's URL, not the tagged one), sort order, and which listing gets the big button.

## 5. Amazon: what the site would have to change

We link nothing on Amazon today, so nothing needs changing now. If parts pages ever add Amazon buy links:

- **Link only. Never put an Amazon price in `prices[]` or on a page.** The policies allow showing Amazon prices only when they come from Amazon's API (now the Creators API; PA-API 5 is deprecated): "your Site may only show prices and availability if" served that way. API prices need a date/time stamp beside them and the line "Product prices and availability are accurate as of the date/time indicated and are subject to change", may be cached at most 24 h, and images may not be cached at all. Our prices are read by our own fetcher and kept for weeks, which breaks every one of those rules, and the API itself only opens after 10 qualifying sales in 30 days. So Amazon stays out of the price block and the "Where to buy" table's price column; a plain "Buy at Amazon" link in a part's `links[]` is fine.
- **Disclosure:** "As an Amazon Associate I earn from qualifying purchases." must appear "clearly and prominently". It's set as the program's `statement` and appears on the disclosure page once the Amazon ID is filled in; to be safe, also put it in the footer at that point (`src/layouts/Base.astro`, not done).
- **No cloaking or shorteners:** the tagged amazon.com URL must be the link itself (it is).
- **Per marketplace:** amazon.com's tag also earns on .ca/.co.uk/.de/.fr/.it/.es through OneLink; .co.jp and .com.au need their own accounts and their own entries in `AFFILIATES`.
- **Keep the account alive:** 3 sales in the first 180 days or it is closed, and a rejected site can't reapply.

---

## 6. GRID (used humanoids), added 2026-12-16

[GRID](https://grid.auction/) (GRID Robotics LLC, Los Angeles) sells used Unitree and AgiBot humanoids, one listing per unit (`/robots/unitree-g1-edu-u2-g1-003`), with free US shipping and a 6-month warranty on some units. It has no public program; the founder knows the owner, so this is a direct agreement.

- **Built:** `grid.auction` in `src/lib/affiliate.ts` with `param` and `id` empty. Paste both once GRID says what its referral link looks like. The program text on the disclosure page names the personal tie.
- **Used units:** records hold them in `used_prices`, apart from `prices`, so a used G1 at $29,500 never becomes the G1's price (headline, filters, "nearest in price", price history and alerts read `prices` only). Robot pages list them under Where to buy after the new listings, marked "used". A unit GRID lists as brand new goes in `prices` like any reseller.
- **On record (2026-12-16):** G1 EDU U2 $29,500 and G1 EDU Plus U2 $34,500 (used, `unitree/g1`); R1 Air $5,500 (used) and R1 EDU Standard $14,500 (new) on `unitree/r1`. GRID's AgiBot A3 has no Kinepedia record yet.
- **Rate (GRID, 2026-12-18):** "2-3% on R1 Unitree", "5% on the G1" "and other models & brands".
- **Ask GRID:** the link format (we use `?ref=muni` until GRID confirms) and cookie length; and a URL per model that outlives a unit selling, since unit pages end with the sale.

## Appendix: the 2026-12-08 research

Kept for its sources. Where 2026-12-10 found otherwise, §1–§2 win: Knoxlabs runs on GoAffPro with a 7-day cookie; RobotShop's FlexOffers program is no longer offered; Top3DShop's is closed; the site is live.

### A. Programs, from their own pages

#### A1. Makers that sell direct: none have a program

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

#### A2. Programs that exist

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

#### A3. Resellers with no program found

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

#### A4. Networks

| Network | Join | Requirements | Payout | Source (read 2026-12-08) |
|---|---|---|---|---|
| Impact | "free" | Verifies site ownership; no traffic minimum stated; whether the site must be live is unconfirmed | "minimum supported threshold is $10 USD"; ACH free; PayPal 2% fee (up to $20) | [affiliate partners](https://impact.com/partners/affiliate-partners/), [withdrawals help](https://help.impact.com/partner/what-would-you-like-to-learn-about/platform-features/finance/payments-withdrawals-and-balance/payout-setup/withdraw-funds-to-your-bank-account.md) |
| CJ | "free" | "You will need an active website to submit your application" | direct deposit or Payoneer, "two monthly payouts"; threshold unconfirmed | [support](https://www.cj.com/support), [publisher](https://www.cj.com/publisher) |
| Awin (ShareASale is closed and merged in) | "$1 deposit", refunded | "18 years or older", an active site; approval at Awin's "sole discretion" | ACH/SEPA/wire, paid on the 1st and 15th; threshold unconfirmed | [FAQ](https://www.awin.com/us/faqs), [publishers](https://www.awin.com/us/publishers) |
| Rakuten | "free of charge" | 18+ or a legal entity; site requirements unconfirmed | Inactive-account fee is the lesser of 50 currency units or 10% of the balance; threshold unconfirmed | [membership agreement](https://rakutenadvertising.com/legal-notices/publisher-membership-agreement/) |

Only Impact matters to us today, because Logitech runs on it. None of our robotics stores runs on CJ, Awin or Rakuten.

---

### B. Fit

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

### C. Proposed approved reseller list (`reseller: true`)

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

### D. Disclosure rules

- **Site live** (done 2026-12-10), with real pages. CJ requires "an active website". Amazon wants recent content, ~10 posts and public access. Programs review sites by hand.
- **A disclosure page** (for example `/about/affiliates`) saying which stores pay us, at what rate, and what payment changes: since 2026-12-18 stores are ordered by commission (highest first, then price, lowest first) and the buy button opens the first, with a menu of every store; payment never changes which facts or prices are shown. Link it from the footer and from each buy panel.
- **Per-link disclosure** right next to each affiliate button, not only in the footer: "paid link", or "we earn a commission if you buy through this link". For Amazon pages, add Amazon's exact sentence.
- **`rel="sponsored"`** on every affiliate link (`rel="sponsored noopener"`). Google: "Mark links that are advertisements or paid placements (commonly called paid links) with the sponsored value." ([Google Search Central](https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links), read 2026-12-08)
- **Sorting stays the same.** Listings already sort by stock, currency and then price (`listings` in `src/lib/product.ts`). Affiliate status must never enter that sort or decide which store gets the big button.

**FTC (US).** The FTC's Endorsement Guides FAQ says an affiliate site "should disclose your relationship to the retailer clearly and conspicuously on your site", and suggests wording like "I get commissions for purchases made through links in this post." It warns that "a 'buy now' button would not be adequate" and that "affiliate link" alone may not be understood. It says "'Paid link' right next to an affiliate link should be an adequate disclosure", and that "the closer the disclosure is to your recommendation, the better." ([FTC, "FTC's Endorsement Guides: What People Are Asking"](https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking), read 2026-12-08; the Guides themselves are [16 CFR Part 255](https://www.ecfr.gov/current/title-16/chapter-I/subchapter-B/part-255).) In practice: a "paid link" label beside every affiliate "Buy at X" button, plus the disclosure page.

**EU.** The Commission's guidance on the Unfair Commercial Practices Directive says "According to Article 7(2) all commercial communications must be clearly indicated as such, unless already apparent from the context." It counts "percentage from affiliate links" as consideration that makes content commercial. Annex I No 11 bans editorial content paid for by a trader "without making that clear". For anything search-like, Annex I No 11a bans "Providing search results … without clearly disclosing any paid advertisement or payment specifically for achieving higher ranking." ([Commission Notice 2021/C 526/01](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:52021XC1229(05)), read 2026-12-08.) In practice: the same per-link label works in the EU. Our search and compare tables must never rank by commission, and if they ever do, that must be disclosed.

### E. Earnings (estimates only)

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
