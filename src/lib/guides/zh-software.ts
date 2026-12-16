// zh titles and descriptions for the "software" guides that have a zh copy (merged in lib/guides/zh.ts)
export const SOFTWARE_ZH: Record<string, { title: string; description: string }> = {
  "ros-2-dds-and-sdks": {
    title: "ROS 2 是什么？详解 DDS、中间件与机器人 SDK",
    description: "中间件在机器人上做什么，ROS 2 与 DDS 如何配合，厂商 SDK 多提供了什么，以及本站收录的机器人各自配备哪些软件，均依据其自己的来源。",
  },
  "vision-language-action-models": {
    title: "什么是视觉-语言-动作（VLA）模型？",
    description: "VLA 模型是什么，它与语言模型和传统控制器有何不同，以及机器人厂商提到了哪些 AI 模型，从 Isaac GR00T 到厂商自研模型。",
  },
  "sim-to-real": {
    title: "仿真到现实：用于机器人学习的 Isaac Sim、MuJoCo 和 Gazebo",
    description: "为什么要在仿真中训练机器人，Isaac Sim、Isaac Lab、MuJoCo 和 Gazebo 各做什么，迁移到硬件时会出什么问题，以及哪些厂商提到了它们。",
  },
  "teleoperation-and-data-collection": {
    title: "遥操作与模仿学习：采集机器人训练数据",
    description: "为什么会有主从臂和 VR 遥操作，模仿学习对演示数据有什么要求，以及本站收录的、为此而做的机器人和软件。",
  },
  "robot-operating-systems": {
    title: "机器人运行什么操作系统？",
    description: "Linux、Ubuntu、实时内核和微控制器固件：机器人启动的各层软件，以及本站收录的厂商在每一层提到了什么。",
  },
};
