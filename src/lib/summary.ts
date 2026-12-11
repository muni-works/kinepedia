// One or two plain sentences that say what a page is about, built only from what is on record.
// They are the lede under a detail page's title and its description for search.
import { shortVendor, type Actuator, type Part, type PartKind, type RobotRecord } from "./data";
import { headline, topTorque } from "./headline";
import { lowestPrice, money } from "./price";
import { roundText } from "./round";
import { TYPE_LABEL } from "./robots";

const list = (xs: string[]) => (xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const plain = (s: string) => s.replace("~", "about ");

// what each type of robot is, in a clause
const TYPE_MEANS: Record<string, string> = {
  // some walk on two legs, some roll on a wheeled base; the records don't say which, so neither is claimed
  humanoid: "a robot built in human form",
  quadruped: "a robot that walks on four legs",
  arm: "a jointed arm that reaches and handles objects",
  exoskeleton: "a powered frame worn on the body to assist movement",
  mobile_manipulator: "one or more arms on a wheeled base",
};

/** "the Unitree G1 is a humanoid robot, listed from $13500. It stands …" */
export const robotSummary = (rec: RobotRecord, name: string, joints: number): string => {
  const v = (k: string, scale = 1) => {
    const h = rec.specs ? headline(rec, k) : null;
    return h ? plain(roundText(h.value * scale)) : null;
  };
  const price = lowestPrice(rec.prices);
  const type = rec.type === "other" ? "robot" : rec.type === "arm" ? "robot arm" : rec.type === "exoskeleton" ? "exoskeleton" : `${TYPE_LABEL[rec.type]} robot`;
  const first = `The ${shortVendor(rec.vendor)} ${name} is ${/^[aeiou]/i.test(type) ? "an" : "a"} ${type}${TYPE_MEANS[rec.type] ? `, ${TYPE_MEANS[rec.type]}` : ""}${price ? `${TYPE_MEANS[rec.type] ? "," : ""} listed from ${money(price.amount, price.currency)}` : ""}.`;
  const [height, mass, dof] = [v("height_mm", 0.1), v("mass_kg"), v("dof")];
  const body = [height && `stands ${height} cm`, mass && `weighs ${mass} kg`, dof && `has ${dof} joints`].filter(Boolean) as string[];
  const board = (["chips", "sensors", "models", "software"] as PartKind[]).filter((k) => rec[k]?.length);
  const inside = [joints > 0 && "the actuators in its joints", board.length > 0 && `its ${list(board)}`].filter(Boolean) as string[];
  return [first, body.length && `It ${list(body)}.`, inside.length && `This page lists ${list(inside)}, each with its source.`].filter(Boolean).join(" ");
};

/** "the Unitree G1-29 … is a robot actuator with 120 N·m peak torque …" */
export const actuatorSummary = (a: Actuator, usedIn: string[]): string => {
  const top = topTorque(a);
  const v = (k: string) => {
    const h = headline(a, k);
    return h ? plain(roundText(h.value)) : null;
  };
  const price = lowestPrice(a.prices);
  const [ratio, mass] = [v("gear_ratio"), v("mass_g")];
  const facts = [top && `${plain(roundText(top.value))} N·m ${top.basis === "stall" ? "stall" : "peak"} torque`, ratio && `a ${ratio}:1 gear ratio`, mass && `a mass of ${mass} g`].filter(Boolean) as string[];
  const first = `The ${a.vendor} ${a.model}${a.variant ? ` ${a.variant}` : ""} is a robot actuator, a motor, gearbox, position sensor and driver in one unit that moves a joint${facts.length ? "." : ""}${facts.length ? ` It has ${list(facts)}` : ""}${price ? `${facts.length ? " and is" : ", "} listed from ${money(price.amount, price.currency)}` : ""}.`;
  return [first, usedIn.length && `It's used in the ${list(usedIn.slice(0, 3))}${usedIn.length > 3 ? ` and ${usedIn.length - 3} more` : ""}.`, "Every value here links to the source it comes from."].filter(Boolean).join(" ");
};

const WHAT: Record<PartKind, { one: string; verb: string }> = {
  chips: { one: "chip or compute module", verb: "carry" },
  sensors: { one: "sensor", verb: "carry" },
  models: { one: "AI model", verb: "run" },
  software: { one: "piece of software", verb: "run" },
};

/** "Jetson Orin NX is a chip or compute module from NVIDIA. 10 robots in the database carry it, …" */
export const partSummary = (p: Part, robots: string[]): string => {
  const w = WHAT[p.kind];
  const n = robots.length;
  const verb = n === 1 ? (w.verb === "carry" ? "carries" : "runs") : w.verb;
  const names = n ? `${n > 3 ? "including" : "namely"} the ${list(robots.slice(0, 3))}` : "";
  const a = /^[aeiou]/i.test(w.one) ? "an" : "a";
  const used = n ? `${count(n, "robot")} in the database ${verb} ${p.generic ? "one whose make and model the maker doesn't name" : "it by the maker's own account"}, ${names}.` : "";
  // what it is comes first: the record's own sentence, or the plain kind of thing it is
  const what = p.about ?? (p.generic ? `${p.name} here is a kind of ${w.one}, not one product.` : `${p.name} is ${a} ${w.one}${p.maker ? ` from ${p.maker}` : ""}.`);
  return [what, used].filter(Boolean).join(" ");
};

/** a vendor with no written summary: what it makes that is on record */
export const vendorSummary = (name: string, actuators: number, robots: number, teleop = 0, hands = 0, drivers = 0): string => {
  const makes = [actuators && count(actuators, "actuator"), robots && count(robots, "robot"), hands && count(hands, "hand"), drivers && count(drivers, "motor driver"), teleop && count(teleop, "teleop device")].filter(Boolean) as string[];
  return `${name} makes ${list(makes)} in the database, listed here with prices, specs and sources.`;
};
