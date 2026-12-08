// Glossary terms that go with the "Buying a robot" guides: concept entries, one or two plain sentences
// each. `topic` places the term on the glossary page; `guide` is the slug of the guide that covers it.
import type { Term } from "../glossary";

export const ROBOT_TERMS: Omit<Term, "slug">[] = [
  { term: "Humanoid", topic: "robots", text: "A robot built roughly in the shape of a person: a head, a torso, two arms and, usually, two legs. Some humanoids roll on a wheeled base instead of walking.", guide: "how-to-choose-a-humanoid-robot" },
  { term: "Quadruped", topic: "robots", text: "A robot that walks on four legs, like a dog. Four legs make it more stable than a biped, so quadrupeds reached the market before walking humanoids did.", guide: "robot-availability" },
  { term: "Robot arm", topic: "robots", text: "A chain of joints ending in a gripper or tool, fixed to a table or a base. Also called a manipulator.", guide: "open-source-robots" },
  { term: "Dexterous hand", topic: "robots", text: "A robot hand with several jointed fingers that can grasp and move objects, as opposed to a simple two-finger gripper. Often sold as an option or in a higher edition.", guide: "how-to-choose-a-humanoid-robot" },
  { term: "EDU edition", topic: "robots", text: "A robot's developer edition, sold for research and teaching: it usually adds a computer for your own code, extra sensors and access to the low-level SDK. Some makers call it the developer or Pro edition.", guide: "robot-editions" },
  { term: "Buyer option", topic: "robots", text: "A part the buyer picks when ordering, such as one of two compute modules. A robot's page lists both choices under the one entry.", guide: "robot-editions" },
  { term: "Preorder", topic: "robots", text: "A robot you can reserve or pay for before it ships. The price and the delivery date may still change, and a deposit may or may not be refundable.", guide: "robot-availability" },
  { term: "Reseller listing", topic: "robots", text: "A price from a shop that sells the robot on the maker's behalf rather than from the maker itself. It can differ from the maker's price and may include import costs or a markup.", guide: "humanoid-robot-cost" },
  { term: "Open hardware", topic: "robots", text: "A machine whose design files are published for anyone to study, build and change, under a licence that allows it. Code alone, or a robot model for simulation, is not the whole design.", guide: "open-source-robots" },
  { term: "Bill of materials (BOM)", topic: "robots", text: "The list of every part needed to build a machine, with quantities and usually suppliers. An open-source robot's BOM is what turns its design files into a shopping list.", guide: "open-source-robots" },
];
