// Which pages have a Chinese edition, and the address of a page in the other edition. Safe to import
// from client scripts: no data, no node APIs. The middleware (src/middleware.ts) prefixes links on
// zh pages with this, Base.astro writes the hreflang alternates and the language switch with it, and
// the sitemap lists the zh pages with it: one list, so they never disagree.

export type Lang = "en" | "zh";

/** the BCP 47 tag each edition is written in */
export const LANG_TAG: Record<Lang, string> = { en: "en", zh: "zh-CN" };
/** each edition's name, in its own language: the switch's wording */
export const LANG_NAME: Record<Lang, string> = { en: "English", zh: "中文" };

export const ZH_PREFIX = "/zh";

/** the Learn guides that have a zh copy (src/pages/zh/learn/<slug>.astro, titles in lib/guides/zh.ts);
 * scripts/check-zh.ts fails the build when this list, the titles and the built pages disagree */
export const ZH_GUIDES: string[] = [
  "how-to-choose-a-humanoid-robot",
  "humanoid-robot-cost",
  "robot-availability",
  "robot-editions",
  "open-source-robots",
  "robot-computers",
  "nvidia-jetson-robots",
  "how-robots-see",
  "depth-cameras",
  "robot-lidar",
  "imu",
  "force-torque-tactile-sensors",
  "ros-2-dds-and-sdks",
  "vision-language-action-models",
  "sim-to-real",
  "teleoperation-and-data-collection",
  "robot-operating-systems",
  "degrees-of-freedom",
  "actuators-in-robots",
  "robot-hands",
  "robot-battery-life",
  "robot-payload",
  "choosing-an-actuator",
  "torque-ratings",
  "quasi-direct-drive",
  "gear-types",
  "torque-density",
  "communication-buses",
  "reading-datasheets",
];

// the English pages that have a zh copy; the rest fall back to English, marked "EN" on zh pages
const ZH_PAGES = [
  /^\/$/,
  /^\/robots\/$/,
  /^\/robots\/[^/]+\/$/,
  /^\/hands\/[^/]+\/[^/]+\/$/,
  /^\/actuators\/[^/]+\/[^/]+\/$/,
  // parts: the four tables and their pages (the kinds spelled out, so /learn/x/ and the rest aren't claimed)
  /^\/(chips|sensors|models|software)\/([^/]+\/)?$/,
  // companies and the supply chain
  /^\/(vendors|suppliers)\/([^/]+\/)?$/,
  /^\/supply-map\/$/,
  // drivers and teleop: the tables and each device
  /^\/(drivers|teleop)\/([^/]+\/[^/]+\/)?$/,
  // the Learn page and the glossary (the guides: ZH_GUIDES)
  /^\/learn\/$/,
  /^\/learn\/glossary\/$/,
  /^\/learn\/glossary\/[^/]+\/$/,
];
const ZH_GUIDE_PATHS = new Set(ZH_GUIDES.map((s) => `/learn/${s}/`));

/** the edition a site path belongs to */
export const langOf = (path: string): Lang => (path === ZH_PREFIX || path.startsWith(`${ZH_PREFIX}/`) ? "zh" : "en");
/** "/zh/robots/x/" → "/robots/x/"; an English path is returned as it is */
export const enPath = (path: string) => (langOf(path) === "zh" ? path.slice(ZH_PREFIX.length) || "/" : path);
/** whether this English path has a zh copy */
export const hasZh = (path: string) => ZH_GUIDE_PATHS.has(enPath(path)) || ZH_PAGES.some((r) => r.test(enPath(path)));
/** "/robots/x/" → "/zh/robots/x/" */
export const zhPath = (path: string) => `${ZH_PREFIX}${enPath(path)}`;
