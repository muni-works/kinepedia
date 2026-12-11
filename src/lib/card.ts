// What an actuator's preview card shows: its name, studio photo, four headline specs (always the
// same four, blank where a value is missing) and its tags. One builder, so the floating card
// (HoverCard) and the cards placed on a robot's plate (ActuatorCard) always agree.
import type { Actuator } from "./data";
import { robots, TYPE_LABEL, TYPE_ICON, AVAILABILITY_WORD } from "./robots";
import { vendors, vendorRecords, parts, actuators, vendorSlug, shortVendor } from "./data";
import { PART_KINDS, robotsOf } from "./parts";
import { TAG_ICON } from "./tags";
import { actuatorHref, driverHref, handHref, robotHref, vendorHref, partHref } from "./routes";
import { drivers, driverName, spec as driverSpec, voltText, busLabels as driverBuses, DRIVER_KIND_LABEL, DRIVER_KIND_ICON, type Driver } from "./drivers";
import { hands, handName, spec as handSpec, forcePerKg, HAND_KIND_LABEL, HAND_KIND_ICON, type Hand } from "./hands";
import { robotPic, handPic, driverPic, onWhite, fills, backdrop } from "./pics";
import { topTorque, headline, torqueDensity } from "./headline";
import { tagsOf } from "./tags";
import { roundText } from "./round";
import { lowestPrice, money } from "./price";
import { teleop, teleopPic, fullName, specText, trackingWords, hapticWords, TELEOP_TYPE, TELEOP_ICON, STATUS_LABEL } from "./teleop";
import { teleopHref } from "./routes";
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

// ---------- previews of every kind of record, for the hover card on any table ----------


/** what the hover card shows for one page: name bar, picture (or none), up to four specs, tags */
export type Preview = {
  title: string;
  /** a picture, and whether it is a studio shot on white (drawn with multiply into the card); a
   *  photo with its own ground fills the stage, edge to edge, on a backdrop of its edge colours */
  photo: { src: string; blend: boolean; cover?: boolean; ground?: string } | null;
  /** false: the card has no picture area at all (vendors); true with no photo: "no photo published" */
  stage: boolean;
  specs: { k: string; v: string; u: string }[];
  /** a tag's icon is the inside of an svg of the given box */
  tags: { label: string; icon?: string; box?: number }[];
};

/** the picture area's shape, width / height, about the same in a hover card and on a shelf */
const STAGE = 1.5;

const englishName = (name: string) => name.replace(/\s*[(（][^)）]*[)）]$/, "");

const actuatorPreview = (d: CardData): Preview => ({
  title: `${d.vendor} ${d.model}${d.variant ? ` ${d.variant}` : ""}`,
  photo: d.photo ? { src: d.photo, blend: true } : null,
  stage: true,
  specs: d.specs,
  tags: d.tags.map((t) => ({ label: t.label, icon: TAG_ICON[t.kind as keyof typeof TAG_ICON], box: 12 })),
});

const robotPreview = (r: (typeof robots)[number]): Preview => {
  const rec = r.record!;
  const spec = (k: string) => (rec.specs ? headline(rec, k) : null);
  const height = spec("height_mm");
  const mass = spec("mass_kg");
  const dof = spec("dof");
  const price = lowestPrice(rec.prices);
  const pic = robotPic(r.slug);
  const blend = !!pic && onWhite(pic);
  const cover = !!pic && fills(pic);
  return {
    title: `${shortVendor(rec.vendor)} ${r.name}`,
    photo: pic ? { src: pic.src, blend, cover, ground: blend || cover ? undefined : backdrop(pic, STAGE) } : null,
    stage: true,
    specs: [
      { k: "Price, from", v: price ? money(price.amount, price.currency) : "", u: "" },
      { k: "Height", v: height ? roundText(height.value / 10) : "", u: height ? "cm" : "" },
      { k: "Mass", v: mass ? roundText(mass.value) : "", u: mass ? "kg" : "" },
      { k: "Joints", v: dof ? roundText(dof.value) : "", u: "" },
    ],
    tags: [
      { label: TYPE_LABEL[rec.type] ?? rec.type, icon: TYPE_ICON[rec.type] ?? TYPE_ICON.other, box: 16 },
      { label: AVAILABILITY_WORD[rec.availability.status] ?? rec.availability.status },
    ],
  };
};

const handPreview = (h: Hand): Preview => {
  const v = (k: string) => handSpec(h, k);
  const price = lowestPrice(h.prices);
  const pic = handPic(h.id);
  const blend = !!pic && onWhite(pic);
  const cover = !!pic && fills(pic);
  const grip = h.kind !== "dexterous_hand";
  const force = v(grip ? "grip_force_n" : "fingertip_force_n");
  const joints = v("actuated_dof");
  const mass = v("mass_g");
  const fpk = forcePerKg(h);
  return {
    title: handName(h),
    photo: pic ? { src: pic.src, blend, cover, ground: blend || cover ? undefined : backdrop(pic, STAGE) } : null,
    stage: true,
    specs: [
      { k: "Price, from", v: price ? money(price.amount, price.currency) : "", u: "" },
      grip ? { k: "Grip force", v: force ? roundText(force.value) : "", u: force ? "N" : "" } : { k: "Actuated joints", v: joints ? roundText(joints.value) : "", u: "" },
      grip ? { k: "Stroke", v: v("stroke_mm") ? roundText(v("stroke_mm")!.value) : "", u: v("stroke_mm") ? "mm" : "" } : { k: "Fingertip force", v: force ? roundText(force.value) : "", u: force ? "N" : "" },
      mass ? { k: "Mass", v: roundText(mass.value), u: "g" } : { k: "Fingertip force per kg", v: fpk ? roundText(fpk) : "", u: fpk ? "N/kg" : "" },
    ],
    tags: [
      { label: HAND_KIND_LABEL[h.kind] ?? h.kind, icon: HAND_KIND_ICON[h.kind], box: 16 },
      { label: AVAILABILITY_WORD[h.availability.status] ?? h.availability.status },
    ],
  };
};

const driverPreview = (d: Driver): Preview => {
  const v = (k: string) => driverSpec(d, k);
  const price = lowestPrice(d.prices);
  const pic = driverPic(d.id);
  const blend = !!pic && onWhite(pic);
  const cover = !!pic && fills(pic);
  const volt = voltText(d);
  const cont = v("continuous_current_a");
  const peak = v("peak_current_a");
  const buses = driverBuses(d);
  return {
    title: driverName(d),
    photo: pic ? { src: pic.src, blend, cover, ground: blend || cover ? undefined : backdrop(pic, STAGE) } : null,
    stage: true,
    specs: [
      { k: "Price, from", v: price ? money(price.amount, price.currency) : "", u: "" },
      { k: "Voltage", v: volt ?? "", u: volt ? "V" : "" },
      cont ? { k: "Continuous current", v: roundText(cont.value), u: "A" } : { k: "Peak current", v: peak ? roundText(peak.value) : "", u: peak ? "A" : "" },
      { k: "Bus", v: buses.slice(0, 3).join(", "), u: "" },
    ],
    tags: [
      { label: DRIVER_KIND_LABEL[d.kind] ?? d.kind, icon: DRIVER_KIND_ICON[d.kind], box: 16 },
      { label: AVAILABILITY_WORD[d.availability.status] ?? d.availability.status },
    ],
  };
};

const vendorPreview = (v: (typeof vendors)[number]): Preview => {
  const facts = vendorRecords[v.slug]?.facts;
  const based = facts?.headquarters?.[0]?.value;
  const year = facts?.founded?.[0]?.value.match(/\b(1[89]|20)\d{2}\b/)?.[0];
  const made = actuators.filter((a) => vendorSlug(a) === v.slug).length;
  const built = robots.filter((r) => r.vendor === v.slug).length;
  const handsMade = hands.filter((h) => h.id.split("/")[0] === v.slug).length;
  const gear = teleop.filter((t) => t.id.split("/")[0] === v.slug).length;
  const driversMade = drivers.filter((d) => d.id.split("/")[0] === v.slug).length;
  return {
    title: englishName(v.name),
    photo: null,
    stage: false,
    specs: [
      { k: "Based in", v: based?.split(",").map((s) => s.trim()).filter((s, i, xs) => i === 0 || i === xs.length - 1).join(", ") ?? "", u: "" },
      { k: "Since", v: year ?? "", u: "" },
      { k: "Actuators", v: made ? String(made) : "", u: "" },
      { k: "Robots", v: built ? String(built) : "", u: "" },
    ],
    tags: [made && "actuators", built && "robots", handsMade && "hands", driversMade && "drivers", gear && "teleop"].filter((x): x is string => !!x).map((label) => ({ label })),
  };
};

const ONE = new Map(PART_KINDS.map((k) => [k.kind, k.one]));
const partPreview = (p: (typeof parts)[number]): Preview => {
  const carried = robotsOf(p).length;
  return {
    title: p.name,
    photo: p.photo ? { src: p.photo.src, blend: p.photo.kind !== "example" } : null,
    stage: true,
    specs: [
      { k: "Maker", v: p.maker ? shortVendor(p.maker) : "", u: "" },
      { k: "In robots", v: carried ? String(carried) : "", u: "" },
    ],
    tags: [{ label: ONE.get(p.kind) ?? p.kind }, ...(p.generic ? [{ label: "a kind, not a model" }] : [])],
  };
};

const teleopPreview = (t: (typeof teleop)[number]): Preview => {
  const pic = teleopPic(t);
  const blend = !!pic && onWhite(pic);
  const cover = !!pic && fills(pic);
  const price = lowestPrice(t.prices);
  const how = trackingWords(t);
  const feel = hapticWords(t);
  return {
    title: fullName(t),
    photo: pic ? { src: pic.src, blend, cover, ground: blend || cover ? undefined : backdrop(pic, STAGE) } : null,
    stage: true,
    specs: [
      { k: "Price, from", v: price ? money(price.amount, price.currency) : "", u: "" },
      { k: "Tracking", v: how.join(", "), u: "" },
      { k: "Haptics", v: feel.join(", "), u: "" },
      { k: "Drives", v: t.drives?.length ? String(t.drives.length) : "", u: t.drives?.length ? (t.drives.length === 1 ? "robot or hand" : "robots, hands") : "" },
    ],
    tags: [{ label: TELEOP_TYPE[t.type], icon: TELEOP_ICON[t.type], box: 16 }, { label: STATUS_LABEL[t.availability.status] ?? t.availability.status }],
  };
};

/** every record page's preview, keyed by its address */
let previews: Record<string, Preview> | undefined;
export const allPreviews = (): Record<string, Preview> =>
  (previews ??= Object.fromEntries([
    ...actuators.map((a) => [actuatorHref(a.id), actuatorPreview(cardData(a))] as const),
    ...robots.filter((r) => r.record).map((r) => [robotHref(r.slug), robotPreview(r)] as const),
    ...hands.map((h) => [handHref(h.id), handPreview(h)] as const),
    ...drivers.map((d) => [driverHref(d.id), driverPreview(d)] as const),
    ...vendors.map((v) => [vendorHref(v.slug), vendorPreview(v)] as const),
    ...parts.map((p) => [partHref(p.id), partPreview(p)] as const),
    ...teleop.map((t) => [teleopHref(t.id), teleopPreview(t)] as const),
  ]));
