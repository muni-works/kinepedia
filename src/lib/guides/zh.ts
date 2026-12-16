// The zh titles and one-line descriptions of the Learn guides that have a zh copy, keyed by slug.
// A guide's zh body is its own page, src/pages/zh/learn/<slug>.astro, written by hand (never
// machine-translated at build or run time) from the same computed values as the English page. The
// slug must also be in ZH_GUIDES (lib/editions.ts); scripts/check-zh.ts fails the build when the two
// lists or the built pages disagree, and when a zh guide's figures or links differ from the English.
// Like the catalog, a title or description carries every figure its English has and no other.
// Each category keeps its own (lib/guides/zh-<category>.ts), like the English registry.
import { ACTUATORS_ZH } from "./zh-actuators.js";
import { ROBOTS_ZH } from "./zh-robots.js";
import { ON_BOARD_ZH } from "./zh-on-board.js";
import { SOFTWARE_ZH } from "./zh-software.js";
import { SYSTEMS_ZH } from "./zh-systems.js";

export const GUIDES_ZH: Record<string, { title: string; description: string }> = { ...ROBOTS_ZH, ...ON_BOARD_ZH, ...SOFTWARE_ZH, ...SYSTEMS_ZH, ...ACTUATORS_ZH };
