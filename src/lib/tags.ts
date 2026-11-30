// The tags shown with an actuator wherever it appears in full or in preview: its variant,
// drive type, QDD (worked out, see headline.ts) and interfaces. One list, so the actuator
// page and the hover card always agree.
import type { Actuator } from "./data";
import { isQdd, QDD_NOTE } from "./headline";
import { INTERFACES } from "./specs";

export type TagKind = "variant" | "drive" | "qdd" | "bus";
export type Tag = { kind: TagKind; label: string; title: string };

export const tagsOf = (a: Actuator): Tag[] => {
  const drive = a.transmission?.type && a.transmission.type !== "unknown" ? a.transmission.type : null;
  return [
    ...(a.variant ? [{ kind: "variant" as const, label: a.variant, title: "Variant" }] : []),
    { kind: "drive", label: drive ?? "drive not stated", title: "Transmission" },
    ...(isQdd(a) ? [{ kind: "qdd" as const, label: "QDD", title: QDD_NOTE }] : []),
    ...(a.interfaces ?? []).map((i) => ({ kind: "bus" as const, label: INTERFACES[i] ?? i, title: "Interface" })),
  ];
};

// a 12×12 line icon per kind, drawn with currentColor
export const TAG_ICON: Record<TagKind, string> = {
  variant: '<path d="M2 2h5l3 3v5H2z" />',
  drive: '<circle cx="6" cy="6" r="2" /><circle cx="6" cy="6" r="4.5" stroke-dasharray="2 1.6" />',
  qdd: '<path d="M2 9l3-3 2 2 3-4" />',
  bus: '<path d="M1 6h10M3 3v6M9 3v6" />',
};
