// Learn guides: how it fits together. Each guide's page is src/pages/learn/<slug>.astro.
// `about` is worked out from the same rows the guide draws (lib/systems), so a robot or actuator
// that a guide's table names links back to it.
import type { Guide } from "./types";
import { ABOUT } from "../systems";

export const SYSTEMS_GUIDES: Guide[] = [
  {
    category: "systems",
    slug: "degrees-of-freedom",
    title: "What are degrees of freedom (DOF) in a robot?",
    description: "What a degree of freedom is, how a humanoid's count splits across legs, arms, waist, head and hands, and the DOF makers state for the robots on record.",
    topics: [],
    about: ABOUT.dof(),
  },
  {
    category: "systems",
    slug: "actuators-in-robots",
    title: "Which actuators are in which robots",
    description: "The actuators robot makers name, joint by joint, joined from robot and actuator records, and what kind of actuator sits at hips, knees, wrists and necks.",
    topics: [],
    about: ABOUT.actuators(),
  },
  {
    category: "systems",
    slug: "robot-hands",
    title: "Dexterous hands vs grippers on robots",
    description: "What dexterous hands and grippers are each for, how hands change a robot's DOF count, and what the robots on record carry at the end of their arms, by source.",
    topics: [],
    about: ABOUT.hands(),
  },
  {
    category: "systems",
    slug: "robot-battery-life",
    title: "Robot battery life and runtime claims: how to read them",
    description: "What makers state about battery capacity and runtime, why runtime figures rarely compare, and the battery and runtime claims on record with their conditions.",
    topics: [],
    about: ABOUT.battery(),
  },
  {
    category: "systems",
    slug: "robot-payload",
    title: "Robot payload and reach: what payload ratings mean",
    description: "What a payload rating means for robot arms and humanoids: per arm or both, rated or peak, at what reach, with every payload claim on record and its conditions.",
    topics: [],
    about: ABOUT.payload(),
  },
];
