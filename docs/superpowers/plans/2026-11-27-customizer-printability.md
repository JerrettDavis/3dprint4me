# Customizer printability follow-up implementation plan

> **For agentic workers:** Use superpowers:subagent-driven-development or superpowers:executing-plans task by task.

**Goal:** Preserve the approved sculptural quality while producing easily printable, self-supported or explicitly supported geometry.

**Authorization:** Owner requested this requirement and suggested modular tree tiers with threads or similar on November 27. This refines the already approved implementation; proceed without another approval stop.

**Architecture:** Keep local Manifold generators and private intake unchanged. Prefer flat-backed parts, coarse keyed assembly and conservative slope/bridge bounds. Reject combinations that trap needed supports. Support warnings alone are not an adequate remedy for known unsupported geometry.

**Tech stack:** Existing JavaScript/Manifold, local 3MF worker, Blender, Bambu Studio offline, Node tests and Playwright/Pytest.

## Tasks and ownership

- [x] Tree author: own tree definition/layout/builder, tree HTML and tree-focused tests. Replace unsupported layered boughs with bed-backed keyed stackable tiers; star prints flat and slots in. Continuous styles keep an LED envelope, full plinth and validated slope/twist limits. Layered LED is explicitly incompatible. Prove rigid assembly identity, fit clearance, bed starts and printable feature sizes; never omit parts.
- [x] Scene author: own gift builder and focused tests. Give folded bow lobes substantial bed-backed or 45-degree supported undersides and chamfer the raised rim. Keep matching lid/card envelope, material boundaries and adhesive assembly.
- [x] Flexi author: audit captured links/spinner for floating starts and short bridges; preserve exact coupon and no-support joint gaps. Inspect pumpkin/ornament support-trapping cases, propose precise validation guards and compatible alternatives before changing those families.
- [x] Root: own shared regression/E2E updates, docs, global build/version/media and screenshots. Isolate slicer warnings, verify complete parts and fit outputs, run required checks and inspect actual renders. Broader audit prioritizes defaults and explicit inaccessible-support combinations rather than claiming every possible parameter combination is physically certified.

## Evidence and gates

- Existing isolation: all three trees without a star report floating cantilevers; upright stars add floating-region warnings. Fix geometry/print orientation and rerun actual slicer fixtures.
- Tests must cover first-layer support, conservative overhang limits, short bridges and assembly as rigid transforms of actual print parts. A clean manifold or a successful slicer exit alone does not establish printability.
- Keep physical fit, strength, retention and removal as sample-print validation limits. Record every remaining slicer warning and required assembly operation accurately.
- Rebuild/version and regenerate exact-model media only after geometry is stable. Run unit/contract and relevant browser tests, full screenshots and audit; inspect boards. Preserve unrelated dirty work and make only a scoped local commit.
