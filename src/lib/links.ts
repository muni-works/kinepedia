// Links between pages. A guide lists the pages it explains (`about`, as site paths); those pages
// link back to it. One place answers "which guides go with this page?", so a robot, part, table
// or vendor page shows the same Learn links however it is built.
import { GUIDES, localGuide } from "./guides";
import { guideHref } from "./routes";

/** the guides that explain the page at this site path ("/sensors/imu/", "/robots/"), in reading order */
export const guidesAbout = (path: string) => GUIDES.filter((g) => g.about?.includes(path)).map((g) => ({ label: localGuide(g).title, href: guideHref(g.slug) }));
