// zh titles and descriptions for the "on-board" guides that have a zh copy (merged in lib/guides/zh.ts)
export const ON_BOARD_ZH: Record<string, { title: string; description: string }> = {
  "robot-computers": {
    title: "机器人里装的是什么计算机？",
    description: "应用处理器、Jetson GPU 模组和微控制器：为什么很多机器人搭载两三台计算机，x86 与 Jetson 怎么选，以及谁搭载哪一种。",
  },
  "nvidia-jetson-robots": {
    title: "机器人中的 NVIDIA Jetson：Orin Nano、Orin NX、AGX Orin 与 Thor 对比",
    description: "从 Orin Nano 到 AGX Orin 和 Thor，每一档 Jetson 适合做什么，以及本站收录的哪些人形机器人和其他机器人搭载哪一款，标配或选配。",
  },
  "how-robots-see": {
    title: "机器人怎么看见？相机、双目、深度相机与激光雷达",
    description: "彩色相机、双目相机、深度相机和激光雷达各自能告诉机器人什么，以及厂商把它们装在哪里，依据本站收录的机器人自身来源统计。",
  },
  "depth-cameras": {
    title: "机器人深度相机：RealSense、Orbbec、ZED 与 OAK 对比",
    description: "讲解双目、结构光和飞行时间（ToF）三种原理，以及本站收录的 RealSense、Orbbec、ZED 和 OAK 深度相机和搭载它们的机器人。",
  },
  "robot-lidar": {
    title: "人形与腿足机器人上的激光雷达：2D 与 3D",
    description: "激光雷达比相机多了什么，2D 与 3D 激光雷达有何不同，以及本站收录的 Livox、Hesai、宇树科技 Unitree、Slamtec 和 Richbeam 激光雷达和搭载它们的机器人。",
  },
  imu: {
    title: "IMU 在行走机器人中起什么作用？",
    description: "惯性测量单元测量什么，为什么腿足机器人没有它就无法保持平衡，它装在机身的什么位置，以及本站收录的机器人中有具体型号的 IMU。",
  },
  "force-torque-tactile-sensors": {
    title: "机器人中的力、扭矩与触觉传感器",
    description: "腕部和踝部的六维力传感器、关节扭矩传感器、手部的触觉传感器和足底的压力垫：各自测量什么，哪些机器人装有它们。",
  },
};
