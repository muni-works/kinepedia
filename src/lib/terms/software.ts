// Glossary terms that go with the "Software and models" guides: concept entries, one or two plain sentences
// each. `topic` places the term on the glossary page; `guide` is the slug of the guide that covers it.
import type { Term } from "../glossary";

export const SOFTWARE_TERMS: Omit<Term, "slug">[] = [
  { term: "Middleware", topic: "software", text: "The software that carries messages between the programs on a robot and off it, such as commands out and sensor readings back. ROS 2 and DDS are middleware.", guide: "ros-2-dds-and-sdks" },
  { term: "Publish-subscribe", topic: "software", text: "A messaging pattern where programs publish data on named topics and any program that wants it subscribes, without either knowing where the other runs.", guide: "ros-2-dds-and-sdks" },
  { term: "ROS 2", topic: "software", text: "The second version of the Robot Operating System, a set of open-source libraries, message types and tools for building robot software on top of Linux. Despite the name, it is not an operating system.", guide: "ros-2-dds-and-sdks" },
  { term: "DDS", topic: "software", text: "The Data Distribution Service, an industrial publish-subscribe standard. ROS 2 uses a DDS implementation to move its messages, and some robots expose DDS topics directly.", guide: "ros-2-dds-and-sdks" },
  { term: "SDK", topic: "software", text: "Software development kit: the library a maker provides so your own programs can read a robot's sensors and command its joints.", guide: "ros-2-dds-and-sdks" },
  { term: "Vision-language-action model (VLA)", topic: "software", text: "A neural network that takes camera images and an instruction in words and outputs robot actions directly, such as joint or gripper commands.", guide: "vision-language-action-models" },
  { term: "Foundation model", topic: "software", text: "A large model trained on broad data that you can adapt to many tasks, usually by fine-tuning it on a smaller, task-specific set.", guide: "vision-language-action-models" },
  { term: "Policy", topic: "software", text: "In robot learning, the trained network that maps what the robot senses to what it does next. A walking controller or a grasping skill can be a policy.", guide: "vision-language-action-models" },
  { term: "Imitation learning", topic: "software", text: "Training a policy to copy recorded demonstrations, usually made by a person teleoperating the robot.", guide: "teleoperation-and-data-collection" },
  { term: "Reinforcement learning", topic: "software", text: "Training a policy by trial and error against a reward, usually in simulation where millions of attempts are cheap.", guide: "sim-to-real" },
  { term: "Physics simulator", topic: "software", text: "Software that models a robot's bodies, joints, contacts and sensors so you can test code and train policies without the hardware.", guide: "sim-to-real" },
  { term: "Sim to real", topic: "software", text: "Moving a controller or policy trained in simulation onto the physical robot, and the work of closing the gap between the two.", guide: "sim-to-real" },
  { term: "Domain randomization", topic: "software", text: "Varying masses, friction, delays and sensor noise across simulated training runs so a policy copes with the real robot's differences.", guide: "sim-to-real" },
  { term: "Teleoperation", topic: "software", text: "A person driving a robot remotely in real time, with a leader arm, a VR headset or a gamepad. People use it for remote work and to record demonstrations.", guide: "teleoperation-and-data-collection" },
  { term: "Leader-follower arm", topic: "software", text: "A teleoperation setup where a person moves a small leader arm by hand and a follower arm copies its joint angles.", guide: "teleoperation-and-data-collection" },
  { term: "Real-time operating system (RTOS)", topic: "software", text: "A small operating system that runs tasks on a strict, predictable schedule, used on microcontrollers for motor control and sensor reading.", guide: "robot-operating-systems" },
  { term: "Real-time kernel", topic: "software", text: "A general-purpose kernel, usually Linux, patched or configured so time-critical tasks can preempt everything else and meet their deadlines.", guide: "robot-operating-systems" },
  { term: "Firmware", topic: "software", text: "The program built into a microcontroller or driver board, such as an actuator's control loop. It runs without a full operating system, and you update it by flashing.", guide: "robot-operating-systems" },
];
