# xTool O1 Omni Printer: UV printing service (approved shape, not built)

Owner decisions (2026-12-10): edition owned is **Dual-Head UV**; UV printing is its **own service** (`uv-print`). Still open: whether a laminator is on hand (only matters for UV DTF, which the Dual-Head UV edition does not list) and the ink safety and curing procedure. Status: approved shape, not built. Nothing here is implemented. The O1 is an inkjet printer (UV, UV DTF, DTG, DTF), not a laser, so it must not reuse laser materials, compatibility rules or pricing (see `brands/machine4me.json`, `services: []`).

## Open questions (owner)
1. Which edition is owned: UV + DT Fabric, Dual-Head UV, or Single UV? This decides which materials can be offered (fabric, flexible, fluorescent).
2. Is UV printing sold as its own service (`uv-print`) or as a finishing option on laser/CNC jobs (print a graphic onto an engraved or milled blank)?
3. Is a laminator on hand (required for UV DTF transfers)?
4. Ink safety data sheets and curing/ventilation SOP: needed before the first customer job (extend `docs/MACHINE4-SAFETY-SOP.md`).

## Recommended shape if approved
- Add `uv-print` to `brands/machine4me.json` `services` and `serviceLabels`, then extend `servicesFor`, the migration service check (a new migration; 021 does not include it), and `validateFabRequest`.
- Materials list limited to what the owned edition and the manufacturer page support; a ban list as for laser (no uncertain coatings, food-contact, or load-bearing parts).
- Intake fields: artwork file (PNG/SVG/PDF, private upload), object dimensions and height (embossed height up to 7 mm, bed 330 x 122 mm standard or 330 x 420 mm large), colour needs (white underbase, varnish, foil).
- Pricing: same dual-floor model as `docs/MACHINE4-PRICING.md` with ink cost per area, head wear, setup and minimum; rates are owner-supplied, none invented here.
- Results stay design-only in public output (invariant 13): no machine parameters or ink profiles.
