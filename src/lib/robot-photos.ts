// A robot's hosted photos (research/robot-images.mjs writes them to src/data/robot-images.json):
// <slug> is the first researched, <slug>--2, <slug>--3 … the rest. One that couldn't be hosted
// is missing from the file, so a robot's main photo is the first of its ids that is there.
import robotImages from "../data/robot-images.json";
// teleop gear's photos (research/teleop-images.mjs) share the map under "teleop-<vendor>-<model>" ids
import teleopImages from "../data/teleop-images.json";

export type RobotImage = { id: string; src: string; page: string; w: number; h: number; top: string; bottom: string; side: [string, string, string]; studio?: boolean };

const all = { ...robotImages, ...teleopImages } as unknown as Record<string, Omit<RobotImage, "id">>;
const order = (id: string) => Number(id.split("--")[1] ?? 1);
const byRobot = new Map<string, RobotImage[]>();
for (const id of Object.keys(all).sort((a, b) => order(a) - order(b))) {
  const slug = id.split("--")[0];
  byRobot.set(slug, [...(byRobot.get(slug) ?? []), { id, ...all[id] }]);
}

/** every hosted photo of a robot, main first */
export const robotPhotos = (slug: string): RobotImage[] => byRobot.get(slug) ?? [];
/** a robot's main photo, if any is hosted */
export const robotPhoto = (slug: string): RobotImage | undefined => byRobot.get(slug)?.[0];
/** one photo by its id */
export const robotImage = (id: string): RobotImage | undefined => (all[id] ? { id, ...all[id] } : undefined);
