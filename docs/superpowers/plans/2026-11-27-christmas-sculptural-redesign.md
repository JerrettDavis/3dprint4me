# Christmas Sculptural Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace primitive Christmas geometry with finished sculptural offerings.

**Architecture:** Keep local Manifold builders and existing generator contracts.
Each family owns its geometry, definitions and regression tests. Root integration
owns media/provenance, shared rendering, versioning and final validation.

**Tech Stack:** JavaScript, Manifold WASM, Vite, Blender, Node tests, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-27-christmas-sculptural-redesign.md`

## Global Constraints

- Approved by owner: “go”, “approvewdc”, 2026-11-27.
- Actual exported geometry supplies every product render; no cosmetic substitute.
- Same-origin runtime, private handoff, validated params, drafts and accessibility.
- At most five colors, non-overlapping solid color regions, explicit layouts.
- Preserve unrelated dirty work and use the approved current feature checkout.
- No deployment, push or merge. Existing physical-validation limitations remain.

## Review Focus

- Extremal length/count and clearance: connected segments and independent motion.
- Closed cottage and roof: every part included, bed contact, understandable assembly.
- Decoration and color: no disconnected or intersecting printable material regions.
- Text and fit samples: original dimensions and failure routing remain accurate.
- Large presets: bounded generation cost and complete bed-fitting layouts.

## Task 1: Sculpted character family

**Files:** `customizer/generators/holiday-flexi/`,
`public/assets/js/customize/holiday-flexi.js`, its generator definition,
`tests/unit/customize-holiday-flexi.test.mjs` and new family-specific tests.

**Interfaces:** existing `build(p,{wasm})`, `flexiLayout(p)` and captured-loop joints.

- [ ] Add failing geometry tests for actual non-planar relief, distinct anatomy,
  connected parts and gap preservation; run them to demonstrate failure.
- [ ] Replace disc/stick anatomy with sculpted flat-backed volumes, defined muzzle,
  cheeks, ears/antlers, hooves, scarf/icing and readable faces. Preserve coupons.
- [ ] Run family tests, leak guard and extremal configurations. Record changed
  bounds, contract version and honest printing guidance.
- [ ] Render actual reindeer export and inspect shape before final acceptance.

## Task 2: Dimensional winter scenes

**Files:** `customizer/generators/winter-scene-kit/`,
`public/assets/js/customize/winter-scene-kit.js`, its definition,
`tests/unit/customize-winter-scene-kit.test.mjs` and family-specific tests.

**Interfaces:** `sceneKitLayout(p)`, `build(p,{wasm,font,presentation})`;
complete print inventory and rigid assembled placements.

- [ ] Add failing tests for closed cottage walls, meaningful architectural relief,
  all variant inventories, sample matching and complete transformed layouts.
- [ ] Build complete decorated cottages with snow/roof/chimney; redesign deer and
  curved sleigh. Specify part print orientation and tabs/slots. Preserve sign flow.
- [ ] Run family/leak/gap/layout tests across bounds and verify print transforms.
- [ ] Render actual cottage export and inspect sides/back as well as hero view.

## Task 3: Sculptural decor families

**Files:** builders, pure layout modules, definitions and tests for
`christmas-tree`, `holiday-gift-box`, `holiday-countdown`, `holiday-spinner`.

**Interfaces:** preserve existing builder signatures and fit/motion envelopes.

- [ ] Write failing tests for new dimensional features and preserved clearances.
- [ ] Develop scalloped/fluted tree forms, rounded wrapping with printable bow,
  dimensional countdown trim and finished spinner frame/center relief.
- [ ] Keep fit samples honest; update version, assembly and support guidance.
- [ ] Run each family and shared generator gates; inspect actual-export renders.

## Task 4: Integration, visual review and evidence

**Files:** render recipes/receipts, product-media, documentation, versioned assets,
screenshots and necessary contract/browser expectation updates.

- [ ] Review actual clay/colored benchmark geometry and correct weak forms.
- [ ] Regenerate actual-model render graph, then build/version and validate.
- [ ] Run `npm test`; isolate resource-concurrency failures transparently if needed.
- [ ] Slice representative fixtures, inspect warnings/layers and preserve receipts.
- [ ] Run screenshots and audit; inspect preview-board crops and suite views.
- [ ] Independent final review; fix findings, update evidence and scoped local commit.

## Execution ruling

Owner has authorized implementation and stronger-model refinement. Family workers
may run in parallel because their owned paths do not overlap. Only root runs
global builds/versioning/render receipt generation. Approval is not requested again.
