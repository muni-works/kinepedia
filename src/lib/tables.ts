// Columns, rows, facets and chart points for the three table pages (actuators, robots, vendors),
// built from records through src/lib so the table, the filter bar and the chart all read the same
// values. The actuator builder takes the items, so /actuators/ and the topic lists share it.
// Row ids are record ids (actuator id, robot slug, vendor slug); chart points use the same ids,
// which is how the chart fades what the filter bar hides.
import { actuators, shortVendor, vendorSlug, vendors, vendorRecords, type Actuator } from "./data";
import { actuatorPic, robotPic, handPic, driverPic } from "./pics";
import { driverPhoto } from "./driver-photos";
import { drivers, driverById, driverName, driverModel, spec as driverSpec, statedUnit, voltText, busLabels as driverBuses, controlLabels, feedbackLabels, openSource, DRIVER_KIND_LABEL, DRIVER_KIND_ICON, type Driver } from "./drivers";
import { handPhoto } from "./hand-photos";
import { hands, handName, handModel, spec as handSpec, forcePerKg, gripPerKg, dofPerKusd, busLabels as handBuses, ratioText, HAND_KIND_LABEL, HAND_KIND_ICON, DRIVE_LABEL, type Hand } from "./hands";
import { robots, TYPE_LABEL, TYPE_ICON, AVAILABILITY_WORD, AVAILABILITY_LABEL } from "./robots";
import { headline, nominalVoltages, topTorque, torqueDensity, fmt, isQdd, QDD_NOTE } from "./headline";
import { lowestPrice, lowestUsd, money } from "./price";
import { roundText } from "./round";
import { INTERFACES } from "./specs";
import { actuatorHref, driverHref, handHref, robotHref, vendorHref } from "./routes";
import { teleopOf } from "./teleop";
import { isZh, t } from "./i18n";
import { nameZh } from "./names";
import { actuatorTile, robotTile, type Column, type Row, type Facet, type SortOption, type ActuatorTile, type RobotTile } from "./kit";

const num = (v: number | undefined | null) => (v === undefined || v === null ? null : roundText(v));

/** a chart axis: a numeric data key on the rows */
export type ChartMetric = { label: string; unit: string };
/** a chart point: same id as its table row; v holds the row's numbers by data key */
export type ChartPoint = { id: string; name: string; href: string; v: Record<string, number> };

/** points from rows: every positive number in row.data under the chart's metric keys */
const pointsOf = (rows: Row[], keys: string[], name: (r: Row) => string, href: (r: Row) => string): ChartPoint[] =>
  rows.map((r) => ({
    id: r.id,
    name: name(r),
    href: href(r),
    v: Object.fromEntries(keys.flatMap((k) => (typeof r.data?.[k] === "number" && (r.data[k] as number) > 0 ? [[k, r.data[k] as number]] : []))),
  }));

// ---------- actuators ----------

const BUS_ORDER = Object.keys(INTERFACES);
const busLabels = (a: Actuator) => [...(a.interfaces ?? [])].sort((x, y) => BUS_ORDER.indexOf(x) - BUS_ORDER.indexOf(y)).map((i) => INTERFACES[i] ?? i);
const driveOf = (a: Actuator) => (a.transmission?.type && a.transmission.type !== "unknown" ? a.transmission.type : null);
const modelOf = (a: Actuator) => `${a.model}${a.variant ? ` ${a.variant}` : ""}`;

export const ACTUATOR_COLUMNS: Column[] = [
  { key: "vendor", label: "Vendor", role: "vendor", align: "text", sort: "asc" },
  { key: "name", label: "Actuator", align: "text", role: "name" },
  { key: "price", label: "Price", unit: "from", sort: "asc" },
  { key: "density", label: "Density", unit: "N·m/kg", align: "text", sort: "desc", title: "Top torque per kilogram" },
  { key: "drive", label: "Drive", unit: "type", align: "text", sort: "asc" },
  { key: "peak", label: "Peak", unit: "N·m", sort: "desc", title: "Top torque: peak, or stall where no peak is published" },
  { key: "rated", label: "Rated", unit: "N·m", sort: "desc" },
  { key: "speed", label: "Speed", unit: "rpm", sort: "desc", title: "No-load speed" },
  { key: "mass", label: "Mass", unit: "g", sort: "asc" },
  { key: "ratio", label: "Ratio", unit: ": 1", sort: "asc" },
  { key: "volt", label: "Voltage", unit: "V", align: "text", sort: "desc" },
  { key: "bus", label: "Bus", unit: "interface", align: "text" },
];

export const ACTUATOR_FACETS: Facet[] = [
  { key: "drive", label: "Drive", kind: "set" },
  { key: "bus", label: "Bus", kind: "set" },
  { key: "driver", label: "Driver", kind: "set" },
  { key: "volt", label: "Voltage", kind: "set" },
  { key: "peak", label: "Peak", kind: "range", unit: "N·m" },
  { key: "speed", label: "Speed", kind: "range", unit: "rpm" },
  { key: "mass", label: "Mass", kind: "range", unit: "g" },
  { key: "price", label: "Price", kind: "range", unit: "$" },
];

export const ACTUATOR_SORTS: SortOption[] = [
  { key: "density", label: "Density", first: "desc" },
  { key: "peak", label: "Peak", first: "desc" },
  { key: "speed", label: "Speed", first: "desc" },
  { key: "mass", label: "Mass", first: "asc" },
  { key: "price", label: "Price", first: "asc" },
];
export const ACTUATOR_SORT = { key: "density", dir: "desc" } as const;

export const ACTUATOR_METRICS: Record<string, ChartMetric> = {
  mass: { label: "Mass", unit: "g" },
  peak: { label: "Peak", unit: "N·m" },
  rated: { label: "Rated", unit: "N·m" },
  speed: { label: "Speed", unit: "rpm" },
  density: { label: "Density", unit: "N·m/kg" },
  price: { label: "Price", unit: "USD" },
  ratio: { label: "Ratio", unit: ": 1" },
};

export const actuatorRows = (items: Actuator[]): Row[] => {
  // the density bar is full at the densest of these items
  const top = Math.max(0, ...items.map((a) => torqueDensity(a)?.value ?? 0));
  return items.map((a) => {
    const t = topTorque(a);
    const d = torqueDensity(a);
    const rated = headline(a, "rated_torque_nm");
    const speed = headline(a, "no_load_speed_rpm");
    const mass = headline(a, "mass_g");
    const ratio = headline(a, "gear_ratio");
    const price = lowestPrice(a.prices);
    const volts = nominalVoltages(a);
    const buses = busLabels(a);
    const drive = driveOf(a);
    const qdd = isQdd(a);
    const model = modelOf(a);
    const vendor = shortVendor(a.vendor);
    return {
      id: a.id,
      name: model,
      cells: {
        vendor: { text: vendor, href: vendorHref(vendorSlug(a)), title: vendor !== a.vendor ? a.vendor : undefined },
        name: { text: model, href: actuatorHref(a.id), card: a.id, thumb: actuatorPic(a.id) },
        price: price ? money(price.amount, price.currency) : null,
        density: d ? { bar: top ? d.value / top : 0, text: roundText(d.value).replace("~", "") } : null,
        drive: drive || qdd ? { text: [drive, qdd && "QDD"].filter(Boolean).join(" · "), title: qdd ? QDD_NOTE : undefined } : null,
        peak: t ? (t.basis === "stall" ? { text: roundText(t.value), title: "Stall torque: no peak torque published" } : roundText(t.value)) : null,
        rated: num(rated?.value),
        speed: num(speed?.value),
        mass: num(mass?.value),
        ratio: num(ratio?.value),
        volt: volts.length ? volts.map(fmt).join(" ") : null,
        bus: buses.length ? { chips: buses } : null,
      },
      data: {
        name: `${a.vendor} ${vendor} ${model}`.toLowerCase(),
        vendor: vendor.toLowerCase(),
        price: lowestUsd(a.prices),
        density: d?.value,
        drive: drive ?? undefined,
        peak: t?.value,
        rated: rated?.value,
        speed: speed?.value,
        mass: mass?.value,
        ratio: ratio?.value,
        volt: volts.join("|"),
        bus: buses.join("|"),
        driver: driverFacet(a),
      },
    };
  });
};

/** the driver filter's values: "built in" where the driver sits inside, and the named driver's name */
const driverFacet = (a: Actuator) => {
  const d = a.driver?.id ? driverById(a.driver.id) : undefined;
  return [a.driver?.integrated && "built in", d && driverName(d)].filter(Boolean).join("|") || undefined;
};

export const actuatorPoints = (items: Actuator[], rows: Row[]) => {
  const byId = new Map(items.map((a) => [a.id, a]));
  return pointsOf(rows, Object.keys(ACTUATOR_METRICS), (r) => byId.get(r.id)!.vendor + " " + (r.name ?? r.id), (r) => actuatorHref(byId.get(r.id)!.id));
};

/** the card the chart's side panel shows under the pointer */
export const actuatorTiles = (items: Actuator[]): Record<string, ActuatorTile> =>
  Object.fromEntries(items.map((a) => [a.id, actuatorTile(a, { specs: ["torque", "mass", "density", "price"] })]));

// ---------- robots ----------

export const ROBOT_COLUMNS: Column[] = [
  { key: "vendor", label: "Vendor", role: "vendor", align: "text", sort: "asc" },
  { key: "name", label: "Robot", align: "text", role: "name" },
  { key: "price", label: "Price", unit: "from", sort: "desc" },
  { key: "type", label: "Type", align: "text", sort: "asc", filter: true },
  { key: "status", label: "Status", align: "text", sort: "asc", filter: true },
  { key: "height", label: "Height", unit: "cm", sort: "desc" },
  { key: "mass", label: "Mass", unit: "kg", sort: "asc" },
  { key: "dof", label: "DOF", unit: "joints", sort: "desc", title: "Degrees of freedom" },
  { key: "payload", label: "Payload", unit: "kg", sort: "desc" },
  { key: "makers", label: "Actuators", unit: "vendor", align: "text", sort: "asc", title: "Whose actuators it uses, from its sources" },
];

export const ROBOT_FACETS: Facet[] = [
  { key: "type", label: "Type", kind: "set" },
  { key: "status", label: "Status", kind: "set" },
  { key: "makers", label: "Actuators", kind: "set" },
  { key: "price", label: "Price", kind: "range", unit: "$" },
  { key: "height", label: "Height", kind: "range", unit: "cm" },
  { key: "mass", label: "Mass", kind: "range", unit: "kg" },
];

export const ROBOT_SORTS: SortOption[] = [
  { key: "price", label: "Price", first: "desc" },
  { key: "height", label: "Height", first: "desc" },
  { key: "mass", label: "Mass", first: "asc" },
  { key: "dof", label: "DOF", first: "desc" },
  { key: "payload", label: "Payload", first: "desc" },
];
export const ROBOT_SORT = { key: "price", dir: "desc" } as const;

export const ROBOT_METRICS: Record<string, ChartMetric> = {
  mass: { label: "Mass", unit: "kg" },
  price: { label: "Price", unit: "USD" },
  height: { label: "Height", unit: "cm" },
  dof: { label: "DOF", unit: "joints" },
  payload: { label: "Payload", unit: "kg" },
};

const actuatorMaker = new Map(actuators.map((a) => [a.id, { slug: vendorSlug(a), name: shortVendor(a.vendor) }]));

export const robotRows = (): Row[] =>
  robots.map((r) => {
    const rec = r.record!;
    const spec = (k: string) => (rec.specs ? headline(rec, k) : null);
    const height = spec("height_mm");
    const mass = spec("mass_kg");
    const dof = spec("dof");
    const payload = spec("payload_kg");
    const price = lowestPrice(rec.prices);
    const status = rec.availability.status;
    const word = AVAILABILITY_WORD[status] ?? status;
    // whose actuators it uses: the vendors of the actuators its sources tie to it
    const ids = [...r.uses.map((u) => u.id), ...(rec.actuators ?? []).flatMap((x) => (x.actuator ? [x.actuator] : []))];
    const makers = [...new Map(ids.flatMap((id) => (actuatorMaker.has(id) ? [[actuatorMaker.get(id)!.slug, actuatorMaker.get(id)!.name] as const] : []))).values()];
    const vendor = shortVendor(rec.vendor);
    const type = TYPE_LABEL[rec.type] ?? rec.type;
    return {
      id: r.slug,
      name: `${vendor} ${r.name}`,
      cells: {
        vendor: r.vendor ? { text: vendor, href: vendorHref(r.vendor), title: vendor !== rec.vendor ? rec.vendor : undefined } : vendor,
        name: { text: r.name, href: robotHref(r.slug), thumb: robotPic(r.slug) },
        price: price ? money(price.amount, price.currency) : null,
        type: { icon: TYPE_ICON[rec.type] ?? TYPE_ICON.other, text: type },
        status: { chips: [word], live: status === "on_sale" ? [word] : [], good: status === "open_source" ? [word] : [] },
        height: num(height ? height.value / 10 : null),
        mass: num(mass?.value),
        dof: num(dof?.value),
        payload: num(payload?.value),
        makers: makers.length ? makers.join(", ") : null,
      },
      data: {
        name: `${rec.vendor} ${vendor} ${r.name}`.toLowerCase(),
        vendor: vendor.toLowerCase(),
        price: lowestUsd(rec.prices),
        type,
        status: AVAILABILITY_LABEL[status] ?? word,
        height: height ? height.value / 10 : undefined,
        mass: mass?.value,
        dof: dof?.value,
        payload: payload?.value,
        makers: makers.join("|"),
      },
    };
  });

export const robotPoints = (rows: Row[]) => pointsOf(rows, Object.keys(ROBOT_METRICS), (r) => r.name ?? r.id, (r) => robotHref(r.id));

export const robotTiles = (): Record<string, RobotTile> => Object.fromEntries(robots.map((r) => [r.slug, robotTile(r)]));

// ---------- hands ----------

export const HAND_COLUMNS: Column[] = [
  { key: "vendor", label: "Vendor", role: "vendor", align: "text", sort: "asc" },
  { key: "name", label: "Hand", align: "text", role: "name" },
  { key: "price", label: "Price", unit: "from", sort: "asc" },
  { key: "kind", label: "Kind", align: "text", sort: "asc", filter: true },
  { key: "fingers", label: "Fingers", sort: "desc" },
  { key: "actuated", label: "Actuated", unit: "joints", sort: "desc", title: "Joints with a motor of their own, where the maker says so" },
  { key: "dof", label: "Total", unit: "joints", sort: "desc", title: "Every joint that moves, driven or coupled" },
  { key: "tip", label: "Fingertip", unit: "N", sort: "desc", title: "Fingertip force" },
  { key: "grip", label: "Grip", unit: "N", sort: "desc", title: "Grip force" },
  { key: "fpk", label: "Tip/kg", unit: "N/kg", align: "text", sort: "desc", title: "Fingertip force per kilogram of hand" },
  { key: "gpk", label: "Grip/kg", unit: "N/kg", sort: "desc", title: "Grip force per kilogram of hand or gripper" },
  { key: "dpk", label: "Joints/$1k", unit: "actuated", sort: "desc", title: "Actuated joints per $1,000 of the lowest dollar listing" },
  { key: "stroke", label: "Stroke", unit: "mm", sort: "desc" },
  { key: "mass", label: "Mass", unit: "g", sort: "asc" },
  { key: "bus", label: "Bus", unit: "interface", align: "text" },
];

export const HAND_FACETS: Facet[] = [
  { key: "kind", label: "Kind", kind: "set" },
  { key: "status", label: "Status", kind: "set" },
  { key: "drive", label: "Drive", kind: "set" },
  { key: "bus", label: "Bus", kind: "set" },
  { key: "price", label: "Price", kind: "range", unit: "$" },
  { key: "mass", label: "Mass", kind: "range", unit: "g" },
];

export const HAND_SORTS: SortOption[] = [
  { key: "price", label: "Price", first: "asc" },
  { key: "actuated", label: "Actuated joints", first: "desc" },
  { key: "tip", label: "Fingertip force", first: "desc" },
  { key: "grip", label: "Grip force", first: "desc" },
  { key: "fpk", label: "Fingertip force per kg", first: "desc" },
  { key: "gpk", label: "Grip force per kg", first: "desc" },
  { key: "dpk", label: "Joints/$1k", first: "desc" },
  { key: "mass", label: "Mass", first: "asc" },
];
export const HAND_SORT = { key: "price", dir: "asc" } as const;

export const handRows = (items = hands): Row[] => {
  const top = Math.max(0, ...items.map((h) => forcePerKg(h) ?? 0));
  return items.map((h) => {
    const v = (k: string) => handSpec(h, k)?.value;
    const price = lowestPrice(h.prices);
    const fpk = forcePerKg(h);
    const gpk = gripPerKg(h);
    const dpk = dofPerKusd(h);
    const buses = handBuses(h);
    const vendor = shortVendor(h.vendor);
    const model = handModel(h);
    const kind = HAND_KIND_LABEL[h.kind] ?? h.kind;
    const status = h.availability.status;
    const word = AVAILABILITY_WORD[status] ?? status;
    return {
      id: h.id,
      name: `${vendor} ${model}`,
      cells: {
        vendor: { text: vendor, href: vendorHref(h.id.split("/")[0]), title: vendor !== h.vendor ? h.vendor : undefined },
        name: { text: model, href: handHref(h.id), thumb: handPic(h.id) },
        price: price ? money(price.amount, price.currency) : null,
        kind: { icon: HAND_KIND_ICON[h.kind] ?? HAND_KIND_ICON.dexterous_hand, text: kind },
        fingers: num(v("fingers")),
        actuated: num(v("actuated_dof")),
        dof: num(v("dof")),
        tip: num(v("fingertip_force_n")),
        grip: num(v("grip_force_n")),
        fpk: fpk ? { bar: top ? fpk / top : 0, text: ratioText(fpk) } : null,
        gpk: gpk ? ratioText(gpk) : null,
        dpk: dpk ? ratioText(dpk) : null,
        stroke: num(v("stroke_mm")),
        mass: num(v("mass_g")),
        bus: buses.length ? { chips: buses } : null,
      },
      data: {
        name: `${h.vendor} ${vendor} ${model} ${(h.aliases ?? []).join(" ")}`.toLowerCase(),
        vendor: vendor.toLowerCase(),
        price: lowestUsd(h.prices),
        kind,
        status: AVAILABILITY_LABEL[status] ?? word,
        drive: h.drive ? DRIVE_LABEL[h.drive.type] ?? h.drive.type : undefined,
        bus: buses.join("|"),
        fingers: v("fingers"),
        actuated: v("actuated_dof"),
        dof: v("dof"),
        tip: v("fingertip_force_n"),
        grip: v("grip_force_n"),
        fpk: fpk ?? undefined,
        gpk: gpk ?? undefined,
        dpk: dpk ?? undefined,
        stroke: v("stroke_mm"),
        mass: v("mass_g"),
      },
    };
  });
};

export const HAND_METRICS: Record<string, ChartMetric> = {
  mass: { label: "Mass", unit: "g" },
  price: { label: "Price", unit: "USD" },
  actuated: { label: "Actuated joints", unit: "joints" },
  tip: { label: "Fingertip force", unit: "N" },
  grip: { label: "Grip force", unit: "N" },
  stroke: { label: "Stroke", unit: "mm" },
};

export const handPoints = (rows: Row[]) => pointsOf(rows, Object.keys(HAND_METRICS), (r) => r.name ?? r.id, (r) => handHref(r.id));

/** a hand as a card tile, robot-style: photo, name, price and the joints, force and mass on record */
export const handTiles = (items: Hand[] = hands): Record<string, RobotTile> =>
  Object.fromEntries(
    items.map((h) => {
      const v = (k: string) => handSpec(h, k)?.value;
      const price = lowestPrice(h.prices);
      const act = v("actuated_dof");
      const force = v("fingertip_force_n");
      const grip = v("grip_force_n");
      const mass = v("mass_g");
      const meta = [act && `${roundText(act)} actuated`, force ? `${roundText(force)} N tip` : grip && `${roundText(grip)} N grip`, mass && `${roundText(mass)} g`].filter(Boolean).join(" · ");
      return [h.id, { name: handName(h), href: handHref(h.id), photo: handPhoto(h.id)?.src ?? null, price: price ? money(price.amount, price.currency) : null, meta }];
    }),
  );

// ---------- motor drivers ----------

export const DRIVER_COLUMNS: Column[] = [
  { key: "vendor", label: "Vendor", role: "vendor", align: "text", sort: "asc" },
  { key: "name", label: "Driver", align: "text", role: "name" },
  { key: "price", label: "Price", unit: "from", sort: "asc" },
  { key: "kind", label: "Kind", align: "text", sort: "asc", filter: true },
  { key: "volt", label: "Voltage", unit: "V", align: "text", sort: "desc", title: "Supply voltage range; sorted by the top of the range" },
  { key: "cont", label: "Continuous", unit: "A", sort: "desc", title: "Continuous phase current per axis, in the unit the source states (hover a value)" },
  { key: "peak", label: "Peak", unit: "A", sort: "desc", title: "Peak phase current per axis, in the unit the source states (hover a value)" },
  { key: "power", label: "Peak power", unit: "W", sort: "desc" },
  { key: "axes", label: "Axes", sort: "desc" },
  { key: "loop", label: "Current loop", unit: "kHz", sort: "desc" },
  { key: "mass", label: "Mass", unit: "g", sort: "asc" },
  { key: "bus", label: "Bus", unit: "interface", align: "text" },
  { key: "open", label: "Open", unit: "source", align: "text", title: "A source names a license for the hardware, the firmware or both" },
];

export const DRIVER_FACETS: Facet[] = [
  { key: "kind", label: "Kind", kind: "set" },
  { key: "status", label: "Status", kind: "set" },
  { key: "bus", label: "Bus", kind: "set" },
  { key: "control", label: "Control", kind: "set" },
  { key: "feedback", label: "Feedback", kind: "set" },
  { key: "open", label: "Open source", kind: "set" },
  { key: "price", label: "Price", kind: "range", unit: "$" },
  { key: "vmax", label: "Max voltage", kind: "range", unit: "V" },
  { key: "peak", label: "Peak current", kind: "range", unit: "A" },
];

export const DRIVER_SORTS: SortOption[] = [
  { key: "price", label: "Price", first: "asc" },
  { key: "peak", label: "Peak current", first: "desc" },
  { key: "cont", label: "Continuous current", first: "desc" },
  { key: "volt", label: "Voltage", first: "desc" },
  { key: "power", label: "Peak power", first: "desc" },
  { key: "mass", label: "Mass", first: "asc" },
];
export const DRIVER_SORT = { key: "price", dir: "asc" } as const;

export const driverRows = (items = drivers): Row[] =>
  items.map((d) => {
    const v = (k: string) => driverSpec(d, k)?.value;
    const price = lowestPrice(d.prices);
    const buses = driverBuses(d);
    const vendor = shortVendor(d.vendor);
    const model = driverModel(d);
    const kind = DRIVER_KIND_LABEL[d.kind] ?? d.kind;
    const status = d.availability.status;
    const word = AVAILABILITY_WORD[status] ?? status;
    const open = openSource(d);
    const amps = (k: string) => {
      const n = v(k);
      return n === undefined ? null : { text: roundText(n), title: statedUnit(d, k) };
    };
    return {
      id: d.id,
      name: driverName(d),
      cells: {
        vendor: { text: vendor, href: vendorHref(d.id.split("/")[0]), title: vendor !== d.vendor ? d.vendor : undefined },
        name: { text: model, href: driverHref(d.id), thumb: driverPic(d.id) },
        price: price ? money(price.amount, price.currency) : null,
        kind: { icon: DRIVER_KIND_ICON[d.kind] ?? DRIVER_KIND_ICON.servo_drive, text: kind },
        volt: voltText(d),
        cont: amps("continuous_current_a"),
        peak: amps("peak_current_a"),
        power: num(v("peak_power_w")),
        axes: num(v("axes")),
        loop: num(v("current_loop_khz")),
        mass: num(v("mass_g")),
        bus: buses.length ? { chips: buses } : null,
        open: open ? t(open) : open,
      },
      data: {
        name: `${d.vendor} ${vendor} ${model} ${(d.aliases ?? []).join(" ")}`.toLowerCase(),
        vendor: vendor.toLowerCase(),
        price: lowestUsd(d.prices),
        kind,
        status: AVAILABILITY_LABEL[status] ?? word,
        bus: buses.join("|"),
        control: controlLabels(d).join("|"),
        feedback: feedbackLabels(d).join("|"),
        open: open ? (open === "hardware and firmware" ? "hardware|firmware" : open) : "no",
        volt: v("voltage_max_v") ?? v("nominal_voltage_v"),
        vmax: v("voltage_max_v"),
        cont: v("continuous_current_a"),
        peak: v("peak_current_a"),
        power: v("peak_power_w"),
        axes: v("axes"),
        loop: v("current_loop_khz"),
        mass: v("mass_g"),
      },
    };
  });

export const DRIVER_METRICS: Record<string, ChartMetric> = {
  peak: { label: "Peak current", unit: "A" },
  price: { label: "Price", unit: "USD" },
  cont: { label: "Continuous current", unit: "A" },
  vmax: { label: "Max voltage", unit: "V" },
  power: { label: "Peak power", unit: "W" },
  mass: { label: "Mass", unit: "g" },
};

export const driverPoints = (rows: Row[]) => pointsOf(rows, Object.keys(DRIVER_METRICS), (r) => r.name ?? r.id, (r) => driverHref(r.id));

/** a driver as a card tile, robot-style: photo, name, price and its voltage, current and mass */
export const driverTiles = (items: Driver[] = drivers): Record<string, RobotTile> =>
  Object.fromEntries(
    items.map((d) => {
      const v = (k: string) => driverSpec(d, k)?.value;
      const price = lowestPrice(d.prices);
      const volt = voltText(d);
      const peak = v("peak_current_a");
      const cont = v("continuous_current_a");
      const mass = v("mass_g");
      const meta = [volt && `${volt} V`, cont ? t("{n} A cont.", { n: roundText(cont) }) : peak && t("{n} A peak", { n: roundText(peak) }), mass && `${roundText(mass)} g`].filter(Boolean).join(" · ");
      return [d.id, { name: driverName(d), href: driverHref(d.id), photo: driverPhoto(d.id)?.src ?? null, price: price ? money(price.amount, price.currency) : null, meta }];
    }),
  );

// ---------- vendors ----------

export const VENDOR_COLUMNS: Column[] = [
  { key: "name", label: "Vendor", align: "text", role: "name", sort: "asc" },
  { key: "makes", label: "Makes", align: "text" },
  { key: "based", label: "Based in", align: "text", role: "vendor", sort: "asc" },
  { key: "since", label: "Since", sort: "asc" },
  { key: "actuators", label: "Actuators", sort: "desc" },
  { key: "robots", label: "Robots", sort: "desc" },
  { key: "price", label: "Actuator price", unit: "from", sort: "asc" },
];

export const VENDOR_FACETS: Facet[] = [
  { key: "makes", label: "Makes", kind: "set" },
  { key: "country", label: "Country", kind: "set" },
  { key: "since", label: "Since", kind: "range", step: 1 },
];

export const VENDOR_SORTS: SortOption[] = [
  { key: "actuators", label: "Actuators", first: "desc" },
  { key: "robots", label: "Robots", first: "desc" },
  { key: "since", label: "Since", first: "asc" },
  { key: "price", label: "Price", first: "asc" },
  { key: "name", label: "Name", first: "asc" },
];
export const VENDOR_SORT = { key: "actuators", dir: "desc" } as const;

// the name in English: "Damiao (达妙科技)" is "Damiao" here; the vendor's page gives the rest
const englishName = (name: string) => name.replace(/\s*[(（][^)）]*[)）]$/, "");

export const vendorRows = (): Row[] =>
  [...vendors]
    .sort((x, y) => englishName(x.name).localeCompare(englishName(y.name)))
    .map((v) => {
    const record = vendorRecords[v.slug];
    const items = actuators.filter((a) => vendorSlug(a) === v.slug);
    const made = robots.filter((r) => r.vendor === v.slug).length;
    const handsMade = hands.filter((h) => h.id.split("/")[0] === v.slug).length;
    const driversMade = drivers.filter((d) => d.id.split("/")[0] === v.slug).length;
    const based = record?.facts?.headquarters?.[0]?.value;
    // the country is the last part of the headquarters on record ("Nanchang, Jiangxi, China")
    const country = based?.split(",").at(-1)?.trim();
    // the first founding claim's year ("2018 (CubeMars brand)" → 2018)
    const year = record?.facts?.founded?.[0]?.value.match(/\b(1[89]|20)\d{2}\b/)?.[0];
    const usd = items.map((a) => lowestUsd(a.prices)).filter((x): x is number => x !== undefined);
    const from = usd.length ? Math.min(...usd) : undefined;
    const makes = [items.length && "actuators", made && "robots", handsMade && "hands", driversMade && "drivers", teleopOf(v.slug).length && "teleop"].filter((x): x is string => !!x);
    const name = englishName(v.name);
    // a zh page shows the Chinese name on record first, and finds the vendor by it
    const zh = isZh() ? nameZh(v.slug) : undefined;
    return {
      id: v.slug,
      name,
      cells: {
        name: { text: zh ? `${zh} ${name}` : name, href: vendorHref(v.slug) },
        makes: makes.length ? { chips: makes } : null,
        based: based ?? null,
        since: year ?? null,
        actuators: items.length || null,
        robots: made || null,
        price: from !== undefined ? money(from, "USD") : null,
      },
      data: {
        name: `${zh ? `${zh} ` : ""}${v.name} ${v.slug}`.toLowerCase(),
        makes: makes.join("|"),
        country,
        since: year ? Number(year) : undefined,
        actuators: items.length || undefined,
        robots: made || undefined,
        price: from,
      },
    };
  });
