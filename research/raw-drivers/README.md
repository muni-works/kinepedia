# research/raw-drivers

Motor driver research (servo drives, BLDC/FOC controller boards, stepper and brushed DC drivers),
turned into `data/drivers/` records by `research/drivers.mjs`. One file per batch: `{ "drivers": [...] }`.
Every quote must be copied from page text read through the project fetcher
(`node research/page-text.mjs <url> [words]`), and every file must pass
`node research/drivers.mjs --check research/raw-drivers/<file>.json` before it is imported.

Drivers built into an actuator belong to the actuator, not here. A variant with a different current,
voltage class or bus is its own record (`variant`).

A driver:

```json
{
  "vendor": "ODrive Robotics", "vendor_slug": "odrive", "model": "ODrive S1", "variant": null,
  "kind": "bldc_controller",
  "product_url": "https://…",
  "availability": { "status": "on_sale", "url": "https://…", "quote": "…" },
  "interfaces": { "list": ["can", "usb", "uart", "step_dir"], "url": "https://…", "quote": "…" },
  "control":    { "list": ["foc", "torque", "velocity", "position"], "url": "…", "quote": "…" },
  "feedback":   { "list": ["onboard_encoder", "hall", "incremental"], "url": "…", "quote": "…" },
  "motors":     { "list": ["bldc"], "url": "…", "quote": "…" },
  "claims": [
    { "key": "continuous_current_a", "value": 40, "stated_unit": "A", "vendor_term": "Continuous current",
      "url": "https://…", "source_type": "vendor", "quote": "Continuous current 40 A",
      "conditions": { "note": "with heatsink" }, "converted": false }
  ],
  "attributes": [{ "key": "firmware_license", "value": "MIT", "url": "…", "quote": "…" }],
  "prices": [{ "amount": 159, "currency": "USD", "url": "…", "quote": "$159.00", "seller": "…", "availability": "in_stock" }],
  "drives": [{ "actuator": "mjbots/qdd100-beta-3", "label": "qdd100", "url": "…", "quote": "…" },
             { "robot": "berkeley-humanoids-lite", "label": "Berkeley Humanoid Lite", "url": "…", "quote": "…" }],
  "documents": [{ "kind": "datasheet", "title": "ODrive S1 datasheet", "url": "…", "format": "pdf", "publisher": "vendor" }],
  "note": "…"
}
```

Spec keys (schema/driver.schema.json): axes, voltage_min_v, voltage_max_v, nominal_voltage_v,
continuous_current_a, peak_current_a, continuous_power_w, peak_power_w, current_loop_khz,
velocity_loop_khz, position_loop_khz, pwm_frequency_khz, mass_g, length_mm, width_mm, height_mm.
A value must be printed in its quote unless `converted: true` (e.g. kg → g, Hz → kHz, cm → mm) with
`stated_unit` saying what the source wrote. Attribute keys: hardware_license, firmware_license,
ip_rating, safety, encoder_chip.

Photos: `research/raw-driver-images/<batch>.json`, `{ "images": [{ "id": "<driver id>", "image": "…", "page": "…", "note": "…" }] }`,
checked with `node research/driver-images.mjs --check <page> <image>`.
