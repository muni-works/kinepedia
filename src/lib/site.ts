// The site's name, address and home on GitHub: the one place they are written. Safe to import
// anywhere (astro.config.mjs keeps its own copy of the address, which must match).
export const SITE = {
  name: "Kinepedia",
  domain: "kinepedia.com",
  url: "https://kinepedia.com",
  /** one line on what the site is, for the home page title and link previews */
  tagline: "an open database of robot parts and the robots built from them",
  /** who runs it */
  steward: "Municipal Robotics",
  repo: "muni-works/kinepedia",
  branch: "main",
} as const;
