// A Learn guide's entry in the registry. Guides are grouped on the Learn page by category; each
// category keeps its guides in its own file here (src/lib/guides/<category>.ts) and its glossary
// terms in src/lib/terms/<category>.ts, so two people adding guides do not edit the same file.
export type GuideCategory = "actuators" | "robots" | "on-board" | "software" | "systems";
export const GUIDE_CATEGORIES: { key: GuideCategory; title: string }[] = [
  { key: "robots", title: "Buying a robot" },
  { key: "on-board", title: "What is on board" },
  { key: "software", title: "Software and models" },
  { key: "systems", title: "How it fits together" },
  { key: "actuators", title: "Actuators" },
];
export type Guide = {
  slug: string;
  title: string;
  description: string;
  category: GuideCategory;
  /** actuator lists (lib/topics slugs) that go with the guide */
  topics: string[];
  /** the pages this guide explains, as site paths: a table ("/robots/", "/sensors/"), a part
   * ("/sensors/imu/", "/chips/jetson-orin-nx/"), a robot or a vendor. Those pages link back to
   * the guide (lib/links.ts), so list every page a reader of the guide would want next. */
  about?: string[];
};
