// A motor driver's hosted photos (research/driver-images.mjs writes them to src/data/driver-images.json):
// <id> is the first researched, <id>--2, <id>--3 … the rest, as robot photos (lib/robot-photos).
import driverImages from "../data/driver-images.json";
import type { RobotImage } from "./robot-photos";

const all = driverImages as unknown as Record<string, Omit<RobotImage, "id">>;
const order = (id: string) => Number(id.split("--")[1] ?? 1);
const byDriver = new Map<string, RobotImage[]>();
for (const id of Object.keys(all).sort((a, b) => order(a) - order(b))) {
  const driver = id.split("--")[0];
  byDriver.set(driver, [...(byDriver.get(driver) ?? []), { id, ...all[id] }]);
}

/** every hosted photo of a driver, main first */
export const driverPhotos = (id: string): RobotImage[] => byDriver.get(id) ?? [];
/** a driver's main photo, if any is hosted */
export const driverPhoto = (id: string): RobotImage | undefined => byDriver.get(id)?.[0];
