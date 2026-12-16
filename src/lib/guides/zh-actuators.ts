// zh titles and descriptions for the "actuators" guides that have a zh copy (merged in lib/guides/zh.ts)
export const ACTUATORS_ZH: Record<string, { title: string; description: string }> = {
  "torque-ratings": {
    title: "峰值、额定与堵转扭矩：数据手册里的扭矩是什么意思",
    description: "为什么一款执行器有三个扭矩值，各自受什么限制，以及为什么两家厂商的数字很少能直接比较。",
  },
  "choosing-an-actuator": {
    title: "如何为机器人关节选择执行器",
    description: "先算出关节需要的扭矩、转速和重量，再按电压、总线和减速方式缩小范围；附带一个检索本站数据库的计算器。",
  },
  "quasi-direct-drive": {
    title: "什么是准直驱（QDD）执行器？",
    description: "低减速比、反向驱动性和力控制：QDD 是什么意思，它牺牲了什么，以及哪些执行器符合条件。",
  },
  "gear-types": {
    title: "行星、谐波、摆线和直齿轮减速器对比",
    description: "常见的执行器减速器在减速比、回程间隙、反向驱动性和尺寸上有何不同，附本站数据库中的数据。",
  },
  "torque-density": {
    title: "扭矩密度：按每千克比较执行器",
    description: "扭矩密度衡量的是什么，本站如何计算，它的局限，以及哪些执行器领先。",
  },
  "communication-buses": {
    title: "CAN、CAN FD、EtherCAT、RS-485 还是 TTL：如何选择总线",
    description: "执行器与控制器通信所用的链路，它们在速度、接线和工具链上有何不同，以及各家厂商用的是哪种。",
  },
  "reading-datasheets": {
    title: "如何阅读执行器数据手册",
    description: "逐一解释数据手册中的常见字段，以及厂商对同一个量的不同叫法。",
  },
};
