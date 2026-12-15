// Pictures shown small (kit/Thumb): one description for every kind of record, so a robot, an
// actuator and a sensor sit in the same frame the same way. Two kinds of picture:
//   studio: a product shot on white. Drawn inset and multiplied into the frame's tile, so the white
//     goes and every product stands on the same ground.
//   photo: a scene or render with its own background. Drawn whole, never cropped, on a backdrop of
//     its own edge colours (measured at import), so the space around it reads as more of the photo.
import images from "../data/images.json";
import { robotPhoto, type RobotImage } from "./robot-photos";
import { handPhoto } from "./hand-photos";
import { driverPhoto } from "./driver-photos";
import type { Part } from "./data";

export type Pic = {
  /** a hosted /images/ path */
  src: string;
  studio: boolean;
  /** pixel size, where measured */
  w?: number;
  h?: number;
  /** edge colours, where measured: top and bottom rows, and the side columns top to bottom */
  edges?: { top: string; bottom: string; side: [string, string, string] };
};

const actuatorImages = images as Record<string, { src: string }>;

const fromRobotImage = (p: RobotImage): Pic => ({ src: p.src, studio: !!p.studio, w: p.w, h: p.h, edges: { top: p.top, bottom: p.bottom, side: p.side } });

/** a robot's main photo */
export const robotPic = (slug: string): Pic | null => {
  const p = robotPhoto(slug);
  return p ? fromRobotImage(p) : null;
};
export { fromRobotImage as robotImagePic };

/** a hand's main photo, measured like a robot's */
export const handPic = (id: string): Pic | null => {
  const p = handPhoto(id);
  return p ? fromRobotImage(p) : null;
};

/** a motor driver's main photo, measured like a robot's */
export const driverPic = (id: string): Pic | null => {
  const p = driverPhoto(id);
  return p ? fromRobotImage(p) : null;
};

/** an actuator's product shot (all are studio shots on white) */
export const actuatorPic = (id: string): Pic | null => (actuatorImages[id] ? { src: actuatorImages[id].src, studio: true } : null);

/** a part's picture: product shots and logos are on white; a typical example of a generic kind is a photo */
export const partPic = (p: Part): Pic | null => (p.photo ? { src: p.photo.src, studio: p.photo.kind !== "example" } : null);

/**
 * the backdrop behind a whole photo in a frame of this width / height. A photo narrower than the
 * frame leaves space at its sides, which takes its side-edge colours from top to bottom; a wider one
 * leaves space above and below, which takes its top edge's colour above and its bottom edge's below.
 */
export const backdrop = (p: Pic, ratio: number): string | undefined => {
  if (!p.edges || !p.w || !p.h) return undefined;
  return p.w / p.h < ratio ? `linear-gradient(${p.edges.side.join(",")})` : `linear-gradient(${p.edges.top} 50%,${p.edges.bottom} 50%)`;
};

const light = (hex: string) => {
  const n = parseInt(hex.replace("#", ""), 16);
  return 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255) > 242;
};
/** a shot whose ground really is white, so it can be multiplied into paper without leaving a box (an
 *  off-white like #f1f1ef would); one on grey, off-white or a gradient is drawn whole on its edge
 *  colours, like a photo. Unmeasured, the studio flag decides. */
export const onWhite = (p: Pic) => (p.edges ? [p.edges.top, p.edges.bottom, ...p.edges.side].every(light) : p.studio);
/** a photo of a scene (not a studio shot, not on white): it fills its frame, cropped at the edges,
 *  since a scene goes on past them anyway; a studio shot is kept whole on its edge colours */
export const fills = (p: Pic) => !p.studio && !onWhite(p);

/** a hosted picture's square JPEG for the alert emails (scripts/thumbs.mjs, in public/thumbs/_mail) */
export const mailThumbSrc = (src: string) => (src.startsWith("/images/") ? src.replace(/^\/images\//, "/thumbs/_mail/").replace(/\.(webp|png|jpe?g)$/i, ".jpg") : null);

/** a hosted picture's small copy, at most 112 px square (scripts/thumbs.mjs, in public/thumbs) */
export const thumbSrc = (src: string) => (src.startsWith("/images/") ? src.replace(/^\/images\//, "/thumbs/").replace(/\.(png|jpe?g)$/i, ".webp") : src);
