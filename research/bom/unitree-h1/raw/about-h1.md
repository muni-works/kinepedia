
!!! note Warm Tips for the Development and Use of Unitree Humanoid Robots:


Due to the preference of the general public for movements that are closer to and more natural like those of real humans, we kindly request everyone to pay attention to the following guidelines, especially when shooting videos of the humanoid robots:

1. In the development of leg movement programs, strive to make the knee joints upright or close to an upright position.

2. Minimize step frequency and try to avoid stepping in place as much as possible.

3. Keep the feet slightly close together and try to avoid spreading them apart while walking.

We hope the above information is helpful to you.

!!!




!!! note Important Note on Video Crediting Suggestions
**Dear Developer,
We recommend that when publishing your research outcomes in video format, you add the name or logo (Logo) of your laboratory in a prominent position throughout the video. This will prevent confusion about the actual source of the video as it circulates among the general public. Thank you for your support of Unitree Technology.**
!!!







# Component Name

The H1 robot is divided into an upper body and a lower body, with multiple degrees of freedom. The single arm has 4 degrees of freedom, including the body-shoulder joint, shoulder joint, upper arm joint, and elbow joint. The single leg has 5 degrees of freedom, including the hip joint, leg joint, hip joint, knee joint, and ankle joint. The waist has 1 degree of freedom, namely the waist joint. The entire robot has a total of 19 degrees of freedom, consisting of 19 joint motors, enabling precise motion and posture control.


![](https://doc-cdn.unitree.com/static/2024/5/21/17e3633712aa41b0a892ef7493e659e0_7103x4623.png)




## Electrical Interfaces

!!! warning Usage Instructions
Please ensure you fully understand and are familiar with the characteristics of external aviation plug interfaces, and strictly adhere to the usage guidelines.

Important Note:
**Hot swapping is strictly prohibited** when using any aviation plug interface on this device!!
Hot swapping may cause equipment failure, and such failures are not covered under warranty. Thank you for your cooperation and understanding!  
!!!

The H1 robot is equipped with electrical interfaces on its right side, which are used to connect various body joint motors, sensor peripherals, Ethernet ports, etc. This design allows for convenient debugging, issue troubleshooting, and secondary development.

![](https://doc-cdn.unitree.com/static/2024/1/16/6318b14710b14ac98e07e89270c62158_1189x1236.png)



## On-board Computers

The H1 robot comes with 1 unit of “Motion Control Computing Unit” 、 1 units of "Development Computing Unit"(An additional expansion unit can be optionally configured).

|  | Motion Control Computing Unit (PC 1) |Development Computing Unit (PC 2, PC 3) |
| --- | --- | --- |
|Model|i5-1235U|i7-1255U / i7-1265U|
|Number of Cores|10|10|
|Number of Threads|12|12|
|Max Turbo Frequency|4.40 GHz|4.70 GHz & 4.80 GHz|
|Memory	8GB|16GB & 32GB|
|Memory Type|LPDDR5 5200 MT/s(dual-channel) |LPDDR5 5200 MT/s(dual-channel) |
|Cache|12 MB Intel® Smart Cache	|12 MB Intel® Smart Cache|
|Storage|500GB or more|500GB or more|
|Intel® Graphics Processing Unit|None|6.0|
|  GPU  |  Intel® Iris® Xe Graphics eligible  |  Intel® Iris® Xe Graphics eligible  |
|Max Dynamic Frequency of GPU|1.20 GHz|1.20 GHz|
|Gauss and Neural Accelerator|3.0|3.0|
|Intel® Deep Learning Boost|Yes|Yes|
|Intel® Adaptix™ Technology|Yes|Yes|
|Intel® Hyper-Threading Technology|Yes|Yes|
|Instruction Set|64-bit|64-bit|
|OpenGL|4.6|4.6|
|OpenCL|3.0|3.0|
|DirectX|12.1|12.1|
|IP Address| unaccessable | 192.168.123.162\163 |

> - The “Motion Control Computing Unit” is dedicated to Unitree motion control programs and not available for external use. Developers can only use the “Development Computing Unit” for secondary development. Please contact our tech support for initial user name and password.
> - In the table above, PC3 “development compute unit” is an optional configuration, with the address being 192.168.123.163.
> - The CPU module may be replaced with a more advanced version with performance not lower than the specifications mentioned above.


## Lidar
The H1 robot’s head is equipped with the MID-360 Lidar(IP：192.168.123.120), which provides excellent environmental perception capabilities for the robot. The lidar adopts omnidirectional, full-angle scanning technology, allowing it to obtain real-time and precise environmental data. It can quickly recognize and measure surrounding objects, providing high-resolution point cloud data.

## Depth Camera
The H1 robot’s head is equipped with the D435 depth camera, which provides excellent visual perception capabilities for the robot. It allows for more accurate perception and understanding of the surrounding environment, enabling precise spatial perception and obstacle detection. This enables the robot to interact with the environment and adapt to various scenarios more intelligently and flexibly.

## M107 Joint Motor
The H1 robot uses the self-developed M107 joint motor by Unitree, which features outstanding performance and characteristics. The maximum torque of this motor is 360N.m, and the maximum tension (under equivalent conditions of 3.5cm force arm) is 10000N. The motor is designed with a hollow axle, making it more lightweight and compact in structure. The M107 motor is also equipped with dual encoders, providing more accurate position and velocity feedback to meet the requirements of high-precision control.


## Joint Numbering and Joint Limits

| Joint Number |  Joint Name  |  Limits  |
| :--- | :--- | :--- |
| 8 |  right_hip_yaw_joint  |  \-0.43~+0.43 rad  |
| 0 |  right_hip_roll_joint  |  \-0.43~+0.43 rad  |
| 1 |  right_hip_pitch_joint  |  \-3.14~+2.53 rad  |
| 2 |  right_knee_joint  |  \-0.26~+2.05 rad  |
| 11 |  right_ankle_joint  |  \-0.87~+0.52 rad  |
| 7 |  left_hip_yaw_joint  |  \-0.43~+0.43 rad  |
| 3 |  left_hip_roll_joint  |  \-0.43~+0.43 rad  |
| 4 |  left_hip_pitch_joint  |  \-3.14~+2.53 rad  |
| 5 |  left_knee_joint  |  \-0.26~+2.05 rad  |
| 10 |  left_ankle_joint  |  \-0.87~+0.52 rad  |
| 6 |  torso_joint  |  \-2.35~+2.35 rad  |
| 12 |  right_shoulder_pitch_joint  |  \-2.87~+2.87 rad  |
| 13 |  right_shoulder_roll_joint  |  \-3.11~+0.34 rad  |
| 14 |  right_shoulder_yaw_joint  |  \-4.45~+1.3 rad  |
| 15 |  right_elbow_joint  |  \-1.25~+2.61 rad  |
| 16 |  left_shoulder_pitch_joint  |  \-2.87~+2.87 rad  |
| 17 |  left_shoulder_roll_joint  |  \-0.34~+3.11 rad  |
| 18 |  left_shoulder_yaw_joint  |  \-1.3~+4.45 rad  |
| 19 |  left_elbow_joint  |  \-1.25~+2.61 rad  |


![](https://doc-cdn.unitree.com/static/2024/8/28/fbf21fc100bf4728ada07f1666008842_1698x1498.png)



## Coordinate System, Joint Rotation Axis, and Joint Zero Point
When all joints are at zero degrees, the coordinate system is as shown in the following figure. The red axis represents the x-axis, the green axis represents the y-axis, and the blue axis represents the z-axis.



<center>

![](https://doc-cdn.unitree.com/static/2024/1/19/d85f48f4ce5546eba7ecd9eb3f80e970_431x1148.png)
</center>

# Robot Specifications

|Unitree H1 Specifications| |
| :--- | --- |
|Key Dimensions| (1520+285)mm × 570mm × 220mm|
|Thigh and Calf Length|400mm × 2|
|Total Arm Length|338mm × 2|
|DOF of Each Leg|5（Hip × 3 + Knee × 1 + Ankle × 1）|
|DOF of Each Arm|4（Expandable） |
|Total Weight|About 47kg|
|Joint output bearing | Industrial grade crossed roller bearings (high precision, high load capacity) |
|Core Joint motor  |Low inertia high-speed internal rotor PMSM</BR>(permanent magnet synchronous motor,better response speed and heat dissipation)  |
|Ultimate Torque of Joint Unit|Knee Torque About 360N.m，Hip Joint Torque About 220N.m，Ankle Torque About 59N.m，Arm Joint Torque About 75N.m|
|Mobility|Moving speed of 3.3m/s(world record), Potential mobility > 5m/s|
|Battery|Battery capacity 15Ah(0.864KWh)，Max Voltage 67.2V|
|Control and Perception Computing Power|Standard configuration: Intel Core i5(Platform Function) ,Intel Core i7(User Development)</BR>Optional Configuration: Intel Core i7 or Nvidia Jetson Orin NX |
|Sensor Configuration|3D LIDAR + Depth Camera|
|Dexterous Hand|Optional|


!!!note  Note：
Product specifications are subject to continuous optimization and may slightly vary. Please refer to the actual product received.    
!!!