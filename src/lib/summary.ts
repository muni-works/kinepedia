// One or two plain sentences that say what a page is about, built only from what is on record.
// They are the lede under a detail page's title and its description for search.
import { shortVendor, type Actuator, type Part, type PartKind, type RobotRecord } from "./data";
import { headline, topTorque } from "./headline";
import { lowestPrice, money } from "./price";
import { roundText } from "./round";
import { TYPE_LABEL } from "./robots";
import { isZh, list as listIn } from "./i18n";
import { vendorLocal } from "./names";
import { vendorSlug } from "./data";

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
  if (isZh()) return robotSummaryZh(rec, name, joints, v, price ? money(price.amount, price.currency) : null);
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
  if (isZh()) return actuatorSummaryZh(a, usedIn, top, ratio, mass, price ? money(price.amount, price.currency) : null);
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
  if (isZh()) return partSummaryZh(p, robots);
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

/** what a vendor makes that is on record, as a list: "3 actuators and 1 robot" / "3 款执行器和 1 款机器人" */
export const vendorMakes = (actuators: number, robots: number, teleop = 0, hands = 0, drivers = 0): string => {
  if (isZh()) return listIn([actuators && `${actuators} 款执行器`, robots && `${robots} 款机器人`, hands && `${hands} 款机械手`, drivers && `${drivers} 款电机驱动器`, teleop && `${teleop} 款遥操作设备`].filter(Boolean) as string[]);
  return list([actuators && count(actuators, "actuator"), robots && count(robots, "robot"), hands && count(hands, "hand"), drivers && count(drivers, "motor driver"), teleop && count(teleop, "teleop device")].filter(Boolean) as string[]);
};

/** a vendor with no written summary: what it makes that is on record */
export const vendorSummary = (name: string, actuators: number, robots: number, teleop = 0, hands = 0, drivers = 0): string => {
  const makes = vendorMakes(actuators, robots, teleop, hands, drivers);
  if (isZh()) return `${name} 在数据库中有 ${makes}，本页列出其价格、参数和来源。`;
  return `${name} makes ${makes} in the database, listed here with prices, specs and sources.`;
};

// ---------- zh ----------
// The same sentences in Chinese, written whole rather than pieced from the English: articles, plurals
// and "and" lists don't carry over. Every figure the English sentence carries is here too, untouched
// (scripts/check-zh.ts compares them). "~" reads 约 ("about").

const plainZh = (s: string) => s.replace("~", "约 ");

const TYPE_ZH: Record<string, string> = {
  humanoid: "人形机器人",
  quadruped: "四足机器人",
  arm: "机械臂",
  exoskeleton: "外骨骼",
  mobile_manipulator: "移动操作机器人",
  other: "机器人",
};
const TYPE_MEANS_ZH: Record<string, string> = {
  humanoid: "即按人体形态打造的机器人",
  quadruped: "即用四条腿行走的机器人",
  arm: "即能够伸展并抓取、操作物体的多关节手臂",
  exoskeleton: "即穿戴在身上、辅助人体运动的动力框架",
  mobile_manipulator: "即装在轮式底盘上的一条或多条机械臂",
};
const BOARD_ZH: Record<PartKind, string> = { chips: "芯片", sensors: "传感器", models: "AI 模型", software: "软件" };

const robotSummaryZh = (rec: RobotRecord, name: string, joints: number, v: (k: string, scale?: number) => string | null, price: string | null): string => {
  const vendor = vendorLocal(rec.id.split("/")[0], shortVendor(rec.vendor));
  const means = TYPE_MEANS_ZH[rec.type];
  const first = `${vendor} ${name} 是一款${TYPE_ZH[rec.type] ?? "机器人"}${means ? `，${means}` : ""}${price ? `，标价 ${price} 起` : ""}。`;
  const [height, mass, dof] = [v("height_mm", 0.1), v("mass_kg"), v("dof")].map((x) => x && plainZh(x.replace(/^about /, "~")));
  const body = [height && `身高 ${height} cm`, mass && `重 ${mass} kg`, dof && `共有 ${dof} 个关节`].filter(Boolean) as string[];
  const board = (["chips", "sensors", "models", "software"] as PartKind[]).filter((k) => rec[k]?.length).map((k) => BOARD_ZH[k]);
  const inside = [joints > 0 && "其关节中的执行器", board.length > 0 && `其${listIn(board)}`].filter(Boolean) as string[];
  return [first, body.length && `它${body.join("，")}。`, inside.length && `本页列出${listIn(inside)}，每项均注明来源。`].filter(Boolean).join("");
};

const actuatorSummaryZh = (a: Actuator, usedIn: string[], top: ReturnType<typeof topTorque>, ratio: string | null, mass: string | null, price: string | null): string => {
  const name = `${vendorLocal(vendorSlug(a), a.vendor)} ${a.model}${a.variant ? ` ${a.variant}` : ""}`;
  const z = (s: string | null) => s && plainZh(s.replace(/^about /, "~"));
  const facts = [top && `${z(roundText(top.value))} N·m 的${top.basis === "stall" ? "堵转" : "峰值"}扭矩`, ratio && `${z(ratio)}:1 的减速比`, mass && `${z(mass)} g 的质量`].filter(Boolean) as string[];
  const first = `${name} 是一款机器人执行器（关节模组），即把电机、减速器、位置传感器和驱动器集成为一体、用来驱动关节的单元。`;
  const have = facts.length ? `它具有 ${listIn(facts)}${price ? `，标价 ${price} 起` : ""}。` : price ? `标价 ${price} 起。` : "";
  const more = usedIn.length > 3 ? `等，另有 ${usedIn.length - 3} 款` : "";
  const used = usedIn.length ? `它用于 ${usedIn.slice(0, 3).join("、")}${more}。` : "";
  return [first, have, used, "本页每个数值都链接到其出处。"].filter(Boolean).join("");
};

const WHAT_ZH: Record<PartKind, string> = { chips: "芯片或计算模块", sensors: "传感器", models: "AI 模型", software: "软件" };

// A part's own sentence (`about`) is record text, kept as written; the zh sentences are what's
// templated around it. A part with no `about` gets the plain kind of thing it is.
const partSummaryZh = (p: Part, robots: string[]): string => {
  const n = robots.length;
  const verb = p.kind === "models" || p.kind === "software" ? "运行" : "搭载";
  const what = p.about ?? (p.generic ? `这里的 ${p.name} 指一类${WHAT_ZH[p.kind]}，而非某一款产品。` : `${p.name} 是一款${p.maker ? `由 ${p.maker} 推出的` : ""}${WHAT_ZH[p.kind]}。`);
  const names = `${n > 3 ? "包括" : "即"} ${listIn(robots.slice(0, 3))}${n > 3 ? " 等" : ""}`;
  const used = n ? `数据库中有 ${n} 款机器人${p.generic ? `${verb}此类${WHAT_ZH[p.kind]}，但厂商未说明其品牌和型号` : `${verb}它（据厂商自述）`}，${names}。` : "";
  return [what, used].filter(Boolean).join(p.about ? " " : "");
};
