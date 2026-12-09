# Unitree G1 bill of materials: what Unitree itself publishes

Retrieved 2026-12-08, plain `curl` (default user agent) and shallow `git clone`. Every quote was copied from the fetched page/file this session. Raw copies: `(session scratch, not kept)`.

Source keys used below:

- PRODUCT = https://www.unitree.com/g1/ (EN), PRODUCT-CN = https://www.unitree.com/cn/g1/
- ABOUT = https://doc-cdn.unitree.com/11/223/en/11_223_en (support.unitree.com/home/en/G1_developer/about_G1)
- ARCH = https://doc-cdn.unitree.com/11/233/en/11_233_en (architecture_description)
- BASIC = https://doc-cdn.unitree.com/11/254/en/11_254_en (basic_services_interface)
- ANKLE = https://doc-cdn.unitree.com/11/248/en/11_248_en (low-level ankle swing routine page)
- DEX3 = https://doc-cdn.unitree.com/11/251/en/11_251_en (Dex3-1 page)
- SDKGET = https://doc-cdn.unitree.com/11/235/en/11_235_en (get SDK / models page)
- WAIST = https://doc-cdn.unitree.com/11/300/en/11_300_en (waist fastener page)
- MANUAL-p4 = https://doc-cdn.unitree.com/static/2026/8/12/20f1617a3d8342029b1ea4ffc63c3514_2481x3509.png (5th page image of https://marketing.unitree.com/article/en/G1/User_Manual.html, printed page number 4; image only, text read by eye + tesseract)
- ROS-README = https://github.com/unitreerobotics/unitree_ros/blob/de7f712acbe0b9dde77ca4e1c35183396c2a9b82/robots/g1_description/README.md
- ROS-MOTORINFO = https://github.com/unitreerobotics/unitree_ros/blob/de7f712acbe0b9dde77ca4e1c35183396c2a9b82/robots/g1_description/motor_info.md
- ROS-URDF = files under https://github.com/unitreerobotics/unitree_ros/blob/de7f712acbe0b9dde77ca4e1c35183396c2a9b82/robots/g1_description/ — quoted ones: https://github.com/unitreerobotics/unitree_ros/blob/de7f712acbe0b9dde77ca4e1c35183396c2a9b82/robots/g1_description/g1_29dof_mode_13.urdf , https://github.com/unitreerobotics/unitree_ros/blob/de7f712acbe0b9dde77ca4e1c35183396c2a9b82/robots/g1_description/g1_29dof_rev_1_0.urdf , https://github.com/unitreerobotics/unitree_ros/blob/de7f712acbe0b9dde77ca4e1c35183396c2a9b82/robots/g1_description/g1_29dof_rev_1_0.xml , https://github.com/unitreerobotics/unitree_ros/blob/de7f712acbe0b9dde77ca4e1c35183396c2a9b82/robots/g1_description/g1_29dof_mode_18.urdf , https://github.com/unitreerobotics/unitree_ros/blob/de7f712acbe0b9dde77ca4e1c35183396c2a9b82/robots/g1_description/g1_pl.urdf
- ERR = https://doc-cdn.unitree.com/11/308/en/11_308_en (support.unitree.com/home/en/G1_developer/common_istakes_and_definitions; HTML table of error codes)
- RLLAB-ACT = https://github.com/unitreerobotics/unitree_rl_lab/blob/4960b84732b0c2ec593dccbfe963fda1bcd7b1e3/source/unitree_rl_lab/unitree_rl_lab/assets/robots/unitree_actuators.py
- RLLAB-ROBOT = https://github.com/unitreerobotics/unitree_rl_lab/blob/4960b84732b0c2ec593dccbfe963fda1bcd7b1e3/source/unitree_rl_lab/unitree_rl_lab/assets/robots/unitree.py
- SDK2-DUALARM = https://github.com/unitreerobotics/unitree_sdk2/blob/b7fec6020eb93d4c059a6edf19905e12a75a8d3d/example/g1/low_level/g1_dual_arm_example.cpp
- SDK2-BMS = https://github.com/unitreerobotics/unitree_sdk2/blob/b7fec6020eb93d4c059a6edf19905e12a75a8d3d/include/unitree/idl/hg/BmsState_.hpp
- RLGYM-README = https://github.com/unitreerobotics/unitree_rl_gym/blob/276801e46c5d433564f24658bac64f254b7d2d4b/resources/robots/g1_description/README.md
- MUJOCO-INDEX = https://github.com/unitreerobotics/unitree_mujoco/blob/1eb6642e3f3fdfb7fb13a9794fd6a2dd93ea0e7d/unitree_robots/g1/g1_joint_index_dds.md

Confidence = confidence that the statement is about the G1 (not another model). "High" does not mean the number is a measured datasheet value.

---

## 1. Motor (the electric machine)

1.1 **Type: low-inertia, high-speed inner-rotor PMSM.**
- url: PRODUCT (same row in ABOUT; PRODUCT-CN)
- quote: "Joint motor Low inertia high-speed internal rotor PMSM(permanent magnet synchronous motor,better response speed and heat dissipation)"
- quote (CN): "关节电机 低惯量高速内转子永磁同步电机（更好的响应速度和散热）" = "Joint motor: low-inertia high-speed inner-rotor permanent magnet synchronous motor (better response speed and heat dissipation)"
- applies to: all joints, G1 and G1 EDU columns (stated for "Joint motor" generically, not per joint)
- confidence: high

1.2 **Motor is Unitree's own design ("self-developed"); hollow shaft; max 120 N·m.**
- url: ABOUT, section "Joint motor"
- quote: "The G1 joint adopts Unitree self-developed motor, which has excellent performance and characteristics. The maximum torque of the motor is 120N.m, and the design of the hollow axis makes the motor more lightweight and compact in structure. The motor is also equipped with dual encoders to provide more accurate position and velocity feedback to meet the needs of high precision control."
- applies to: "the G1 joint" generically. No third-party motor maker is named anywhere.
- confidence: high

1.3 **Hollow joints with internal wiring on every joint.**
- url: PRODUCT — quote: "Full Joint Hollow Electrical Routing YES YES"
- url: MANUAL-p4 — quote: "designed with an all-joint hollow internal wiring system" ; diagram label "Hollow joint wiring of the whole machine"
- applies to: all joints
- confidence: high

1.4 **Rotor inertia per actuator model (simulation parameters, not datasheet).**
- url: RLLAB-ACT
- quotes: N7520-14.3 and N7520-22.5 "| rotor  | 0.489e-4 kg·m²"; N5020-16 "| rotor  | 0.139e-4 kg·m²"; N5010-16 "| rotor  | 0.084e-4 kg·m²"; W4010-25 "| rotor  | 0.068e-4 kg·m²"
- applies to: joints mapped in section 3. (Already in the three actuator YAMLs for the first three.) The N5010-16 class exists in the file but no robot config in RLLAB-ROBOT assigns it (grep for "5010" in unitree.py: no hits). Observed matches: ROS-README calls the newer wrist motor "5010(new)"; URDFs for those modes give wrist pitch/yaw `velocity="27"`, equal to the class's "X1 = 27.0"; `motor_info.md` "5010-16" velocity 41.5 equals the class's "X2 = 41.5". Unitree does not state that these are the same part.
- confidence: high for N7520/N5020/W4010 (assigned to G1 configs); medium for N5010-16 = newer G1 wrist pitch/yaw motor

1.5 **Temperature sensing: two per motor (surface and winding).**
- url: BASIC — quote: "short temperature[2];                                      // Motor temperature (surface and winding)"
- applies to: every body motor (`MotorState_`, `unitree_hg`)
- confidence: high

## 2. Reducer / gearbox

2.1 **Type: planetary gearbox, stated only as a diagram label on the leg.**
- url: MANUAL-p4 (G1 User Manual, "Parts Name" figure)
- quote: "Contains planetary gearbox gear drive" (two-line label; arrow points at the knee/upper-calf area of the right-hand figure)
- applies to: label is attached to the knee area only. Unitree does not state the reducer type for other joints in any text source found. Do not generalise beyond the leg on this evidence.
- confidence: high that it is the G1; medium on scope

2.2 **Two gear stages per actuator, with stage ratios (simulation comment).**
- url: RLLAB-ACT (docstring tables inside each class; the armature formula above them is "armature = J2 + J1 * i2 ^ 2 + Jr * (i1 * i2) ^ 2")
- quotes:
  - `UnitreeActuatorCfg_N7520_14p3`: "| gear_1 | 0.098e-4 kg·m² | ratio | 4.5" / "| gear_2 | 0.533e-4 kg·m² | ratio | 48/22+1"
  - `UnitreeActuatorCfg_N7520_22p5`: "| gear_1 | 0.109e-4 kg·m² | ratio | 4.5" / "| gear_2 | 0.738e-4 kg·m² | ratio | 5.0"
  - `UnitreeActuatorCfg_N5020_16`: "| gear_1 | 0.017e-4 kg·m² | ratio | 46/18+1" / "| gear_2 | 0.169e-4 kg·m² | ratio | 56/16+1"
  - `UnitreeActuatorCfg_N5010_16`: "| gear_1 | 0.015e-4 kg·m² | ratio | 4" / "| gear_2 | 0.068e-4 kg·m² | ratio | 4"
  - `UnitreeActuatorCfg_W4010_25`: "| gear_1 |                | ratio | 5" / "| gear_2 |                | ratio | 5"
- MY ARITHMETIC (not stated by Unitree): 4.5 × (48/22+1) = 14.318; 4.5 × 5.0 = 22.5; (46/18+1) × (56/16+1) = 16.0; 4 × 4 = 16; 5 × 5 = 25. Each product equals the number in the model name. Unitree never writes the total ratio or the word "planetary" in this file; the "N/M+1" form is suggestive of ring/sun+1 but that reading is mine.
- applies to: joints per section 3 mapping
- confidence: high (file is Unitree's, classes are used by G1 configs), with the caveat that it is sim code

2.3 **Hip pitch / hip roll gear ratio per hardware revision (`mode_machine`).**
- url: ROS-README
- quotes (table header "| MJCF/URDF file name | `mode_machine` | hip.{pitch, roll} gear ratio | wrist motor | lock waist | ..."):
  - "| `g1_23dof_rev_1_0`                       |       4        | {14.3, 22.5}                 | null        |"
  - "| `g1_29dof_rev_1_0`                       |       5        | {14.3, 22.5}                 | 4010        |"
  - "| `g1_23dof_mode_10`                       |       10       | {22.5, 22.5}                 | null        |"
  - "| `g1_29dof_mode_11`                       |       11       | {22.5, 22.5}                 | 4010        |"
  - "| `g1_29dof_mode_13`                       |       13       | {14.3, 22.5}                 | 5010(new)   |"
  - "| `g1_29dof_mode_15`                       |       15       | {22.5, 22.5}                 | 5010(new)   |"
  - "| ~~`g1_23dof`~~                           |       1        | {14.3, 14.5}                 | null        |" (Deprecated)
- Also RLGYM-README: column "Hip roll reduction ratio", "| `g1_23dof`                    |       1        |           14.5           | Beta          |" and "| `g1_23dof_rev_1_0`            |       4        |           22.5           | Up-to-date    |"
- applies to: hip pitch, hip roll. Three variants exist: {14.3, 14.5} (`mode_machine` 1, 2, 3, deprecated), {14.3, 22.5} (4, 5, 6, 13, 14), {22.5, 22.5} (10, 11, 12, 15, 16, 18). So the record's "N7520-14.3 on hip pitch" holds for modes 1-6, 13, 14 and not for 10, 11, 12, 15, 16, 18.
- CONFLICT inside Unitree's files for mode 23 (`g1_pl`, G1+): the README row says "| `g1_pl`                                  |       23       | {14.3, 22.5}                 | 5010(new)   |" but `motor_info.md` puts hip.pitch on "7519-22.5" and `g1_pl.urdf` gives hip pitch `effort="121" velocity="22.1"` (same as hip roll and knee). Not resolved.
- confidence: high

2.4 **SDK example groups G1 motors into three gearbox sizes.**
- url: SDK2-DUALARM
- quote: "enum MotorType { GearboxS = 0, GearboxM = 1, GearboxL = 2 };" then "// legs" "GearboxM, GearboxM, GearboxM, GearboxL, GearboxS, GearboxS," "// waist" "GearboxM, GearboxS, GearboxS," "// arms" "GearboxS, GearboxS, GearboxS, GearboxS, GearboxS, GearboxS, GearboxS,"
- applies to: joint order hip pitch/roll/yaw = M, knee = L, ankles = S, waist yaw = M, waist roll/pitch = S, all arm joints = S. Only a size grouping for gains; says nothing about reducer type.
- confidence: high (file path is `example/g1`), weak evidence

2.5 **Dex3-1 hand: 6 direct-drive joints, 1 gear-driven; micro joint reduction 1:108 / 1:214.**
- url: https://www.unitree.com/Dex3-1
- quotes: "Transmission Mechanism 6 Motors Drive Directly 1 Motor Drive with Gears"; "Model F-1515-108 Miniature Brushless Force Control Joint F-1515-214 Miniature Brushless Force Control joint"; "Reduction Ratio 1：108 1：214"
- applies to: optional Dex3-1 hand (EDU), not body joints
- confidence: high for Dex3-1; it is an option on the G1 ("It can be used with G1 humanoid robot")

## 3. Which actuator model on which joint

3.1 **rl_lab 23-DoF config** (already in the record): N7520-14.3 on hip pitch, hip yaw, waist yaw; N7520-22.5 on hip roll, knee; N5020-16 on shoulder, elbow, wrist roll; "N5020-16-parallel" on ankle.
- url: RLLAB-ROBOT — quote: `"N5020-16-parallel": ImplicitActuatorCfg(` / `joint_names_expr=[".*ankle.*"],  # 4`
- applies to: G1 23-DoF, the {14.3, 22.5} hip variant only (see 2.3)
- confidence: high

3.2 **rl_lab 29-DoF config: N5020-16 also on ankles and waist roll/pitch; W4010-25 on wrist pitch/yaw.**
- url: RLLAB-ROBOT (`UNITREE_G1_29DOF_CFG`)
- quote: `"N5020-16": ImplicitActuatorCfg(` `joint_names_expr=[` `".*_shoulder_.*",` `".*_elbow_.*",` `".*_wrist_roll.*",` `".*_ankle_.*",` `"waist_roll_joint",` `"waist_pitch_joint",` `],`
- quote: `"W4010-25": ImplicitActuatorCfg(` `joint_names_expr=[".*_wrist_pitch.*", ".*_wrist_yaw.*"],` `effort_limit_sim=5,` `velocity_limit_sim=22,`
- applies to: G1 29-DoF (EDU)
- confidence: high

3.3 **Wrist pitch/yaw motor changed from "4010" to "5010(new)" in later revisions.**
- url: ROS-README, column "wrist motor": values "4010" (mode_machine 5, 6, 9, 11, 12) and "5010(new)" (13, 14, 15, 16, 18, 23)
- URDF limits agree: wrist pitch/yaw `effort="5" velocity="22"` in `g1_29dof_rev_1_0.urdf`; `effort="13.4" velocity="27"` in `g1_29dof_mode_13.urdf`
- confidence: high

3.4 **`motor_info.md`: a different naming scheme and mapping (matches the G1+ / `g1_pl.urdf` only).**
- url: ROS-MOTORINFO
- quote (whole table):
  "| 5010-16    | neck.yaw,wrist.{pitch,yaw}                            | 13.4   | 41.5     |"
  "| 5019-16    | shoulder.{roll,yaw},elbow,wrist.roll,ankle,neck.pitch | 41     | 34.1     |"
  "| 6010-32    | shoulder.pitch,waist.{roll,pitch}                     | 60     | 30.6     |"
  "| 7519-14.3  | waist.yaw,hip.yaw                                     | 77     | 34.9     |"
  "| 7519-22.5  | hip.{pitch,roll},knee                                 | 121    | 22.1     |"
  (header: "| motor type | joint names | effort | velocity |")
- context quote, ROS-README: "`g1_pl.urdf` extends `g1_29dof_mode_18.urdf` with the G1+ upper body dated 2026-09-23." and "Motor effort and velocity limits follow [`motor_info.md`](motor_info.md). In `g1_pl.urdf`, the ankle pitch/roll effort is increased from 41 to 61.5 N·m, and the waist roll/pitch effort is increased from 60 to 90 N·m."
- check done this session: I tabulated `effort`/`velocity` in every `g1_*.urdf`; only `g1_pl.urdf` carries 121/77/60/41/13.4 with velocities 22.1/34.9/30.6/34.1/41.5. All other G1 URDFs use 139/88/35/25/5-or-13.4.
- applies to: G1+ (31 DoF, `mode_machine` 23). The names 7519/5019/6010/5010 are NOT shown by Unitree to be the same parts as N7520/N5020/W4010; do not merge them.
- confidence: LOW that it describes the standard G1; high that it describes the G1+

3.5 **Ankle: two motors drive pitch+roll through a parallel linkage; waist roll/pitch likewise.**
- url: ANKLE
- quotes: "The G1 ankle joint adopts a parallel mechanism and provides users with two control modes"; "In hardware implementation, the AB joint is under **active** control (directly driven by motors), while the PR joint is in a **passive** state."; "The G1 robot's waist Pitch and Roll joints also use a parallel mechanism, providing two control modes: the `PR mode` and the `AB mode`."
- url: MANUAL-p4 — diagram label at the ankle: "Connecting Rod rotation"
- url: WAIST — quote: "you can physically lock the two parallel motors through the waist fastener"
- applies to: ankle pitch/roll (all versions), waist roll/pitch (29-DoF)
- confidence: high

## 4. Torque and speed per joint (Unitree's numbers conflict; listed, not reconciled)

4.1 Product claim: PRODUCT — "Maximum Torque of Knee Joint【1】 90N.m 120N.m" (G1 / G1 EDU); footnote "[1] The maximum torque of the joint motors of the whole machine is different. This is the maximum torque of the largest joint motor among them."
4.2 Docs: ABOUT — "The maximum torque of the motor is 120N.m"
4.3 URDF `<limit effort velocity>` (ROS-URDF, e.g. `g1_29dof_mode_13.urdf`; N·m / rad/s by URDF convention, unit not written in file):
- knee: `effort="139" velocity="20"`; hip roll: `effort="139" velocity="20"`; hip yaw, waist yaw: `effort="88" velocity="32"`
- hip pitch: `effort="88" velocity="32"` in {14.3, 22.5} files (rev_1_0, mode_13/14), `effort="139" velocity="20"` in {22.5, 22.5} files (mode_10/11/12/15/16/18)
- ankle pitch/roll: `effort="35" velocity="30"` (URDF); MJCF `g1_29dof_rev_1_0.xml` has `actuatorfrcrange="-50 50"`; rl_lab mimic config `effort_limit_sim=50.0`
- waist roll/pitch: `effort="35" velocity="30"`; in `g1_29dof_mode_18.urdf` 100 / 26.9
- shoulder ×3, elbow, wrist roll: `effort="25" velocity="37"`
- wrist pitch/yaw: `effort="5" velocity="22"` (4010) or `effort="13.4" velocity="27"` (5010 new)
4.4 rl_lab torque-speed curve parameters (RLLAB-ACT): N7520-22.5 "Y1 = 111.0" "Y2 = 131.0" "X1 = 14.5" "X2 = 22.7"; N7520-14.3 "Y1 = 71" "Y2 = 83.3" "X1 = 22.63" "X2 = 35.52"; N5020-16 "Y1 = 24.8" "Y2 = 31.9" "X1 = 30.86" "X2 = 40.13"; W4010-25 "Y1 = 4.8" "Y2 = 8.6" "X1 = 15.3" "X2 = 24.76"; N5010-16 "Y1 = 9.5" "Y2 = 17.0" "X1 = 27.0" "X2 = 41.5". Friction: N7520-14.3 "Fs = 1.6" "Fd = 0.16"; N7520-22.5 "Fs = 2.4" "Fd = 0.24"; N5020-16 and W4010-25 "Fs = 0.6" "Fd = 0.06".
4.5 G1+ table (ROS-MOTORINFO): 121 / 77 / 60 / 41 / 13.4 — see 3.4.
- applies to: 4.1/4.2 the largest joint motor (knee; G1 vs G1 EDU); 4.3 per joint as listed, per URDF file; 4.4 per actuator model, joints per section 3; 4.5 G1+ only
- confidence: high that each is about a G1 variant; they are five different kinds of number (marketing max, sim limit, curve fit), so knee = 90, 120, 139, 111/131 and 121 all appear.

## 5. Encoders

5.1 **Dual encoder per joint.**
- url: PRODUCT — "Joint Encoder Dual encoder Dual encoder"; PRODUCT-CN — "关节编码器 双编码器 双编码器" ("joint encoder: dual encoder")
- url: ABOUT — "The motor is also equipped with dual encoders to provide more accurate position and velocity feedback"
- url: MANUAL-p4 — "It features dual-encoder equipped joint encoders"
- applies to: all joints
- confidence: high
- NOT published for the G1: encoder technology (magnetic/optical), resolution, absolute vs incremental, which side each sits on, maker. (`MotorState_` has "unsigned long sensor[2];                                   // Sensor data" in BASIC, with no explanation; not evidence of anything.)

5.4 **Error-code table names three encoders per motor: rotor encoder 1, rotor encoder 2, output encoder.**
- url: ERR, block "Motor status information"
- quotes (table cells): "0x400" "Rotor encoder 1 error"; "0x800" "Rotor encoder 2 error"; "0x1000" "Output encoder error"; also "0x2000" "Calibration /BOOT data error"
- applies to: G1 body motors (page is in the G1 developer doc set, /11/308, and is the page the Dex3 page links as "Motor Status Error Information ... in the G1 SDK documentation"). It shows the firmware distinguishes rotor-side and output-side encoders, consistent with "dual encoder"; the table lists two rotor-encoder codes, which Unitree does not explain (could be two channels/sensors on the rotor side). No type or resolution given.
- confidence: medium-high (the table may be shared with other `hg` robots; nothing on the page says so)

5.2 Adjacent, NOT G1: Unitree's separately sold IM6014 joint motor page (https://www.unitree.com/IM6014) says "Position Sensor Rotor, output end, dual absolute value encoder" and "Rotor End Encoder Resolution 15bit". The page never mentions the G1. Confidence it applies to G1: low; listed only as Unitree's house pattern.

5.3 Dex3-1 finger joints: https://www.unitree.com/Dex3-1 — "Encoder Rotor Absolute Value Encoder". Applies to the optional hand only.

## 6. Output bearing

6.1 **Industrial-grade crossed roller bearings at the joint output.**
- url: PRODUCT (also ABOUT, PRODUCT-CN)
- quote: "Joint output bearing Industrial grade crossed roller bearings (high precision, high load capacity)"
- quote (CN): "关节输出轴承 工业级交叉滚子轴承（高精度，高承载力）" = "Joint output bearing: industrial-grade crossed roller bearing (high precision, high load capacity)"
- applies to: "Joint output bearing" generically, both G1 and G1 EDU
- confidence: high
- NOT published: bearing maker, size, which joints (if any) use something else.

## 7. Communication bus and motor driver

7.1 **Body motors reach the control computer over "the serial port"; protocol unnamed.**
- url: ARCH — quote: "Sensor data such as motors and radars are collected through the serial port and then forwarded to the DDS middle layer."
- applies to: G1 body motors. This is the only statement found about the joint bus. Unitree does not say RS-485, CAN or EtherCAT for the G1 body joints anywhere I read.
- confidence: high it is about the G1; the sentence is vague

7.2 **User-facing interface is DDS, with CRC32 on LowCmd/LowState; motor command = q, dq, tau, kp, kd.**
- url: BASIC — quotes: "unitree_hg::msg::dds_::MotorCmd_ motor_cmd[35];            // Control commands for all body motors"; "unsigned long crc;                                         // Checksum"; "float vol;                                                 // Motor terminal voltage"; "octet mode_pr;                                             // Parallel mechanism (ankle and waist) control mode (default 0) 0:PR, 1:AB"
- this is the DDS layer on Ethernet, not the wire protocol to the motors.
- confidence: high

7.3 **Dex3-1 hand: RS485 control interface; FOC working mode; motor IDs 0–14.**
- url: DEX3 — quotes: "| Dex3-1 | RS485 | 7 | 24V |" (columns "Model | Control interface | Degree of freedom | Rated voltage"); "uint8_t    head[2];     // Header 0xFE 0xEE participates in CRC"; "uint8_t status : 3;     // Working mode: 0.Lock 1.FOC 6"; "uint8_t id     : 4;     // Motor ID: 0,1...,13,14  15 represents broadcasting to all motors"
- applies to: Dex3-1 hand only. (The product page https://www.unitree.com/Dex3-1 separately says "Communication Interface USB2.0" for the hand and "Method of Communication High Speed Unibus" for its micro joints.) Do not transfer RS485 to the body joints.
- confidence: high for the hand

7.4 Adjacent, NOT G1: IM6014 page — "Protocol Type High Speed RS-485 Communication (8bit, 1stop, No Parity)", "Connection (Physical) RS-485 Multidrop Bus", "ID 0-14", "Max The driver board shuts down and reports an overheat error when exceeding 90 degrees". Shows Unitree's sold motors integrate a driver board on RS-485, but the page does not mention the G1. Confidence it applies to G1: low.

7.5 **Motor driver: no part or spec published, but the error table shows a per-motor driver with MOSFET stage, a chip, firmware and protections.**
- url: ERR, block "Motor status information"
- quotes (table cells): "0x1" "Overcurrent"; "0x2" "Transient overvoltage"; "0x8" "Transient undervoltage"; "0x10" "Chip overheating"; "0x20" "MOS overheating/cooling"; "0x40" "MOS temperature anomaly"; "0x80" "Shell overheat/undercooling"; "0x200" "Winding overheating"; "0x4000" "Abnormal reset"; "0x10000" "Chip validation error"; "0x40000" "Communication verification error"; "0x80000" "driver version too low"; "0x40000000" "Motor determines that PC connection timeout"
- device-level block "Total device status information": "0x8" "Motor feedback data timeout"; "0x40" "Battery model error"; "0x80" "Soft-start error"; "0x40000" "Crotch IMU data timeout"; "0x100000" "Motherboard judge motor undervoltage protection error"
- applies to: G1 body motors / main board. Reading: each motor has its own drive electronics (MOS stage, chip, versioned driver firmware, temperature on MOS, shell and winding). No driver IC, MOSFET part, MCU, current rating or control frequency is given anywhere.
- confidence: medium-high (same caveat as 5.4)

## 8. Battery and power

8.1 **13-series lithium pack, 9000 mAh, quick release "smart battery"; charger 54 V 5 A; about 2 h.**
- url: PRODUCT — quotes: "Power Supply 13 string lithium battery 13 string lithium battery"; "Smart Battery (Quick Release) 9000mAh 9000mAh"; "Charger 54V 5A 54V 5A"; "Battery Life About 2h About 2h"
- CN: "供电方式 13串锂电池" ("power supply: 13-series lithium battery")
- confidence: high

8.2 **Bus voltage up to 58 V; internal 24 V and 12 V rails exposed.**
- url: ABOUT, "Electrical Interface" table — quotes: "| 1 | XT30UPB-F     | VBAT | 58V/5A Battery power output <br>(directly connected to battery power here) |"; "| 2 | XT30UPB-F     | 24V | 24V/5A power output |"; "| 3 | XT30UPB-F     | 12V | 12V/5A power output |"
- confidence: high

8.3 **BMS reports per-cell voltage, SOC, SOH, cycle count.**
- url: SDK2-BMS — quotes: "std::array<uint16_t, 40> cell_vol_ = { };", "uint8_t soc_ = 0;", "uint8_t soh_ = 0;", "uint16_t cycle_ = 0;"; topic in https://doc-cdn.unitree.com/11/252/en/11_252_en: "|  rt/lf/bmsstate |    hg | BmsState_ |  Get battery feedback data             |"
- applies to: `hg` message family (G1/H1-2); array length 40 is a generic buffer, not a cell count.
- confidence: medium

8.4 **Battery sold as a separate SKU; "self-developed BMS" claim is written about the Go2.**
- url: https://shop.unitree.com/products/go2-battery.json — title "Go2/G1 Battery", variants "BT2-05(the standard version)", "BT2-06 (the long-range version)", "G1 Battery"
- quote: "This battery uses high performance battery cell and the Unitree self-developed battery management system(BMS) to provide the strong power for Go 2 quadruped robot."
- applies to: sentence names the Go2; the G1 battery is a variant on the same listing.
- confidence: low-medium for the G1
- NOT published: cell maker, cell format/chemistry, Wh, pack part number for the G1.

8.5 **Cooling: local forced air.** PRODUCT — "Cooling System Local air cooling Local air cooling"; MANUAL-p4 — "a localized forced air-cooling system"; SDK `MainBoardState_` has "std::array<uint16_t, 6> fan_state_ = { };" (https://github.com/unitreerobotics/unitree_sdk2/blob/b7fec6020eb93d4c059a6edf19905e12a75a8d3d/include/unitree/idl/hg/MainBoardState_.hpp). Confidence: high.

## 9. Structure

9.1 MANUAL-p4 — "The main body structure adopts high-strength, lightweight materials such as aerospace-grade aluminum alloy and carbon fiber, weighing in at 35kg. All connecting material structures are made of high-strength aluminum alloy". Confidence: high.

## 10. Named third parties in Unitree's own G1 material

(Compute, lidar, depth camera are already in the record: NVIDIA Jetson Orin NX / T5000, Livox Mid-360 / Mid360s, RealSense D435i.)

10.1 **Inspire Robots hands (RH56DFX "DFQ" and "FTP" variants) as G1-EDU Ultimate C/D options.**
- url: SDKGET — "The whole machine has 29dof +  2 DFQ dexterous hands of inspire" / "The whole machine has 29dof +  2 FTP dexterous hands of inspire"
- url: https://doc-cdn.unitree.com/11/768/en/11_768_en — "Unitree G1 can be equipped with [Inspire Robotics (RH56DFX)](https://inspire-robots.com/product/frwz/)'s dexterous hand, which has **6 degrees of freedom** and 12 motion joints"
- url: https://doc-cdn.unitree.com/11/306/en/11_306_en — "The dexterous hand offers two communication methods: Modbus RTU via RS-485 and Modbus TCP."
- confidence: high

10.2 **BrainCo 2nd-generation hand as an option.**
- url: https://doc-cdn.unitree.com/11/815/en/11_815_en — "The G1 can be equipped with BrainCo's [2nd generation Dexterous Hand](https://www.brainco-hz.com/docs/revolimb-hand/en/revo2/parameters.html), which features 6 degrees of freedom." / "The dexterous hand is controlled via serial communication"
- confidence: high

10.3 **Dex3-1 is Unitree's own.** DEX3 — "The G1 can be optionally equipped with Unitree's self-developed Dex3-1 force-controlled dexterous hand." Confidence: high.

10.4 **No third-party supplier is named for any motor, reducer, encoder, bearing, driver or battery cell** in any page read.

## 11. Not published by Unitree (searched for, not found)

- Reducer type for arm, waist, ankle, hip joints in words (only the leg diagram label says planetary); total gear ratio as a stated spec (only model-name suffixes and stage ratios in sim comments)
- Encoder technology, resolution, placement, maker
- Motor driver / inverter details, control loop rates, driver IC or MCU
- Joint bus protocol (only "serial port")
- Bearing maker; reducer/gear maker or material
- Motor winding data (Kt, pole pairs, voltage constant), rated/continuous torque, motor mass per joint, stator dimensions (the "75xx/50xx/40xx" names are never explained)
- Battery cell maker, chemistry, Wh
- A datasheet or product page for any G1 body actuator: fetched https://www.unitree.com/IM6014 ("N6014B-12.6"), /b1-16, /go1/motor, /A1/motor, /sv1-25, /DigitalServo; none contains the string "G1" in its page text. shop.unitree.com suggest search for "G1" (https://shop.unitree.com/search/suggest.json?q=G1...) returned the robot, "Go2/G1 Battery" and "Unitree A1 Motor", no G1 motor listing.

## 12. Blocked / not covered

- BLOCKED: https://support.unitree.com/home/en/G1_developer returned HTTP 567 (anti-bot interstitial) to plain curl. Not retried with a disguised client. Page bodies were read from doc-cdn.unitree.com instead, so I had no navigation index.
- Doc-cdn scan coverage: `/11/<n>/en/` for n = 215–420 and 700–900 only. Numbers outside those ranges were NOT scanned (not "empty"). Read in full: 223, 233, 235, 238, 254, 308. Read in the relevant part: 248 (ankle/waist text), 251 (intro, parameters, structs), 300, 306, 768, 815 (opening sections). Keyword-grepped only (motor/encoder/reducer/gear/485/ethercat/battery/bearing/serial): 227, 228, 242, 247, 249, 252, 255, 266, 267, 709, 731, 733, 734, 786. Page 228 links only remote-control key-sticker PDFs (not downloaded).
- G1 User Manual: 31 page images (the record's note says 62; the HTML has 31 images, each referenced twice as src and href), OCR'd with tesseract; only page 4 (quoted above) was checked by eye. The spec table page (printed p.6) OCR'd with errors and repeats the product-page rows; not quoted.
- GitHub: `unitree_sdk2`, `unitree_ros`, `unitree_rl_lab`, `unitree_mujoco`, `unitree_rl_gym` cloned at the SHAs in the URLs above. `unitree_mujoco` G1 files gave joint order only (MUJOCO-INDEX, Chinese: "G1 全身关节电机顺序" = "G1 whole-body joint motor order"); nothing on internals.
- teardex.com not used.
