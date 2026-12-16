// What the "Software and models" guides draw from the records: part records by id, the robots
// whose sources name them, and a link helper that links each page once per article. Which part
// belongs in which guide (and under what role) is the guide's own editorial choice; every name,
// maker and robot shown comes from the records, so the tables stay current.
import { vendors, shortVendor, type Part } from "../data";
import { robots, type Robot } from "../robots";
import { partById, robotsOf } from "../parts";
import { partHref, robotHref, vendorHref } from "../routes";
import { isZh } from "../i18n";
import { vendorLocal } from "../names";

export type Role = { role: string; ids: string[] };
export type PartRow = { part: Part; robots: Robot[] };

/** the part records with these ids that exist and are named by at least one robot, most robots first */
export const partRowsOf = (ids: string[]): PartRow[] =>
  ids
    .map((id) => partById.get(id))
    .filter((p): p is Part => !!p)
    .map((part) => ({ part, robots: robotsOf(part).sort((a, b) => robotName(a).localeCompare(robotName(b))) }))
    .filter((r) => r.robots.length > 0)
    .sort((a, b) => b.robots.length - a.robots.length || a.part.name.localeCompare(b.part.name));

/** the robots that name any of these parts, each once, by name */
export const robotsNaming = (ids: string[]) => {
  const seen = new Map<string, Robot>();
  for (const { robots: rs } of partRowsOf(ids)) for (const r of rs) seen.set(r.slug, r);
  return [...seen.values()].sort((a, b) => robotName(a).localeCompare(robotName(b)));
};

/** robots with a record that list any part of this kind */
export const robotsListing = (kind: "software" | "models") => robots.filter((r) => (r.record?.[kind] ?? []).length > 0);

export const vendorName = (slug?: string) => vendors.find((v) => v.slug === slug)?.name;
/** a robot's name with its maker in front ("Unitree G1"), since model names repeat across makers */
export const robotName = (r: Robot) => (r.maker ? `${shortVendor(r.maker)} ${r.name}` : r.name);

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** A per-article linker: the first call for a page returns a link, later calls the plain words,
 * so each page is linked once per article. Returns HTML for <Fragment set:html={…} />. */
export const linker = () => {
  const seen = new Set<string>();
  const a = (href: string, text: string) => {
    if (seen.has(href)) return esc(text);
    seen.add(href);
    return `<a href="${esc(href)}">${esc(text)}</a>`;
  };
  return {
    a,
    part: (p: Part, text = p.name) => a(partHref(p.id), text),
    robot: (r: Robot, text = robotName(r)) => a(robotHref(r.slug), text),
    // on a zh page a maker with a Chinese name on record goes by both ("宇树科技 Unitree")
    vendor: (slug: string | undefined, text?: string) => (slug ? a(vendorHref(slug), text ?? vendorLocal(slug, shortVendor(vendorName(slug) ?? slug))) : esc(text ?? "")),
    /** robots as a comma list ("、" on a zh page), each linked once */
    robots: (rs: Robot[]) => rs.map((r) => a(robotHref(r.slug), robotName(r))).join(isZh() ? "、" : ", "),
    /** a part by id: linked name, or the fallback words when there is no such record */
    id: (id: string, text?: string) => {
      const p = partById.get(id);
      return p ? a(partHref(p.id), text ?? p.name) : esc(text ?? id);
    },
  };
};

/** a part's name by id, for prose that must not break if a record is renamed */
export const nameOf = (id: string) => partById.get(id)?.name ?? id;
/** how many robots name a part */
export const countOf = (id: string) => {
  const p = partById.get(id);
  return p ? robotsOf(p).length : 0;
};
export const robotCount = robots.length;
