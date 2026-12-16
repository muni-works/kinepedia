// The masthead's find box index: every actuator, robot, hand, driver, vendor and part with a page, and every
// company a robot's supply chain names (its supplier page, lib/suppliers), as
// { k: kind, t: title, s: what it is or who makes it, h: its address }. Built from the same
// records the pages are, fetched by the box the first time it is focused.
import type { APIRoute } from "astro";
import { actuators, vendors, parts, shortVendor, vendorSlug } from "../lib/data";
import { suppliers } from "../lib/suppliers";
import { PART_KINDS } from "../lib/parts";
import { robots } from "../lib/robots";
import { teleop, nameOf, TELEOP_TYPE } from "../lib/teleop";
import { actuatorHref, driverHref, handHref, partHref, robotHref, supplierHref, teleopHref, vendorHref } from "../lib/routes";
import { hands, handModel, HAND_KIND_LABEL } from "../lib/hands";
import { drivers, driverModel, DRIVER_KIND_LABEL } from "../lib/drivers";

export type FindEntry = { k: "actuator" | "robot" | "hand" | "driver" | "teleop" | "vendor" | "part" | "supplier"; t: string; s: string; h: string };

export const findEntries = (): FindEntry[] => {
  const vendorName = new Map(vendors.map((v) => [v.slug, v.name]));
  const one = new Map(PART_KINDS.map((k) => [k.kind, k.one.toLowerCase()]));
  const entries: FindEntry[] = [
    ...actuators.map((a) => ({ k: "actuator" as const, t: `${a.model}${a.variant ? ` ${a.variant}` : ""}`, s: shortVendor(vendorName.get(vendorSlug(a)) ?? a.vendor), h: actuatorHref(a.id) })),
    ...robots.map((r) => ({ k: "robot" as const, t: r.name, s: r.record ? shortVendor(r.record.vendor) : (r.maker ?? ""), h: robotHref(r.slug) })),
    ...hands.map((x) => ({ k: "hand" as const, t: handModel(x), s: `${shortVendor(x.vendor)}, ${HAND_KIND_LABEL[x.kind] ?? x.kind}`, h: handHref(x.id) })),
    ...drivers.map((x) => ({ k: "driver" as const, t: driverModel(x), s: `${shortVendor(x.vendor)}, ${DRIVER_KIND_LABEL[x.kind] ?? x.kind}`, h: driverHref(x.id) })),
    ...teleop.map((t) => ({ k: "teleop" as const, t: nameOf(t), s: `${shortVendor(t.vendor)}, ${TELEOP_TYPE[t.type]}`, h: teleopHref(t.id) })),
    ...vendors.map((v) => ({ k: "vendor" as const, t: v.name, s: "vendor", h: vendorHref(v.slug) })),
    ...parts.map((x) => ({ k: "part" as const, t: x.name, s: [x.maker && shortVendor(x.maker), one.get(x.kind)].filter(Boolean).join(", "), h: partHref(x.id) })),
    // one line per company, under its name as its sources print it, and the line says which robots name it
    ...suppliers().map((x) => {
      const names = [...new Set(x.supplies.map((y) => y.robotName))];
      return { k: "supplier" as const, t: x.native ?? x.name, s: [x.native ? x.gloss : undefined, `supplies the ${names.join(" and ")}`].filter(Boolean).join(", "), h: supplierHref(x.slug) };
    }),
  ];
  return entries;
};

export const GET: APIRoute = () => new Response(JSON.stringify(findEntries()), { headers: { "content-type": "application/json" } });
