// What the front page shows, picked from the records at build time by stated rules: robots with a
// photo (humanoids, then quadrupeds, then the rest; plain-ground shots first; one per maker before
// any maker's second), the actuators with a product shot (one per maker first, most torque per
// kilogram first), the four kinds of part with a few pictures each, and the guides the Learn page
// says to start with.
import { robots } from "./robots";
import { actuators, parts, vendorSlug } from "./data";
import { PART_KINDS } from "./parts";
import { robotPic, actuatorPic, partPic, onWhite, type Pic } from "./pics";
import { torqueDensity } from "./headline";
import { GUIDES, GUIDE_CATEGORIES, START_HERE } from "./guides";
import { robotHref, actuatorHref, partsHref, guideHref } from "./routes";

export type KindItem = { href: string; title: string; one: string; count: number; pics: Pic[] };
export type GuideItem = { href: string; title: string; description: string; category: string };

const plain = (p: Pic) => p.studio || onWhite(p);
const RANK: Record<string, number> = { humanoid: 0, quadruped: 1 };
const firstPerMaker = <T>(xs: T[], maker: (x: T) => string) => {
  const seen = new Set<string>();
  const first = xs.filter((x) => !seen.has(maker(x)) && seen.add(maker(x)));
  return [...first, ...xs.filter((x) => !first.includes(x))];
};

/** the robots to show, as their pages' addresses */
export const robotPicks = (n: number): string[] => {
  const withPhoto = robots
    .filter((r) => r.record && robotPic(r.slug))
    // humanoids, then quadrupeds; within each, shots on a plain ground before photos in a scene
    .sort((x, y) => (RANK[x.record!.type] ?? 2) - (RANK[y.record!.type] ?? 2) || +!plain(robotPic(x.slug)!) - +!plain(robotPic(y.slug)!));
  return firstPerMaker(withPhoto, (r) => r.record!.vendor)
    .slice(0, n)
    .map((r) => robotHref(r.slug));
};

/** the actuators to show, as their pages' addresses */
export const actuatorPicks = (n: number): string[] => {
  const withShot = actuators
    .filter((a) => actuatorPic(a.id))
    .sort((x, y) => (torqueDensity(y)?.value ?? 0) - (torqueDensity(x)?.value ?? 0));
  return firstPerMaker(withShot, vendorSlug)
    .slice(0, n)
    .map((a) => actuatorHref(a.id));
};

export const kindItems = (): KindItem[] =>
  PART_KINDS.map((k) => {
    const list = parts.filter((p) => p.kind === k.kind);
    // product shots before logos, so a tile shows things
    const pics = [...list.filter((p) => p.photo && p.photo.kind !== "logo"), ...list.filter((p) => p.photo?.kind === "logo")].map(partPic).filter((p): p is Pic => !!p).slice(0, 4);
    return { href: partsHref(k.kind), title: k.title, one: k.one, count: list.length, pics };
  });

const CATEGORY = new Map(GUIDE_CATEGORIES.map((c) => [c.key, c.title]));
export const guideItems = (n: number): GuideItem[] =>
  START_HERE.map((slug) => GUIDES.find((g) => g.slug === slug))
    .filter((g) => !!g)
    .slice(0, n)
    .map((g) => ({ href: guideHref(g!.slug), title: g!.title, description: g!.description, category: CATEGORY.get(g!.category) ?? "" }));

export const counts = { robots: robots.length, actuators: actuators.length, parts: parts.length };
