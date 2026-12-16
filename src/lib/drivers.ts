// Motor drivers (data/drivers/): servo drives, BLDC/FOC controller boards, stepper and brushed DC
// drivers sold on their own, and what the pages work out from them: labels, the datasheet's rows,
// the quoted lists (buses, control modes, feedback, motor types) as words, and the links to the
// actuators, robots and hands a source documents running on each. A driver built into an actuator
// is the actuator's (actuator.driver, which names the driver record when the board is sold too). Nothing scores a driver: each number is a sourced value.
import { driverRecords, shortVendor, actuators, type DriverRecord } from "./data";
import { robots } from "./robots";
import { headline, type Headline } from "./headline";
import { actuatorHref, driverHref, handHref, robotHref } from "./routes";
import type { SpecLabel } from "./kit";
import { isZh, t } from "./i18n";

export type Driver = DriverRecord;
export const drivers: Driver[] = driverRecords;
export const driverById = (id: string) => drivers.find((d) => d.id === id);

export const driverModel = (d: Driver) => `${d.model}${d.variant ? ` ${d.variant}` : ""}`;
/** "ODrive S1": the short vendor and the model, without the vendor twice when the model carries it */
export const driverName = (d: Driver) => {
  const v = shortVendor(d.vendor);
  const m = driverModel(d);
  return m.toLowerCase().startsWith(v.toLowerCase()) ? m : `${v} ${m}`;
};

export const DRIVER_KIND_LABEL: Record<string, string> = {
  servo_drive: "servo drive",
  bldc_controller: "BLDC controller",
  stepper_driver: "stepper driver",
  dc_driver: "brushed DC driver",
};
// a 16×16 line icon per kind, drawn with currentColor
export const DRIVER_KIND_ICON: Record<string, string> = {
  servo_drive: '<path d="M3 2.5h10v11H3zM5.5 5h5M5.5 7.5h5M6 13.5v-3h4v3" />',
  bldc_controller: '<path d="M2.5 4h11v8h-11zM5 4V2.5M8 4V2.5M11 4V2.5M5 12v1.5M8 12v1.5M11 12v1.5M6 6.5h4v3H6z" />',
  stepper_driver: '<path d="M2.5 4h11v8h-11zM4.5 10V8h2V6h2v2h2v2" />',
  dc_driver: '<path d="M2.5 4h11v8h-11zM5 8h2M9 8h2M10 7v2" />',
};

/** a driver's buses, labelled */
export const DRIVER_INTERFACES: Record<string, string> = {
  can: "CAN",
  can_fd: "CAN FD",
  canopen: "CANopen",
  ethercat: "EtherCAT",
  rs485: "RS-485",
  rs232: "RS-232",
  modbus_rtu: "Modbus RTU",
  ethernet: "Ethernet",
  ethernet_ip: "EtherNet/IP",
  profinet: "PROFINET",
  uart: "UART",
  usb: "USB",
  spi: "SPI",
  i2c: "I²C",
  step_dir: "Step/dir",
  pwm: "PWM",
  analog: "Analog",
  io: "Digital I/O",
};
export const CONTROL_LABEL: Record<string, string> = { foc: "FOC", trapezoidal: "trapezoidal", torque: "torque", velocity: "velocity", position: "position", impedance: "impedance", voltage: "voltage" };
export const FEEDBACK_LABEL: Record<string, string> = {
  hall: "Hall sensors",
  incremental: "incremental encoder",
  absolute: "absolute encoder",
  onboard_encoder: "encoder on board",
  spi_encoder: "SPI encoder",
  biss: "BiSS",
  ssi: "SSI",
  endat: "EnDat",
  sin_cos: "sin/cos",
  resolver: "resolver",
  sensorless: "sensorless",
};
export const MOTOR_LABEL: Record<string, string> = { bldc: "BLDC", pmsm: "PMSM", brushed_dc: "brushed DC", stepper: "stepper", voice_coil: "voice coil", linear: "linear", ac_induction: "AC induction" };

const labels = (map: Record<string, string>) => (x?: { list: string[] }) => [...(x?.list ?? [])].sort((a, b) => Object.keys(map).indexOf(a) - Object.keys(map).indexOf(b)).map((k) => map[k] ?? k);
export const busLabels = (d: Driver) => labels(DRIVER_INTERFACES)(d.interfaces);
export const controlLabels = (d: Driver) => labels(CONTROL_LABEL)(d.control);
export const feedbackLabels = (d: Driver) => labels(FEEDBACK_LABEL)(d.feedback);
export const motorLabels = (d: Driver) => labels(MOTOR_LABEL)(d.motors);

/** open source in the table's sense: a source names a license for its hardware or its firmware */
export const openSource = (d: Driver) => {
  const hw = d.attributes?.hardware_license?.[0]?.value;
  const fw = d.attributes?.firmware_license?.[0]?.value;
  return hw && fw ? "hardware and firmware" : hw ? "hardware" : fw ? "firmware" : null;
};

/** driver record specs, labelled as on the driver pages */
export const DRIVER_SPECS: Record<string, SpecLabel> = {
  axes: { label: "Axes", unit: "" },
  voltage_min_v: { label: "Minimum voltage", unit: "V" },
  voltage_max_v: { label: "Maximum voltage", unit: "V" },
  nominal_voltage_v: { label: "Nominal voltage", unit: "V" },
  continuous_current_a: { label: "Continuous current", unit: "A" },
  peak_current_a: { label: "Peak current", unit: "A" },
  continuous_power_w: { label: "Continuous power", unit: "W" },
  peak_power_w: { label: "Peak power", unit: "W" },
  current_loop_khz: { label: "Current loop", unit: "kHz" },
  velocity_loop_khz: { label: "Velocity loop", unit: "kHz" },
  position_loop_khz: { label: "Position loop", unit: "kHz" },
  pwm_frequency_khz: { label: "PWM frequency", unit: "kHz" },
  mass_g: { label: "Mass", unit: "g" },
  length_mm: { label: "Length", unit: "mm" },
  width_mm: { label: "Width", unit: "mm" },
  height_mm: { label: "Height", unit: "mm" },
};
export const DRIVER_SPEC_GROUPS: { title: string; keys: string[] }[] = [
  { title: "Power", keys: ["axes", "voltage_min_v", "voltage_max_v", "nominal_voltage_v", "continuous_current_a", "peak_current_a", "continuous_power_w", "peak_power_w"] },
  { title: "Control", keys: ["current_loop_khz", "velocity_loop_khz", "position_loop_khz", "pwm_frequency_khz"] },
  { title: "Size and mass", keys: ["mass_g", "length_mm", "width_mm", "height_mm"] },
];

export const spec = (d: Driver, key: string): Headline | null => (d.specs ? headline(d, key) : null);
/** the unit the source wrote for the headline value ("A rms", "A peak"), for a table cell's title */
export const statedUnit = (d: Driver, key: string) => spec(d, key)?.claim.stated_unit;

/** the voltage range as text: "10–44", "48", or null */
export const voltText = (d: Driver) => {
  const lo = spec(d, "voltage_min_v")?.value;
  const hi = spec(d, "voltage_max_v")?.value;
  const nom = spec(d, "nominal_voltage_v")?.value;
  return lo !== undefined && hi !== undefined ? `${lo}–${hi}` : hi !== undefined ? `≤ ${hi}` : nom !== undefined ? String(nom) : null;
};

// ---------- drives: what it runs ----------

const actuatorIds = new Set(actuators.map((a) => a.id));
const robotSlugs = new Set(robots.map((r) => r.slug));
export type DriveLink = { label: string; href?: string; what: "actuator" | "robot" | "hand" | null; source: string; quote: string; note?: string };
export const drivesOf = (d: Driver): DriveLink[] =>
  (d.drives ?? []).map((x) => {
    const href = x.actuator && actuatorIds.has(x.actuator) ? actuatorHref(x.actuator) : x.robot && robotSlugs.has(x.robot) ? robotHref(x.robot) : x.hand ? handHref(x.hand) : undefined;
    const what = x.actuator && actuatorIds.has(x.actuator) ? "actuator" : x.robot && robotSlugs.has(x.robot) ? "robot" : x.hand ? "hand" : null;
    return { label: x.label, href, what, source: x.source, quote: x.quote, note: x.note };
  });
/** the drivers documented to run an actuator, a robot (by page slug) or a hand */
export const driversForActuator = (id: string) => drivers.filter((d) => d.drives?.some((x) => x.actuator === id));
export const driversForRobot = (slug: string) => drivers.filter((d) => d.drives?.some((x) => x.robot === slug));
export const driversForHand = (id: string) => drivers.filter((d) => d.drives?.some((x) => x.hand === id));
/** the actuators whose own record names this driver (actuator.driver.id): built in, or the drive the maker names */
export const actuatorsWithDriver = (id: string) => actuators.filter((a) => a.driver?.id === id);

/** an actuator's driver as one datasheet value: the driver's name (linked) and whether it is built in */
export const driverOfActuator = (a: (typeof actuators)[number]): { text: string; href?: string; integrated: boolean } | null => {
  const x = a.driver;
  if (!x) return null;
  const d = x.id ? driverById(x.id) : undefined;
  if (!d) return x.integrated ? { text: "built in", integrated: true } : null;
  // the actuator's own maker's board needs no vendor name ("AK Series Driver Board AK60-4820-1C-A2")
  const name = d.id.split("/")[0] === a.id.split("/")[0] ? driverModel(d) : driverName(d);
  return { text: x.integrated ? `${name}, built in` : name, href: driverHref(d.id), integrated: x.integrated };
};

/** drivers a vendor makes */
export const driversOf = (vendorSlug: string) => drivers.filter((d) => d.id.split("/")[0] === vendorSlug);

/** a sentence or two saying what the driver is, from its record */
export const driverSummary = (d: Driver) => {
  if (isZh()) return driverSummaryZh(d);
  const kind = DRIVER_KIND_LABEL[d.kind] ?? d.kind;
  const axes = spec(d, "axes")?.value;
  const volt = voltText(d);
  const cont = spec(d, "continuous_current_a");
  const peak = spec(d, "peak_current_a");
  const open = openSource(d);
  const facts = [volt && `${volt} V`, cont && `${cont.value} A continuous`, peak && `${peak.value} A peak`].filter(Boolean);
  const buses = busLabels(d);
  const control = controlLabels(d);
  const runs = (d.drives ?? []).map((x) => x.label);
  return [
    `The ${driverName(d)} is a${axes && axes > 1 ? ` ${axes}-axis` : ""} ${kind}${facts.length ? `: ${facts.join(", ")}` : ""}.`,
    control.length || buses.length ? `It does ${control.length ? `${control.join(", ")} control` : "its control"}${buses.length ? ` over ${buses.join(", ")}` : ""}.` : "",
    open ? `Its ${open} ${open.includes("and") ? "are" : "is"} open source.` : "",
    runs.length ? `Its sources show it running ${runs.slice(0, 3).join(", ")}${runs.length > 3 ? ` and ${runs.length - 3} more` : ""}.` : "",
  ]
    .filter(Boolean)
    .join(" ");
};

// the same sentences in Chinese, written whole (lib/summary.ts says why); every figure the English
// carries is here too, untouched (scripts/check-zh.ts)
const OPEN_ZH: Record<string, string> = { hardware: "硬件", firmware: "固件", "hardware and firmware": "硬件和固件" };
const driverSummaryZh = (d: Driver) => {
  const axes = spec(d, "axes")?.value;
  const volt = voltText(d);
  const cont = spec(d, "continuous_current_a");
  const peak = spec(d, "peak_current_a");
  const open = openSource(d);
  const facts = [volt && `${volt} V`, cont && `持续电流 ${cont.value} A`, peak && `峰值电流 ${peak.value} A`].filter(Boolean);
  const buses = busLabels(d);
  const control = controlLabels(d).map((w) => t(w));
  const runs = (d.drives ?? []).map((x) => x.label);
  const ctl = control.length ? `${control.join("、")} 控制` : "";
  const kind = t(DRIVER_KIND_LABEL[d.kind] ?? d.kind);
  // a half-width space between Chinese and a Latin word or a figure, as the rest of the zh text has
  const sp = (s: string) => (/^[\w$]/.test(s) ? " " : "");
  return [
    `${driverName(d)} 是一款${axes && axes > 1 ? ` ${axes} 轴` : sp(kind)}${kind}${facts.length ? `：${facts.join("，")}` : ""}。`,
    buses.length ? `它通过 ${buses.join("、")} ${ctl ? `实现 ${ctl}` : "通信"}。` : ctl ? `它支持 ${ctl}。` : "",
    open ? `其${OPEN_ZH[open] ?? open}已开源。` : "",
    runs.length ? `其来源显示它可驱动 ${runs.slice(0, 3).join("、")}${runs.length > 3 ? ` 等，另有 ${runs.length - 3} 款` : ""}。` : "",
  ]
    .filter(Boolean)
    .join("");
};

export { driverHref };
