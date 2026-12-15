# Tesla Optimus bill of materials: reading notes

Research session: 2026-12-15. The graph is `data/graph/tesla/optimus.yaml`. Tesla's quarterly
shareholder decks (assets-ir.tesla.com), saved with both pdftotext readings.

## Used

- Q3 2026 Update p. 6: "Optimus production began in Fremont on our high-volume lines." No
  generation named; the record already takes the production robot to be Gen 3.

## Left out, and why

- tesla.com/AI and /optimus refuse curl (403); in the in-app browser /optimus is a 404 and /AI
  redirects to a hiring page. AI Day 2022 is video only.
- 10-K FY2025 and 10-Q Q3 2026: Optimus named, no component. The "in-house, custom designed
  inference chips" sentence is about vehicles.
- Q1 2025 and Q1/Q2 2026 decks: Fremont pilot line and line installation, plans or superseded.
- Supplier lists (Sanhua, Tuopu, etc.) come from analysts and the press, never from Tesla or a
  supplier naming Optimus in a filing we could read: not sources.

The made_at edge is `scope: line`: the deck says "Optimus" and names no generation.
