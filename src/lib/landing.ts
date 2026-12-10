// What the front page shows, picked from the records at build time by stated rules: robots with a
// photo (humanoids, then quadrupeds, then the rest; plain-ground shots first; one per maker before
// any maker's second), the actuators with a product shot (one per maker first, most torque per
// kilogram first), the four kinds of part with a few pictures each, and the guides the Learn page
// says to start with.
import { robots, TYPE_LABEL, AVAILABILITY_LABEL } from "./robots";
import { actuators, parts, shortVendor, vendorSlug } from "./data";
import { PART_KINDS } from "./parts";
import { robotPic, actuatorPic, partPic, onWhite, type Pic } from "./pics";
import { headline, topTorque, torqueDensity } from "./headline";
import { lowestPrice, money } from "./price";
import { roundText } from "./round";
import { GUIDES, GUIDE_CATEGORIES, START_HERE } from "./guides";
import { robotHref, actuatorHref, partsHref, guideHref } from "./routes";

export type RobotItem = { href: string; name: string; maker: string; kind: string; price: string | null; height: string | null; pic: Pic };
export type ActuatorItem = { href: string; name: string; maker: string; torque: string | null; mass: string | null; price: string | null; pic: Pic };
export type KindItem = { href: string; title: string; one: string; count: number; pics: Pic[] };
export type GuideItem = { href: string; title: string; description: string; category: string };

const plain = (p: Pic) => p.studio || onWhite(p);
const RANK: Record<string, number> = { humanoid: 0, quadruped: 1 };
const firstPerMaker = <T>(xs: T[], maker: (x: T) => string) => {
  const seen = new Set<string>();
  const first = xs.filter((x) => !seen.has(maker(x)) && seen.add(maker(x)));
  return [...first, ...xs.filter((x) => !first.includes(x))];
};

export const robotItems = (n: number): RobotItem[] => {
  const withPhoto = robots
    .filter((r) => r.record && robotPic(r.slug))
    // humanoids, then quadrupeds; within each, shots on a plain ground before photos in a scene
    .sort((x, y) => (RANK[x.record!.type] ?? 2) - (RANK[y.record!.type] ?? 2) || +!plain(robotPic(x.slug)!) - +!plain(robotPic(y.slug)!));
  return firstPerMaker(withPhoto, (r) => r.record!.vendor)
    .slice(0, n)
    .map((r) => {
      const rec = r.record!;
      const price = lowestPrice(rec.prices);
      const height = rec.specs ? headline(rec, "height_mm") : null;
      return {
        href: robotHref(r.slug),
        name: r.name,
        maker: shortVendor(rec.vendor),
        kind: TYPE_LABEL[rec.type] ?? rec.type,
        price: price ? money(price.amount, price.currency) : rec.availability.status === "on_sale" ? null : AVAILABILITY_LABEL[rec.availability.status] ?? null,
        height: height ? `${roundText(height.value / 10)} cm` : null,
        pic: robotPic(r.slug)!,
      };
    });
};

export const actuatorItems = (n: number): ActuatorItem[] => {
  const withShot = actuators
    .filter((a) => actuatorPic(a.id))
    .sort((x, y) => (torqueDensity(y)?.value ?? 0) - (torqueDensity(x)?.value ?? 0));
  return firstPerMaker(withShot, vendorSlug)
    .slice(0, n)
    .map((a) => {
      const top = topTorque(a);
      const mass = headline(a, "mass_g");
      const price = lowestPrice(a.prices);
      return {
        href: actuatorHref(a.id),
        name: `${a.model}${a.variant ? ` ${a.variant}` : ""}`,
        maker: shortVendor(a.vendor),
        torque: top ? `${roundText(top.value)} N·m` : null,
        mass: mass ? `${roundText(mass.value)} g` : null,
        price: price ? money(price.amount, price.currency) : null,
        pic: actuatorPic(a.id)!,
      };
    });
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
