# 1X NEO bill of materials: reading notes

Research session: 2026-12-15. The graph is `data/graph/1x/neo.yaml`; saved text under `sources/`
(curl, honest user agent). Maker sources only.

## Used

- NEO Factory post (1x.tech/discover/neo-factory, 30 April 2026): the Hayward factory, the in-house
  list (motors, batteries, structures, transmissions, soft goods, sensors), the hand production line
  and the Jetson Thor in the NEO Cortex. The in-house sentence is entered once per module it names.

## Left out, and why

- NEO product page FAQ "NEO is manufactured in California": only in the page's embedded JSON, and
  says less than the factory post.
- San Carlos facility: future tense ("coming online later this year").
- Battery cells: "aerospace-grade cells", no cell maker named.
- Moss, Norway: where Revo motor work began in 2015, not a plant.
- FCC: a fccid.io search for 1X Technologies and Halodi found no grantee; the FCC's own database
  was not queried.

The in-house sentence's "sensors" names none, so the Sensors row carries no `parts` (the record's
cameras, IMUs and microphones are not said to be 1X's). The motors/transmissions component has
the id `actuators`, so it joins the record's Joint actuators row (1X Tendon Drive).
