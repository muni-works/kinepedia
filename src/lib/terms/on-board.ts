// Glossary terms that go with the "What is on board" guides: concept entries, one or two plain sentences
// each. `topic` places the term on the glossary page; `guide` is the slug of the guide that covers it.
import type { Term } from "../glossary";

export const ON_BOARD_TERMS: Omit<Term, "slug">[] = [
  { term: "Application processor", topic: "onboard", text: "A processor that runs a full operating system such as Linux, along with the robot's planning, perception and user software. Intel Core and Rockchip RK3588 chips are examples.", guide: "robot-computers" },
  { term: "Microcontroller", topic: "onboard", text: "A small processor with its own memory that runs one program directly, without a full operating system. Robots use them for fast, timed jobs such as reading sensors and talking to motors.", guide: "robot-computers" },
  { term: "System on module", topic: "onboard", text: "A whole computer (processor, memory, storage and often a GPU) on one small board that plugs into a carrier board made for the product. NVIDIA's Jetson modules are the best known in robots.", guide: "nvidia-jetson-robots" },
  { term: "GPU", topic: "onboard", text: "Graphics processing unit: a processor with many simple cores that work in parallel. Robots use one to run neural networks for vision and learned control.", guide: "nvidia-jetson-robots" },
  { term: "TOPS", topic: "onboard", text: "Trillions of operations per second: the figure makers give for how fast a chip runs neural networks. Figures from different makers are often measured at different precisions, so they rarely compare directly.", guide: "nvidia-jetson-robots" },
  { term: "Stereo camera", topic: "onboard", text: "Two cameras side by side. The small shift of each point between the two images gives its distance, the way a pair of eyes does.", guide: "depth-cameras" },
  { term: "Depth camera", topic: "onboard", text: "A camera that gives the distance to every point it sees as well as, or instead of, its colour. It works by stereo, structured light or time of flight.", guide: "depth-cameras" },
  { term: "Structured light", topic: "onboard", text: "A depth method that projects a known pattern of infrared dots or stripes and measures how the pattern is bent by the surfaces it falls on.", guide: "depth-cameras" },
  { term: "Time of flight", topic: "onboard", text: "Measuring distance by how long light takes to reach a surface and come back. Time-of-flight cameras do it for every pixel at once; lidar does it with laser pulses.", guide: "depth-cameras" },
  { term: "Lidar", topic: "onboard", text: "A sensor that measures distance by timing laser pulses reflected from surfaces, sweeping them to build a map of points around the robot. A 2D lidar scans one flat slice; a 3D lidar scans a volume.", guide: "robot-lidar" },
  { term: "Point cloud", topic: "onboard", text: "A set of 3D points, each a measured spot on a surface, as a lidar or depth camera produces them. Mapping and obstacle software works from it.", guide: "robot-lidar" },
  { term: "SLAM", topic: "onboard", text: "Simultaneous localisation and mapping: building a map of a place while working out where the robot is in it, usually from lidar or cameras.", guide: "robot-lidar" },
  { term: "IMU", topic: "onboard", text: "Inertial measurement unit: accelerometers and gyroscopes in one package, measuring how the body is accelerating and turning. A walking robot uses it to know which way is down.", guide: "imu" },
  { term: "Force-torque sensor", topic: "onboard", text: "A sensor that measures the forces and twisting moments passing through it, usually along all six axes. Fitted at a wrist or ankle, it tells the robot how hard it is pushing on what it touches.", guide: "force-torque-tactile-sensors" },
  { term: "Tactile sensor", topic: "onboard", text: "A sensor that detects touch or pressure on a surface, often as a grid of small sensing points on a fingertip or palm.", guide: "force-torque-tactile-sensors" },
  { term: "Force-sensitive resistor", topic: "onboard", text: "A thin pad whose electrical resistance falls as it is pressed. Cheap and coarse, it is mostly used to tell when a foot touches the ground.", guide: "force-torque-tactile-sensors" },
];
