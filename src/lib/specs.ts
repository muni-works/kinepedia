// Display names and canonical units for spec keys, in display order.
export const SPECS: Record<string, { label: string; unit: string }> = {
  peak_torque_nm: { label: "Peak torque", unit: "N·m" },
  rated_torque_nm: { label: "Rated torque", unit: "N·m" },
  stall_torque_nm: { label: "Stall torque", unit: "N·m" },
  backdrive_torque_nm: { label: "Backdrive torque", unit: "N·m" },
  no_load_speed_rpm: { label: "No-load speed", unit: "rpm" },
  rated_speed_rpm: { label: "Rated speed", unit: "rpm" },
  nominal_voltage_v: { label: "Nominal voltage", unit: "V" },
  voltage_min_v: { label: "Voltage, min", unit: "V" },
  voltage_max_v: { label: "Voltage, max", unit: "V" },
  rated_current_a: { label: "Rated current", unit: "A" },
  peak_current_a: { label: "Peak current", unit: "A" },
  stall_current_a: { label: "Stall current", unit: "A" },
  no_load_current_a: { label: "No-load current", unit: "A" },
  standby_current_a: { label: "Standby current", unit: "A" },
  rated_power_w: { label: "Rated power", unit: "W" },
  torque_constant_nm_per_a: { label: "Torque constant", unit: "N·m/A" },
  kv_rpm_per_v: { label: "Kv", unit: "rpm/V" },
  back_emf_v_per_krpm: { label: "Back-EMF constant", unit: "V/krpm" },
  resistance_ohm: { label: "Resistance", unit: "Ω" },
  inductance_mh: { label: "Inductance", unit: "mH" },
  poles: { label: "Poles", unit: "" },
  pole_pairs: { label: "Pole pairs", unit: "" },
  gear_ratio: { label: "Gear ratio", unit: ": 1" },
  backlash_arcmin: { label: "Backlash", unit: "arcmin" },
  inertia_kg_m2: { label: "Inertia", unit: "kg·m²" },
  mass_g: { label: "Mass", unit: "g" },
  outer_diameter_mm: { label: "Outer diameter", unit: "mm" },
  length_mm: { label: "Length", unit: "mm" },
  width_mm: { label: "Width", unit: "mm" },
  height_mm: { label: "Height", unit: "mm" },
  through_hole_mm: { label: "Through hole", unit: "mm" },
  encoder_counts_per_rev: { label: "Encoder resolution", unit: "counts/rev" },
  max_radial_load_n: { label: "Radial load, max", unit: "N" },
  max_axial_load_n: { label: "Axial load, max", unit: "N" },
  operating_temp_min_c: { label: "Operating temp, min", unit: "°C" },
  operating_temp_max_c: { label: "Operating temp, max", unit: "°C" },
};

export const ATTRIBUTES: Record<string, string> = {
  ip_rating: "IP rating",
  encoder: "Encoder",
  motor_type: "Motor type",
  gear_material: "Gear material",
  connector: "Connector",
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

// Chart identity per vendor: validated color (dataviz validator, light surface #f4f2ec, all pairs) plus a shape,
// so identity never rests on color alone.
export const VENDOR_MARK: Record<string, { color: string; shape: "circle" | "square" | "triangle" | "diamond" | "triangle-down" }> = {
  robstride: { color: "#2a78d6", shape: "circle" },
  cubemars: { color: "#e0561f", shape: "square" },
  robotis: { color: "#1baf7a", shape: "triangle" },
  myactuator: { color: "#7a2fa0", shape: "diamond" },
  damiao: { color: "#d4a900", shape: "triangle-down" },
};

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
