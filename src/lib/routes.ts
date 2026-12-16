// Every address on the site is built here, so moving a section is one edit. Safe to import
// from client scripts: no data, no node APIs.

/** a product page, by record id ("robstride/rs03") */
export const actuatorHref = (id: string) => `/actuators/${id}/`;
/** a hand or gripper's page, by record id ("inspire/rh56dfx") */
export const handHref = (id: string) => `/hands/${id}/`;
/** a motor driver's page, by record id ("odrive/odrive-s1") */
export const driverHref = (id: string) => `/drivers/${id}/`;
/** a vendor's page, by vendor slug */
export const vendorHref = (slug: string) => `/vendors/${slug}/`;
/** a supplier's page, by supplier slug (lib/suppliers): a company the robots' supply chains name */
export const supplierHref = (slug: string) => `/suppliers/${slug}/`;
/** a robot's page, by robot slug */
export const robotHref = (slug: string) => `/robots/${slug}/`;
/** a teleop device's page (glove, leader arm, headset), by record id ("manus/metaglove-pro") */
export const teleopHref = (id: string) => `/teleop/${id}/`;
/** a topic list ("QDD actuators"), by topic slug */
export const topicHref = (slug: string) => `/actuators/${slug}/`;
/** a guide, by guide slug */
export const guideHref = (slug: string) => `/learn/${slug}/`;
/** a glossary term's own page, by term slug: termHref(slugify("Torque density")) */
export const termHref = (slug: string) => `/learn/glossary/${slug}/`;
/** a URL slug from a name or term: "Peak torque, 1.5 s" → "peak-torque-1-5-s". The glossary's
 * anchors use the same rule, so termHref(slugify(label)) works for any spec label in lib/specs. */
export const slugify = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
/** the compare page, with these record ids chosen */
export const compareHref = (ids: string[] = []) => (ids.length ? `/compare/?ids=${ids.join(",")}` : "/compare/");

/** the robots compare page, with these robot slugs chosen */
export const compareRobotsHref = (slugs: string[] = []) => (slugs.length ? `/compare/robots/?ids=${slugs.join(",")}` : "/compare/robots/");

/** the hands compare page, with these hand ids chosen */
export const compareHandsHref = (ids: string[] = []) => (ids.length ? `/compare/hands/?ids=${ids.join(",")}` : "/compare/hands/");

/** the drivers compare page, with these driver ids chosen */
export const compareDriversHref = (ids: string[] = []) => (ids.length ? `/compare/drivers/?ids=${ids.join(",")}` : "/compare/drivers/");

/** a page's link-preview card (src/pages/og): "/robots/unitree-g1/" → "/og/robots/unitree-g1.png" */
export const ogHref = (path: string) => `/og/${path.replace(/^\/|\/$/g, "") || "index"}.png`;

export const HOME = "/";
/** the actuators table */
export const ACTUATORS = "/actuators/";
export const VENDORS = "/vendors/";
/** every supplier across the robots' supply chains, by how many robots it reaches */
export const SUPPLIERS = "/suppliers/";
export const ROBOTS = "/robots/";
/** every place on record in the robots' supply chain graphs, on one map */
export const SUPPLY_MAP = "/supply-map/";
/** the hands and grippers table */
export const HANDS = "/hands/";
/** the motor drivers table: servo drives and BLDC/FOC controller boards */
export const DRIVERS = "/drivers/";
/** gloves, leader arms, headsets and handheld grippers: how robots are driven and taught */
export const TELEOP = "/teleop/";
export const COMPARE = "/compare/";
/** the build-a-robot parts bill: pick joints, drivers, hands, a computer and sensors; the address holds the build */
export const BUILD = "/build/";
/** the parts bill with these parts picked: a joint group of six (the page's own default) per actuator or
 *  driver, and a pair of one hand model. Ids keep their slashes, as the page writes them. */
export const buildHref = ({ actuators = [], drivers = [], hand }: { actuators?: string[]; drivers?: string[]; hand?: string }) => {
  const enc = (s: string) => encodeURIComponent(s).replace(/%2F/g, "/");
  const g = [...actuators.map((a) => `6~${enc(a)}~~`), ...drivers.map((d) => `6~~${enc(d)}~`)];
  // a hand alone would leave no joints at all: keep the page's default empty group beside it
  const q = [...(g.length ? g : hand ? ["6~~~"] : []).map((x) => `g=${x}`), ...(hand ? [`h=2~${enc(hand)}`] : [])];
  return q.length ? `${BUILD}?${q.join("&")}` : BUILD;
};
/** the change log table; its Atom feed is CHANGES_FEED */
export const CHANGES = "/changes/";
export const CHANGES_FEED = "/changes.xml";
export const LEARN = "/learn/";
/** what the site is, how a value is sourced, and how to ask for a fix or a missing robot */
export const ABOUT = "/about/";
/** the four part tables: /chips/, /sensors/, /models/, /software/ */
export const partsHref = (kind: string, q?: string) => `/${kind}/${q ? `?q=${encodeURIComponent(q)}` : ""}`;
export const GLOSSARY = "/learn/glossary/";
/** the build-time index the masthead's find box reads (src/pages/find.json.ts) */
export const FIND_INDEX = "/find.json";
/** a part's page: its id is <kind>/<slug> */
export const partHref = (id: string) => `/${id}/`;
/** papers on arXiv that name the hardware on the site (lib/papers), newest first */
export const PAPERS = "/papers/";
/** the papers page, filtered to the papers naming one record ("robot:unitree/g1") */
export const papersHref = (key: string) => `${PAPERS}?hw=${encodeURIComponent(key)}`;
/** one paper's page, by arXiv id ("2612.22832") */
export const paperHref = (id: string) => `${PAPERS}${id}/`;
