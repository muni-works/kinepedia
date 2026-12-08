// Learn guides: buying a robot. Each guide's page is src/pages/learn/<slug>.astro.
// Figures in these guides are worked out from the robot records in src/lib/guides/robot-data.ts.
import type { Guide } from "./types";
import { humanoids, openRobots, unitreeRobots, robotPath, jointParts, eduEntries, optionEntries } from "./robot-data";
import { partById } from "../parts";
import { robots } from "../robots";
import { actuatorHref, partHref, vendorHref } from "../routes";

// the part pages the editions guide names: every part in a Unitree EDU-only entry or buyer option
const eduParts = [
  ...new Set(
    unitreeRobots
      .flatMap((r) => [...eduEntries(r), ...optionEntries(r)])
      .flatMap((e) => (e.entry.options ? e.entry.options.map((o) => o.part) : e.entry.part ? [e.entry.part] : []))
      .filter((id) => partById.has(id))
      .map(partHref),
  ),
];
const paths = (rs: { slug: string }[]) => rs.map((r) => robotPath(r.slug));

export const ROBOT_GUIDES: Guide[] = [
  {
    category: "robots",
    slug: "how-to-choose-a-humanoid-robot",
    title: "How to choose a humanoid robot",
    description: "What height, mass, payload, degrees of freedom, battery life and hands mean for what a humanoid can do, and what to check before you buy one.",
    topics: [],
    about: ["/robots/", partHref("sensors/tactile-sensor"), ...paths(humanoids)],
  },
  {
    category: "robots",
    slug: "humanoid-robot-cost",
    title: "How much does a humanoid robot cost?",
    description: "Humanoid robot prices from the sourced listings on record, what separates a low-cost humanoid from an industrial one, and what a listed price leaves out.",
    topics: [],
    about: ["/robots/", ...paths(humanoids.filter((r) => r.record!.prices?.length))],
  },
  {
    category: "robots",
    slug: "robot-availability",
    title: "Robot availability: what on sale and preorder mean",
    description: "What each availability status on a robot means, how many robots on record carry it, and why on sale does not always mean a robot ships this month.",
    topics: [],
    about: ["/robots/", ...paths(robots)],
  },
  {
    category: "robots",
    slug: "robot-editions",
    title: "Base vs EDU edition: what you can program on a robot",
    description: "What a robot's base, EDU and developer editions let you program, and what the higher editions add in compute, sensors and SDK access, with Unitree's line.",
    topics: [],
    about: ["/robots/", "/chips/", vendorHref("unitree"), ...paths(unitreeRobots), ...eduParts],
  },
  {
    category: "robots",
    slug: "open-source-robots",
    title: "Open-source robots you can build",
    description: "Which robots on record are open source, what each one publishes (code, robot models, CAD, papers), and what the actuators they are built from cost.",
    topics: [],
    about: ["/robots/", ...paths(openRobots), ...jointParts(openRobots).map((a) => actuatorHref(a.id))],
  },
];
