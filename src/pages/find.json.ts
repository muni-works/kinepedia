// The masthead's find box index: every actuator, robot, hand, driver, vendor and part with a page, and every
// company a robot's supply chain names (it has no page, so it opens the robot's, at its line), as
// { k: kind, t: title, s: what it is or who makes it, h: its address }. Built from the same
// records the pages are, fetched by the box the first time it is focused.
import type { APIRoute } from "astro";
import { actuators, vendors, parts, shortVendor, vendorSlug } from "../lib/data";
import { namedSuppliers } from "../lib/graph";
import { PART_KINDS } from "../lib/parts";
import { robots } from "../lib/robots";
import { teleop, nameOf, TELEOP_TYPE } from "../lib/teleop";
import { actuatorHref, driverHref, handHref, partHref, robotHref, teleopHref, vendorHref } from "../lib/routes";
import { hands, handModel, HAND_KIND_LABEL } from "../lib/hands";
import { drivers, driverModel, DRIVER_KIND_LABEL } from "../lib/drivers";

export type FindEntry = { k: "actuator" | "robot" | "hand" | "driver" | "teleop" | "vendor" | "part" | "supplier"; t: string; s: string; h: string };

export const GET: APIRoute = () => {
  const vendorName = new Map(vendors.map((v) => [v.slug, v.name]));
  const one = new Map(PART_KINDS.map((k) => [k.kind, k.one.toLowerCase()]));
  // one line per company: the first robot that names it opens, and the line says which robots do
  const suppliers = new Map<string, { t: string; gloss?: string; h: string; robots: string[] }>();
  for (const r of robots) {
    if (!r.record) continue;
    for (const x of namedSuppliers(r.record, shortVendor(r.record.vendor))) {
      const had = suppliers.get(x.name);
      if (had) had.robots.push(r.name);
      else suppliers.set(x.name, { t: x.name, gloss: x.gloss, h: `${robotHref(r.slug)}#${x.anchor}`, robots: [r.name] });
    }
  }
  const entries: FindEntry[] = [
    ...actuators.map((a) => ({ k: "actuator" as const, t: `${a.model}${a.variant ? ` ${a.variant}` : ""}`, s: shortVendor(vendorName.get(vendorSlug(a)) ?? a.vendor), h: actuatorHref(a.id) })),
    ...robots.map((r) => ({ k: "robot" as const, t: r.name, s: r.record ? shortVendor(r.record.vendor) : (r.maker ?? ""), h: robotHref(r.slug) })),
    ...hands.map((x) => ({ k: "hand" as const, t: handModel(x), s: `${shortVendor(x.vendor)}, ${HAND_KIND_LABEL[x.kind] ?? x.kind}`, h: handHref(x.id) })),
    ...drivers.map((x) => ({ k: "driver" as const, t: driverModel(x), s: `${shortVendor(x.vendor)}, ${DRIVER_KIND_LABEL[x.kind] ?? x.kind}`, h: driverHref(x.id) })),
    ...teleop.map((t) => ({ k: "teleop" as const, t: nameOf(t), s: `${shortVendor(t.vendor)}, ${TELEOP_TYPE[t.type]}`, h: teleopHref(t.id) })),
    ...vendors.map((v) => ({ k: "vendor" as const, t: v.name, s: "vendor", h: vendorHref(v.slug) })),
    ...parts.map((x) => ({ k: "part" as const, t: x.name, s: [x.maker && shortVendor(x.maker), one.get(x.kind)].filter(Boolean).join(", "), h: partHref(x.id) })),
    ...[...suppliers.values()].map((x) => ({ k: "supplier" as const, t: x.t, s: [x.gloss, `named for the ${x.robots.join(" and ")}`].filter(Boolean).join(", "), h: x.h })),
  ];
  return new Response(JSON.stringify(entries), { headers: { "content-type": "application/json" } });
};
