// Display names and canonical units for spec keys, in display order.
export const SPECS: Record<string, { label: string; unit: string; desc: string }> = {
  peak_torque_nm: { label: "Peak torque", unit: "N·m", desc: "Most torque the vendor says it can give, briefly" },
  rated_torque_nm: { label: "Rated torque", unit: "N·m", desc: "Torque it can hold continuously" },
  stall_torque_nm: { label: "Stall torque", unit: "N·m", desc: "Torque at zero speed" },
  backdrive_torque_nm: { label: "Backdrive torque", unit: "N·m", desc: "Torque to turn the unpowered output by hand" },
  no_load_speed_rpm: { label: "No-load speed", unit: "rpm", desc: "Output speed with nothing attached" },
  rated_speed_rpm: { label: "Rated speed", unit: "rpm", desc: "Output speed at rated torque" },
  nominal_voltage_v: { label: "Nominal voltage", unit: "V", desc: "Supply voltage it is rated at" },
  voltage_min_v: { label: "Voltage, min", unit: "V", desc: "Lowest supply voltage" },
  voltage_max_v: { label: "Voltage, max", unit: "V", desc: "Highest supply voltage" },
  rated_current_a: { label: "Rated current", unit: "A", desc: "Current at rated torque" },
  peak_current_a: { label: "Peak current", unit: "A", desc: "Current at peak torque" },
  stall_current_a: { label: "Stall current", unit: "A", desc: "Current at stall torque" },
  no_load_current_a: { label: "No-load current", unit: "A", desc: "Current spinning with nothing attached" },
  standby_current_a: { label: "Standby current", unit: "A", desc: "Current when idle" },
  rated_power_w: { label: "Rated power", unit: "W", desc: "Output power at the rated point" },
  torque_constant_nm_per_a: { label: "Torque constant", unit: "N·m/A", desc: "Torque per amp of current" },
  kv_rpm_per_v: { label: "Kv", unit: "rpm/V", desc: "Motor speed per volt" },
  back_emf_v_per_krpm: { label: "Back-EMF constant", unit: "V/krpm", desc: "Voltage the motor generates when spun" },
  resistance_ohm: { label: "Resistance", unit: "Ω", desc: "Winding resistance" },
  inductance_mh: { label: "Inductance", unit: "mH", desc: "Winding inductance" },
  poles: { label: "Poles", unit: "", desc: "Magnetic poles in the motor" },
  pole_pairs: { label: "Pole pairs", unit: "", desc: "Pairs of magnetic poles in the motor" },
  gear_ratio: { label: "Gear ratio", unit: ": 1", desc: "Motor turns per output turn" },
  backlash_arcmin: { label: "Backlash", unit: "arcmin", desc: "Play in the output before the gears engage" },
  inertia_kg_m2: { label: "Inertia", unit: "kg·m²", desc: "Resistance to changes in speed" },
  mass_g: { label: "Mass", unit: "g", desc: "Weight of the whole unit" },
  outer_diameter_mm: { label: "Outer diameter", unit: "mm", desc: "Width of the round body" },
  length_mm: { label: "Length", unit: "mm", desc: "Depth along the output axis" },
  width_mm: { label: "Width", unit: "mm", desc: "Width of the body" },
  height_mm: { label: "Height", unit: "mm", desc: "Height of the body" },
  through_hole_mm: { label: "Through hole", unit: "mm", desc: "Bore through the centre for cables" },
  encoder_counts_per_rev: { label: "Encoder resolution", unit: "counts/rev", desc: "Position steps per turn" },
  max_radial_load_n: { label: "Radial load, max", unit: "N", desc: "Side load the output bearing takes" },
  max_axial_load_n: { label: "Axial load, max", unit: "N", desc: "Push or pull load along the axis" },
  operating_temp_min_c: { label: "Operating temp, min", unit: "°C", desc: "Coldest it is rated to run" },
  operating_temp_max_c: { label: "Operating temp, max", unit: "°C", desc: "Hottest it is rated to run" },
};

// how the spec sheet groups specs, in display order
export const SPEC_GROUPS: { title: string; keys: string[] }[] = [
  { title: "Torque", keys: ["peak_torque_nm", "rated_torque_nm", "stall_torque_nm", "backdrive_torque_nm"] },
  { title: "Speed", keys: ["no_load_speed_rpm", "rated_speed_rpm"] },
  {
    title: "Electrical",
    keys: ["nominal_voltage_v", "voltage_min_v", "voltage_max_v", "rated_current_a", "peak_current_a", "stall_current_a", "no_load_current_a", "standby_current_a", "rated_power_w", "torque_constant_nm_per_a", "kv_rpm_per_v", "back_emf_v_per_krpm", "resistance_ohm", "inductance_mh", "poles", "pole_pairs"],
  },
  { title: "Gearing", keys: ["gear_ratio", "backlash_arcmin", "inertia_kg_m2"] },
  { title: "Size and mass", keys: ["mass_g", "outer_diameter_mm", "length_mm", "width_mm", "height_mm", "through_hole_mm"] },
  { title: "Feedback", keys: ["encoder_counts_per_rev"] },
  { title: "Loads and temperature", keys: ["max_radial_load_n", "max_axial_load_n", "operating_temp_min_c", "operating_temp_max_c"] },
];

export const ATTRIBUTES: Record<string, { label: string; desc: string }> = {
  ip_rating: { label: "IP rating", desc: "Protection against dust and water" },
  encoder: { label: "Encoder", desc: "How it senses position" },
  motor_type: { label: "Motor type", desc: "Kind of motor inside" },
  gear_material: { label: "Gear material", desc: "What the gears are made of" },
  connector: { label: "Connector", desc: "Plugs for power and data" },
};

export const INTERFACES: Record<string, string> = {
  can: "CAN",
  can_fd: "CAN FD",
  ethercat: "EtherCAT",
  rs485: "RS-485",
  ttl: "TTL",
  uart: "UART",
  pwm: "PWM",
  usb: "USB",
};

// Chart identity per vendor is shape alone, drawn in ink: Pilot Light keeps colour for exceptions.
// Vendor identity on charts is colour, named everywhere it appears (chips, tooltips, table).
// Validated with the dataviz palette checker on the chart surface (#fbf8f2); no orange,
// which Pilot Light reserves for focus.
export const VENDOR_MARK: Record<string, { color: string; shape: "circle" }> = {
  robstride: { color: "#2a78d6", shape: "circle" },
  cubemars: { color: "#1baf7a", shape: "circle" },
  robotis: { color: "#7a2fa0", shape: "circle" },
  myactuator: { color: "#d4a900", shape: "circle" },
  damiao: { color: "#e87ba4", shape: "circle" },
  // the only further hue that passes the checker against every other slot (--pairs all, as on a scatter);
  // the remaining vendors share the neutral "other" tone below
  unitree: { color: "#008300", shape: "circle" },
};

// any vendor without an assigned colour is drawn in a neutral "other" tone
export const markOf = (slug: string) => VENDOR_MARK[slug] ?? { color: "#9a8f80", shape: "circle" as const };

export const shapePath = (shape: string, x: number, y: number, r: number): string => {
  const p = (dx: number, dy: number) => `${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)}`;
  switch (shape) {
    case "square":
      return `M${p(-r * 0.85, -r * 0.85)}H${(x + r * 0.85).toFixed(1)}V${(y + r * 0.85).toFixed(1)}H${(x - r * 0.85).toFixed(1)}Z`;
    case "triangle":
      return `M${p(0, -r * 1.1)}L${p(r, r * 0.8)}L${p(-r, r * 0.8)}Z`;
    case "triangle-down":
      return `M${p(0, r * 1.1)}L${p(r, -r * 0.8)}L${p(-r, -r * 0.8)}Z`;
    case "diamond":
      return `M${p(0, -r * 1.15)}L${p(r * 1.15, 0)}L${p(0, r * 1.15)}L${p(-r * 1.15, 0)}Z`;
    default:
      return `M${p(-r, 0)}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
  }
};
