// A hand's hosted photos (research/hand-images.mjs writes them to src/data/hand-images.json):
// <id> is the first researched, <id>--2, <id>--3 … the rest, as robot photos (lib/robot-photos).
import handImages from "../data/hand-images.json";
import type { RobotImage } from "./robot-photos";

const all = handImages as unknown as Record<string, Omit<RobotImage, "id">>;
const order = (id: string) => Number(id.split("--")[1] ?? 1);
const byHand = new Map<string, RobotImage[]>();
for (const id of Object.keys(all).sort((a, b) => order(a) - order(b))) {
  const hand = id.split("--")[0];
  byHand.set(hand, [...(byHand.get(hand) ?? []), { id, ...all[id] }]);
}

/** every hosted photo of a hand, main first */
export const handPhotos = (id: string): RobotImage[] => byHand.get(id) ?? [];
/** a hand's main photo, if any is hosted */
export const handPhoto = (id: string): RobotImage | undefined => byHand.get(id)?.[0];
