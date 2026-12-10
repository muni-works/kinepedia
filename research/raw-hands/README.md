# research/raw-hands

Hand and gripper research, turned into `data/hands/` records by `research/hands.mjs`. One file per
batch: `{ "hands": [...], "robot_hands": [...] }`. Every quote must be copied from page text read
through the project fetcher (`node research/page-text.mjs <url> [words]`), and every file must pass
`node research/hands.mjs --check research/raw-hands/<file>.json` before it is imported.

A hand:

```json
{
  "vendor": "Inspire Robots", "vendor_slug": "inspire", "model": "RH56DFX", "variant": null,
  "kind": "dexterous_hand",
  "product_url": "https://…",
  "availability": { "status": "on_sale", "url": "https://…", "quote": "…" },
  "drive": { "type": "linkage", "url": "https://…", "quote": "…" },
  "interfaces": { "list": ["rs485", "modbus_rtu"], "url": "https://…", "quote": "…" },
  "claims": [
    { "key": "fingertip_force_n", "value": 10, "stated_unit": "N", "vendor_term": "Fingertip force",
      "url": "https://…", "source_type": "vendor", "quote": "Fingertip force 10N",
      "conditions": { "note": "thumb" }, "converted": false }
  ],
  "attributes": [{ "key": "tactile", "value": "…", "url": "…", "quote": "…" }],
  "prices": [{ "amount": 4999, "currency": "USD", "url": "…", "quote": "…", "seller": "…", "availability": "in_stock" }],
  "actuators": [{ "actuator": "robotis/xc330-m288-t", "label": "XC330-M288-T", "where": "finger joints", "url": "…", "quote": "…" }],
  "sensors": [{ "part": "sensors/tactile-sensor", "label": "…", "kind": "tactile", "where": "fingertips", "url": "…", "quote": "…" }],
  "documents": [{ "kind": "model", "title": "URDF", "url": "…", "format": "urdf", "publisher": "vendor" }],
  "note": "…"
}
```

A robot's hand option (appended to `data/robots/<id>.yaml` as `hands:`):

```json
{ "robot": "unitree/g1", "hand": "unitree/dex3-1", "label": "Dex3-1", "fit": "option",
  "url": "…", "quote": "…",
  "price": { "amount": 0, "currency": "USD", "basis": "robot_with_hand", "url": "…", "quote": "…" } }
```
