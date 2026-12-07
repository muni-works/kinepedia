// The masthead's find box index: every actuator, robot and vendor with a page, as
// { k: kind, t: title, s: what it is or who makes it, h: its address }. Built from the same
// records the pages are, fetched by the box the first time it is focused.
import type { APIRoute } from "astro";
import { actuators, vendors, shortVendor, vendorSlug } from "../lib/data";
import { robots } from "../lib/robots";
import { actuatorHref, robotHref, vendorHref } from "../lib/routes";

export type FindEntry = { k: "actuator" | "robot" | "vendor"; t: string; s: string; h: string };

export const GET: APIRoute = () => {
  const vendorName = new Map(vendors.map((v) => [v.slug, v.name]));
  const entries: FindEntry[] = [
    ...actuators.map((a) => ({ k: "actuator" as const, t: `${a.model}${a.variant ? ` ${a.variant}` : ""}`, s: shortVendor(vendorName.get(vendorSlug(a)) ?? a.vendor), h: actuatorHref(a.id) })),
    ...robots.map((r) => ({ k: "robot" as const, t: r.name, s: r.record ? shortVendor(r.record.vendor) : (r.maker ?? ""), h: robotHref(r.slug) })),
    ...vendors.map((v) => ({ k: "vendor" as const, t: v.name, s: "vendor", h: vendorHref(v.slug) })),
  ];
  return new Response(JSON.stringify(entries), { headers: { "content-type": "application/json" } });
};
