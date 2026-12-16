// zh titles and descriptions for the "systems" guides that have a zh copy (merged in lib/guides/zh.ts)
export const SYSTEMS_ZH: Record<string, { title: string; description: string }> = {
  "degrees-of-freedom": {
    title: "什么是机器人的自由度（DOF）？",
    description: "什么是自由度，人形机器人的自由度如何分布在腿、手臂、腰、头和手上，以及本站收录的机器人由厂商标明的自由度。",
  },
  "actuators-in-robots": {
    title: "哪些执行器用在哪些机器人上",
    description: "机器人厂商逐个关节点名的执行器，由机器人记录和执行器记录对照得出，以及髋、膝、腕和颈部各用什么样的执行器。",
  },
  "robot-hands": {
    title: "机器人上的灵巧手与夹爪",
    description: "灵巧手和夹爪各自适合做什么，手部如何改变机器人的自由度数，以及本站收录的机器人在手臂末端装了什么（按来源）。",
  },
  "robot-battery-life": {
    title: "机器人电池续航与续航时间声明：如何解读",
    description: "厂商对电池容量和续航时间给出了哪些说法，为什么续航数字很难直接比较，以及本站收录的电池和续航声明及其条件。",
  },
  "robot-payload": {
    title: "机器人负载与工作半径：负载额定值意味着什么",
    description: "负载额定值对机械臂和人形机器人意味着什么：单臂还是双臂、额定还是峰值、在多大工作半径下，并列出本站收录的每条负载声明及其条件。",
  },
};
