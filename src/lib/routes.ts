// Every address on the site is built here, so moving a section is one edit. Safe to import
// from client scripts: no data, no node APIs.

/** a product page, by record id ("robstride/rs03") */
export const actuatorHref = (id: string) => `/actuators/${id}/`;
/** a vendor's page, by vendor slug */
export const vendorHref = (slug: string) => `/vendors/${slug}/`;
/** a robot's page, by robot slug */
export const robotHref = (slug: string) => `/robots/${slug}/`;
/** a topic list ("QDD actuators"), by topic slug */
export const topicHref = (slug: string) => `/actuators/${slug}/`;
/** a guide, by guide slug */
export const guideHref = (slug: string) => `/learn/${slug}/`;
/** the compare page, with these record ids chosen */
export const compareHref = (ids: string[] = []) => (ids.length ? `/compare/?ids=${ids.join(",")}` : "/compare/");

export const HOME = "/";
/** the actuators table */
export const ACTUATORS = "/actuators/";
export const VENDORS = "/vendors/";
export const ROBOTS = "/robots/";
export const COMPARE = "/compare/";
export const LEARN = "/learn/";
export const GLOSSARY = "/learn/glossary/";
