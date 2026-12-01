// What an actuator's preview card shows: its name, studio photo, four headline specs (always the
// same four, blank where a value is missing) and its tags. One builder, so the floating card
// (HoverCard) and the cards placed on a robot's plate (ActuatorCard) always agree.
import type { Actuator } from "./data";
import { topTorque, headline, torqueDensity } from "./headline";
import { tagsOf } from "./tags";
import { roundText } from "./round";
import { lowestPrice, money } from "./price";
import models from "../data/models.json";
import images from "../data/images.json";

const glb = models as Record<string, { glb: string }>;
const photos = images as Record<string, { src: string }>;

export type CardData = {
  vendor: string;
  model: string;
  variant: string | null;
  has3d: boolean;
  photo: string | null;
  specs: { k: string; v: string; u: string }[];
  tags: { kind: string; label: string }[];
};

export const cardData = (a: Actuator): CardData => {
  const top = topTorque(a);
  const mass = headline(a, "mass_g");
  const density = torqueDensity(a);
  const price = lowestPrice(a.prices);
  return {
    vendor: a.vendor,
    model: a.model,
    variant: a.variant,
    has3d: !!glb[a.id],
    photo: photos[a.id]?.src ?? null,
    specs: [
      { k: top?.basis === "stall" ? "Stall torque" : "Peak torque", v: top ? roundText(top.value) : "", u: top ? "N·m" : "" },
      { k: "Mass", v: mass ? roundText(mass.value) : "", u: mass ? "g" : "" },
      { k: "Density", v: density ? roundText(density.value).replace("~", "") : "", u: density ? "N·m/kg" : "" },
      { k: "Price, from", v: price ? money(price.amount, price.currency) : "", u: "" },
    ],
    tags: tagsOf(a).map((t) => ({ kind: t.kind, label: t.label })),
  };
};
