// Glossary terms that go with the "How it fits together" guides: concept entries, one or two plain sentences
// each. `topic` places the term on the glossary page; `guide` is the slug of the guide that covers it.
import type { Term } from "../glossary";

export const SYSTEMS_TERMS: Omit<Term, "slug">[] = [
  { term: "Joint", topic: "basics", text: "A place where two parts of a robot move against each other, turned or slid by an actuator. Each independent joint adds one degree of freedom.", guide: "degrees-of-freedom" },
  { term: "Kinematic chain", topic: "basics", text: "A run of links and joints from a fixed base to a tip, such as shoulder to wrist. Its joint count is the degrees of freedom the tip can use.", guide: "degrees-of-freedom" },
  { term: "End effector", topic: "robots", text: "Whatever sits at the end of a robot arm and touches the work: a gripper, a hand, a suction cup or a tool.", guide: "robot-hands" },
  { term: "Gripper", topic: "robots", text: "A simple end effector that closes two or three fingers on an object, usually driven by one actuator, so it adds one degree of freedom.", guide: "robot-hands" },
  { term: "Dexterous hand", topic: "robots", text: "A robot hand with several jointed fingers and a thumb, often with a dozen or more degrees of freedom, built to handle objects the way a person does.", guide: "robot-hands" },
  { term: "Reach", topic: "robots", text: "How far from its base an arm can place its end effector. Payload falls as reach grows, so a payload rating means little without it.", guide: "robot-payload" },
  { term: "Hot-swappable battery", topic: "robots", text: "A battery that can be changed without shutting the robot down, so runtime is limited by spare packs rather than by one charge.", guide: "robot-battery-life" },
];
