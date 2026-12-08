// Learn guides: software and models. Each guide's page is src/pages/learn/<slug>.astro.
import type { Guide } from "./types";

const sw = (ids: string[]) => ids.map((id) => `/software/${id}/`);
const md = (ids: string[]) => ids.map((id) => `/models/${id}/`);

export const SOFTWARE_GUIDES: Guide[] = [
  {
    category: "software",
    slug: "ros-2-dds-and-sdks",
    title: "What is ROS 2? DDS, middleware and robot SDKs explained",
    description: "What middleware does on a robot, how ROS 2 and DDS fit together, what a maker's SDK adds, and which robots on record ship with which, from their own sources.",
    topics: [],
    about: [
      "/software/",
      "/robots/",
      ...sw([
        "ros-2", "ros", "dds", "cyclone-dds", "fast-dds", "grpc", "network-protocols", "dora-rs", "sdk", "unitree-sdk2", "dynamixel-sdk", "rby1-sdk", "limx-luna-sdk",
        "reachy-sdk", "pal-sdk", "i2rt-python-api", "magicbot-z1-sdk", "openarm-can", "damiao-python-library", "motorbridge", "ros2-control", "ros-control", "moveit",
        "moveit-2", "nav2", "openarm-ros2", "rby1-ros2", "engineai-ros", "interbotix-software", "rviz2", "orocos",
      ]),
    ],
  },
  {
    category: "software",
    slug: "vision-language-action-models",
    title: "What is a vision-language-action (VLA) model?",
    description: "What a VLA model is, how it differs from a language model and from a classic controller, and which AI models robot makers name, from Isaac GR00T to their own.",
    topics: [],
    about: [
      "/models/",
      ...md([
        "gr00t", "redwood-ai", "act", "makers-own-model", "astrabrain", "co-agent", "brainnet-2-0", "large-language-model", "spark-4-0-ultra", "speech-recognition",
        "text-to-speech", "locomotion-policy", "gait-estimator", "yolo", "yolov3", "resnet-18", "part-affinity-fields", "deep-cascaded-multi-task-framework",
      ]),
    ],
  },
  {
    category: "software",
    slug: "sim-to-real",
    title: "Sim to real: Isaac Sim, MuJoCo and Gazebo for robot learning",
    description: "Why robots are trained in simulation, what Isaac Sim, Isaac Lab, MuJoCo and Gazebo each do, what breaks on the way to hardware, and which makers name them.",
    topics: [],
    about: [
      "/software/",
      "/models/locomotion-policy/",
      ...sw([
        "isaac-sim", "isaac-lab", "isaac-gym", "mujoco", "gazebo", "unitree-rl-gym", "unitree-rl-lab", "unitree-rl-mjlab", "unitree-sim-isaaclab", "booster-train",
        "booster-studio", "openarm-mujoco", "pinocchio",
      ]),
    ],
  },
  {
    category: "software",
    slug: "teleoperation-and-data-collection",
    title: "Teleoperation and imitation learning: collecting robot training data",
    description: "Why leader-follower arms and VR teleoperation exist, what imitation learning needs from demonstrations, and the robots and software on record built for it.",
    topics: [],
    about: [
      "/software/",
      "/models/act/",
      "/models/gr00t/",
      ...sw(["lerobot", "unitree-lerobot", "xr-teleoperate", "physical-ai-tools", "interbotix-software", "i2rt-python-api"]),
    ],
  },
  {
    category: "software",
    slug: "robot-operating-systems",
    title: "What operating system does a robot run?",
    description: "Linux, Ubuntu, real-time kernels and microcontroller firmware: the layers of software a robot boots, and what the makers on record name for each one.",
    topics: [],
    about: [
      "/software/",
      "/chips/",
      ...sw([
        "ubuntu", "linux", "jetson-linux", "jetpack", "preempt-rt", "freertos", "k-scale-os", "pal-os", "naoqi", "cosa", "nebula-system", "cm740-firmware", "arduino",
        "exocode-ino", "orocos",
      ]),
    ],
  },
];
