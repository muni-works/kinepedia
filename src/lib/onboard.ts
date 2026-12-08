// What the "What is on board" guides read from the records: a part by id, the robots that carry
// it with the place their sources give, and a once-per-page link rule. Nothing here is typed
// in: every robot, place and count comes from data/robots and data/parts at build time.
import { shortVendor, vendors, type Part, type PartKind, type RobotPart } from "./data";
import { robots, type Robot } from "./robots";
import { partById, usesOf } from "./parts";
import { partHref, robotHref, vendorHref } from "./routes";

/** a part record by id ("sensors/imu"); throws so a guide can't name a part that isn't on record */
export const part = (id: string): Part => {
  const p = partById.get(id);
  if (!p) throw new Error(`onboard: no part "${id}"`);
  return p;
};

const robotOf = new Map(robots.map((r) => [r.record!.id, r] as const));

/** a robot's name with its maker in front: "Unitree G1" */
export const robotName = (r: Robot) => `${r.maker ? shortVendor(r.maker) : ""} ${r.name}`.trim();

export type Use = { robot: Robot; where?: string; label: string; option: boolean };
/** every place a part is carried: one entry per robot entry naming it, by robot name */
export const uses = (id: string): Use[] =>
  usesOf(part(id))
    .map(({ rec, entry }) => ({ robot: robotOf.get(rec.id)!, where: entry.where, label: entry.label, option: !entry.part }))
    .filter((u) => u.robot)
    .sort((a, b) => robotName(a.robot).localeCompare(robotName(b.robot)));

/** the robots carrying any of these parts, each once */
export const robotsWith = (ids: string[]) => {
  const m = new Map<string, Robot>();
  for (const id of ids) for (const u of uses(id)) m.set(u.robot.slug, u.robot);
  return [...m.values()].sort((a, b) => robotName(a).localeCompare(robotName(b)));
};

/** a robot's on-board entries of one kind, with the part record each points to (if any) */
export const entriesOf = (r: Robot, kind: PartKind) =>
  ((r.record?.[kind] ?? []) as RobotPart[]).map((e) => ({ entry: e, part: e.part ? partById.get(e.part) : undefined }));

/** the vendor page for a part's maker, when the maker is also a vendor on the site */
export const makerHref = (maker?: string) => {
  if (!maker) return undefined;
  const v = vendors.find((x) => x.name.toLowerCase() === maker.toLowerCase() || shortVendor(x.name).toLowerCase() === maker.toLowerCase());
  return v ? vendorHref(v.slug) : undefined;
};

/** where a part sits, sorted into a few places by the words of the robot's own source */
export const PLACES = ["head", "torso", "hands and wrists", "legs and joints", "base", "inside another part", "not stated"] as const;
export type Place = (typeof PLACES)[number];
export const placeOf = (where?: string): Place => {
  const w = (where ?? "").toLowerCase();
  if (/inside|built into|integrated|in the .*(controller|board)|in the motor driver/.test(w)) return "inside another part";
  if (/wrist|hand|gripper|finger|fingertip|腕部|end effector|tool flange/.test(w)) return "hands and wrists";
  if (/head|头部|eye|antenna/.test(w)) return "head";
  if (/mobile base|chassis|底盘|platform|base,|^base|robot base|each wheel/.test(w)) return "base";
  if (/joint|leg|ankle|feet|foot|shoe|heel|thigh|shank|actuator/.test(w)) return "legs and joints";
  if (/torso|chest|waist|pelvis|body|躯干|backpack/.test(w)) return "torso";
  return "not stated";
};

/** links each address once per page: the first mention is a link, later ones plain text */
export const once = () => {
  const seen = new Set<string>();
  return (href: string) => (seen.has(href) ? undefined : (seen.add(href), href));
};
export type Once = ReturnType<typeof once>;

export { partHref, robotHref };
