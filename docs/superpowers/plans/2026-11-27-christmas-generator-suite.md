# Christmas Generator Suite Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Owner execution-method selection is pending.

**Goal:** Build and review all six approved Christmas generator families while preserving the existing Holiday Ornament work.

**Architecture:** Each family owns an isomorphic definition and pure dimension/mechanics module, plus a Manifold builder split into layout/parts modules where needed. Existing registry, studio, worker, export, draft and private-order infrastructure stays shared. Print solids are authoritative; any assembled presentation uses the existing geometry-only presentation context.

**Tech Stack:** JavaScript ES modules, Manifold WASM, Vite, Node test runner, Python/Playwright, Blender product renders, existing slicer adapters.

**Spec:** `docs/superpowers/specs/2026-11-26-christmas-generator-suite-design.md`, balanced suite approved 2026-11-27.

## Global constraints

- All six families remain in scope; ordinary ornament presets do not replace them.
- Only `public/` is static output. No secrets in static output or browser bundles.
- No remote requests from `/customize/*`; workers, models and fonts stay same-origin.
- At most five distinct material colors; initial presets use four or fewer.
- Original geometry, with existing license notices preserved for adapted code.
- Fit-critical settings do not randomize. Dimensions and ranges come from the spec.
- Joint clearance means one-sided surface gap; slot clearance means total excess.
- Print-layout target is 220 x 220 mm with the framework's 2 mm placement margin.
- Preview must identify print versus assembled layout; download/handoff use print geometry.
- No hidden part omissions, unsupported multi-plate claims or unverified fit claims.
- Preserve private uploads, server revalidation, recoverable drafts and sensitive-field exclusions.
- Preserve all four service paths, keyboard focus, light/dark/system themes, reduced motion and 390 px behavior.
- Existing dirty files belong to ongoing work; do not reset, stash wholesale or commit unrelated changes.

## Current workspace and execution gate

Inspection found the normal checkout at `G:/git/3dprint4me`, branch
`fix/jack-handbook-receipts`, with many existing modifications and untracked
Holiday Ornament assets. `.git` is both git-dir and common-dir; this is not an
isolated linked worktree. Ask whether to use an isolated workspace or work in
place before any workspace migration. An isolated checkout must include the
relevant current customizer baseline through a reviewed, explicitly selected
patch/copy, including required untracked source/media; copying HEAD alone would
lose the existing ornament and studio work. Never move or reset the source tree.

Execution method is also an owner choice under the writing-plans skill. Recommend
native execution here: closely related generators share registry, media and
browser-test integration, and the working tree already contains unrelated work.
Subagent execution is available if selected, with exclusive family ownership and
one integration owner. Do not dispatch agents before that selection.

## File structure and interfaces

For each ID (`holiday-gift-box`, `winter-scene-kit`, `christmas-tree`,
`holiday-countdown`, `holiday-flexi`, `holiday-spinner`), create:

- `public/assets/js/customize/generators/<id>.js`: definition, sections/focus,
  schema, conditional fields, deterministic rules, designs/presets and rights.
- `public/assets/js/customize/<id>.js`: pure mechanical dimensions and layout
  functions used by both definition rules and geometry tests; no browser/WASM IO.
- `customizer/generators/<id>/build.js`: `default async function build(params, ctx)`;
  receives validated params and `{wasm,font,fonts,presentation?}`; returns
  `{solids:[{name,color,solid}],warnings,title,filenameBase}`.
- `customizer/generators/<id>/parts.js`: family geometry construction if the builder
  would otherwise mix independent shapes and final assembly/layout concerns.
- `customizer/g/<id>/index.html`: existing studio markup with family copy and
  instructions, generator ID, canonical/title and no inline scripts.
- `tests/unit/customize-<id>.test.mjs`: real schema, mechanics, WASM, export and
  failure tests. Reuse `tests/support/manifold-live.mjs` for resource accounting.

Integration files: `public/assets/js/customize/registry.js`,
`customizer/generators/index.js`, `public/sitemap.xml`,
`public/assets/js/customize/product-media.js`, `scripts/capture_screenshots.py`,
`tests/e2e/test_customize.py`, `docs/GENERATORS.md`, `docs/PRODUCT-IMAGES.md`.
Use existing mesh export/Blender render scripts to produce accurate local images;
extend `scripts/export-product-render-meshes.mjs` and `scripts/render-products.py`
only where their current dispatch requires it. New images live under
`public/assets/images/products/` with corresponding family/design IDs.

Pure functions return millimeter dimensions and rigid placements; they do not
allocate Manifold objects. Builders own temporaries until returning solids, then
`buildModel` owns those returned solids. Failure paths free every temporary.
`ctx.presentation` applies assembly transforms only and never changes provenance
or model-kind selection. Stable print part names are used for assembly guidance.

## Review focus

1. Tiny size plus maximum segments/rings/tiers: reject impossible structure on its fields.
2. Clearance meaning: inspect final mesh gaps; test both endpoint values and fit-sample equivalence.
3. Hidden fields and changed presets: no stale configuration changes physical output unexpectedly.
4. Large complete sets: include every part or explain layout limits; never truncate tiles/panels.
5. Failed or slow presentation: retain ready print-file download/handoff and hide stale display geometry.

Each relevant family task below owns tests for these conditions; Task 8 exercises
them through shared browser/export flows.

## Task 1: Baseline, workspace and test seams

**Files:** existing generator tests, `docs/GENERATORS.md`, `customizer/framework/model.js`,
`customizer/framework/worker-core.js`, this plan, and isolated workspace if chosen.

**Consumes:** approved spec and owner workspace/execution choices.
**Produces:** preserved baseline, baseline results and a task execution record.

- [ ] Set up the selected workspace without overwriting current work; verify relevant
  source and untracked ornament files are present and record starting git status.
- [ ] Read `docs/GENERATORS.md`, `docs/PRODUCT-CATALOGUE.md`, `docs/PRODUCT-IMAGES.md`
  and relevant tests; inspect actual presentation opt-in and mesh-render dispatch
  before extending either. Read test-writing guidance from the TDD skill.
- [ ] Run `npm test`; capture complete baseline output and report any failure by name.
  Do not call existing failures new regressions or silently skip them.
- [ ] Inspect `holiday-ornament` definition/builder/page/tests and record gaps against
  the existing checklist. Preserve unrelated changes. Do not rewrite it into a new family.

## Task 2: Christmas gift box

**Files:** family files for `holiday-gift-box`, the two registries, sitemap, page,
family unit test and family branch of `tests/e2e/test_customize.py`.

**Consumes:** framework builder/export APIs; existing font geometry helpers.
**Produces:** `giftBoxDimensions(p)` in the pure module, returning guaranteed cavity
envelope, floor/wall/skirt dimensions, outer bounds, fit sample and print placements;
complete builder and original present/evergreen/stocking variants.

- [ ] Write failing tests for default 65 x 90 x 25 mm guaranteed cavity, wall 2 mm,
  bottom >=2 mm, 4 mm lid skirt and 0.3 mm per-wall clearance. Include all three
  outlines and a card insert that accepts 85.6 x 54 x 0.8 mm or reports insufficient size.
- [ ] Run `node --test tests/unit/customize-holiday-gift-box.test.mjs`; confirm the
  new feature fails before implementation (bootstrap imports only after a missing-file
  assertion establishes absence, then add behavioral tests incrementally).
- [ ] Implement definition/rules and `giftBoxDimensions(p)` using spec ranges.
  Verify cavity containment geometrically for shaped outlines, not by a label.
- [ ] Implement body/lid/insert, joined ribbon relief and fitted optional name.
  Print parts have >=4 mm spacing; assembled preview uses rigid placements.
  Fit sample reproduces actual rim/corner geometry. Names never enter filenames.
- [ ] Add boundary tests: shortest cavity with card selected, maximum walls/clearance,
  oversized layout, empty/long writing, invalid hidden insert settings, color overlap,
  fit sample equivalence and cleanup after a readable construction error.
- [ ] Register family, add page/sitemap and browser edit case; run family tests plus
  `node --test tests/unit/customize-pages.test.mjs tests/unit/customize-all-generators.test.mjs`.
- [ ] Review family diff and record focused results; commit only task-owned files
  once the chosen workspace and baseline permit clean attribution.

## Task 3: Winter scene kit

**Files:** family files for `winter-scene-kit`, registry/page/sitemap/browser integration.

**Consumes:** export/presentation framework; family-owned layout helpers.
**Produces:** `sceneKitLayout(p)` returning named flat parts, tab/slot mates,
assembled rigid placements and layout bounds; all three complete scenes.

- [ ] Write failing tests for 2.4 mm material, 0.2 mm total excess (2.6 mm slot),
  complementary half-depth crossing slots, engagement depth and >=1.6 mm residual
  sections. Enumerate expected assembly pieces for each scene.
- [ ] Run `node --test tests/unit/customize-winter-scene-kit.test.mjs` and observe red.
- [ ] Implement reindeer/sleigh, house and three-house/two-tree village parts;
  mechanically seated roofs, lead-ins, sign writing and no sprue/glue assumptions.
  Flat export has all required parts, >=4 mm gaps and bed-contact faces at Z=0.
- [ ] Test 100/180 mm widths, 2/3.2 mm thickness, 0.1/0.4 mm clearances, missing
  tab material, thin antlers, hidden scene fields, packed-layout overflow, every
  slot mate and display/print identity under rigid transforms.
- [ ] Add numbered assembly copy, page/registry/sitemap/browser flow; verify family
  tests, all-generator/page gates and resource cleanup. Review and record results.

## Task 4: Christmas tree collection

**Files:** family files for `christmas-tree`, registry/page/sitemap/browser integration.

**Consumes:** real Manifold sweep/boolean APIs; existing lighting warnings as guidance.
**Produces:** `treeDimensions(p)` returning style dimensions, tier/rib structure,
topper/base and optional LED envelope; three distinct tree geometries.

- [ ] Write failing tests for 120 mm total height including topper, 70 mm spread,
  5 tiers/90-degree twist defaults, joined geometry, flat base and >=1.6 mm ribs.
- [ ] Run `node --test tests/unit/customize-christmas-tree.test.mjs` and observe red.
- [ ] Implement layered tiers, connected spiral ribs and closed ribbed taper.
  Respect style-specific controls, topper height and three-color partitioning.
- [ ] Implement LED cavity only with accessible selected envelope, >=2 mm walls
  and an explicitly printable transition. Verify 38 x 20 mm default light envelope
  and impossible 45 mm light in a narrow tree fail rather than being truncated.
- [ ] Test 70/180 mm heights, 45/100 mm spreads, maximum tiers/twist, no topper,
  center-of-mass projection inside base, rib connectivity and actual cavity
  subtraction. Slice the spiral and LED cases before exposing LED as available.
- [ ] Add integration and honest LED/no-flame/no-vase-mode copy; run family and
  all-generator/page tests, inspect cleanup and review the diff.

## Task 5: Holiday countdown

**Files:** family files for `holiday-countdown`, registry/page/sitemap/browser integration.

**Consumes:** local font helpers and geometry-only presentation API.
**Produces:** `countdownLayout(p)` returning named slots, every numbered tile,
Christmas marker, base/stand, assembly placements and selected-output bounds.

- [ ] Write failing tests asserting exactly 12/24/25 numbered tiles, one Christmas
  marker, unique day numbers, true tree/mantel layouts and stable stand geometry.
- [ ] Run `node --test tests/unit/customize-holiday-countdown.test.mjs` and observe red.
- [ ] Implement spec ranges, visible day marker mechanics, all output kinds and fit
  sample. Use slide-in tiles with adequate engagement and positive residual wall.
  Model kind selects complete display/body/all tiles/coupon without partial sets.
- [ ] Test maximum days/tile size at minimum width; require a clear field error for
  impossible slots or complete layout. Verify body-only and full-tile-set options,
  exact exported part/number inventory, title fit, endpoint slot clearance and
  no date/network dependency. Fit coupon must use final slot dimensions.
- [ ] Add integration, assembled-layout labeling and instructions; run family,
  all-generator/page tests and cleanup checks, then review results.

## Task 6: Holiday flexi friends

**Files:** family files for `holiday-flexi`, registry/page/sitemap/browser integration;
reuse `customizer/generators/skeleton/geometry.js` only after reviewing ownership.

**Consumes:** existing house joint topology or a documented original replacement.
**Produces:** `flexiLayout(p)` returning character proportions, per-link specification,
articulated segments, hanger and print bounds; three distinct character layouts.

- [ ] Write failing tests for 100 mm longest dimension including attachments,
  three torso segments, connected individual links, pairwise nonintersection,
  captured topology and >=1.6 mm attachment roots.
- [ ] Run `node --test tests/unit/customize-holiday-flexi.test.mjs` and observe red.
- [ ] Implement reindeer with four legs, snowman and gingerbread torso/arms/feet.
  Body segments genuinely articulate. Keep face relief and antlers clear of the
  swept joint envelope; preserve all legal attribution when reusing code.
- [ ] Implement same-scale two-link coupon and closed-loop attachment option.
  A coupon selection exports the coupon alone. No default supports without
  slicer evidence and explicit removable-part contracts.
- [ ] Test all segment counts, 80/140 mm lengths, 0.25/0.5 mm one-sided gaps,
  tiny-size/max-segment rejection, link capture/opening dimensions, hanger
  continuity, final exported clearances and coupon/full-model equivalence.
- [ ] Slice sample and characters; add integration/handling copy; run family,
  all-generator/page and leak tests. Review geometry independently of equations.

## Task 7: Spinning holiday ornament

**Files:** family files for `holiday-spinner`, registry/page/sitemap/browser integration.

**Consumes:** original retained trunnion mechanism, real WASM booleans and transforms.
**Produces:** `spinnerMechanics(p)` returning fixed frame, ring and center dimensions,
axes, trunnion/seat clearances, retaining overlaps and swept motion envelopes.

- [ ] Write failing tests for 85 mm body, two rings, 0.35 mm one-sided gaps,
  alternating perpendicular axes, connected individual moving pieces and
  zero solid overlap while retaining positive capture depth.
- [ ] Run `node --test tests/unit/customize-holiday-spinner.test.mjs` and observe red.
- [ ] Implement star/tree/bauble outer frames and star/snowflake/gift centers.
  Circular gimbals retain >=2 mm sections; bearing roots retain >=1.6 mm.
  Decoration stays outside the documented motion envelope.
- [ ] Implement bearing coupon reproducing seat/root/trunnion dimensions. Slice
  flat bearing orientation; use tapered surfaces only when printed starts/bridges
  are supported by slice evidence. Preserve notices if adapted code is used.
- [ ] Test 70/110 mm sizes, 1/2/3 rings, endpoint gaps, no hanger and all center
  motifs through sampled rotations plus analytic envelope bounds. Reject impossible
  combinations instead of dropping rings. Assert coupon/full-bearing equality.
- [ ] Add integration, documented motion range and fit limitations; run family,
  all-generator/page and cleanup tests. Review capture separately from nonintersection.

## Task 8: Suite media, browsers and handoff review

**Files:** `product-media.js`, local product images, mesh/render scripts as needed,
`scripts/capture_screenshots.py`, `tests/e2e/test_customize.py`,
`tests/unit/customize-pages.test.mjs`, `tests/unit/customize-presentation.test.mjs`,
`docs/GENERATORS.md`, `docs/PRODUCT-IMAGES.md`.

**Consumes:** all six complete builders and pages, preserved existing ornament.
**Produces:** accurate catalogue previews, complete browser matrix and documented suite.

- [ ] Add failing browser/unit coverage for every family's selectable output,
  changed fields, presets preserving writing/fit settings, ready download, draft
  recovery and valid/invalid server provenance through `normalizeCustomization`.
- [ ] Exercise presentation failure and stale-response behavior: assembled preview
  failure must retain the ready print download/handoff, with stale geometry hidden.
- [ ] Generate local Blender images from actual preset geometry. Add stable media
  entries and rights/provenance notes. Do not use unrelated placeholder images.
- [ ] Add desktop light/dark and 390 px light/dark captures for every family,
  assembled/print layout where different, fit outputs and representative errors.
- [ ] Verify offline generation and private order handoff for each ID; inspect
  request origins and output metadata. Existing sensitive-field canaries and
  unrelated service-path tests remain mandatory.
- [ ] Update public-set documentation, assembly guidance, fit limitations and
  checklist coverage for all six plus the existing ornament. Record any inherited
  ornament issues with tests rather than masking them in broad updates.

## Task 9: Full verification and review

**Files:** generated `public/customize/` output, versioned imports, screenshots,
`docs/superpowers/notes/2026-11-27-christmas-generator-verification.md`.

**Consumes:** complete six-family suite and all previous focused results.
**Produces:** requirement-by-requirement evidence and a reviewed deliverable.

- [ ] Run `npm run customizer:build` then `npm run assets:version`; inspect generated
  output and intended `?v=` changes. Run `npm test` and record exact counts/failures.
- [ ] Run `npm run screenshots`; inspect `screenshots/preview-board.png` plus all new
  family views. Check both themes, system theme, focus, reduced motion and 390 px.
- [ ] Run actual slicers for every family and fit mechanism, including minimum-size
  and high-risk overhang cases. Record software/profile identity and results;
  do not equate sliced geometry with successful physical fit.
- [ ] Review the whole diff against each numbered spec requirement, not just tests.
  Use the requesting-code-review skill; if agents are selected, a fresh reviewer
  checks the whole suite. Fix review findings with failing regression tests first.
- [ ] Write the evidence note with commands, source revision, screenshot inspection,
  per-family output/coupon/assembly coverage and outstanding physical-print limits.
  Do not claim print-tested fit without inspected physical samples.
- [ ] Commit only reviewed task-owned changes and generated dependencies; preserve
  unrelated dirty work. Deployment/merge is a separate action unless authorized.
- [ ] Call the goal complete only when the approved six-family software suite,
  preserved ornament integration, docs, tests, screenshots and review all agree.

## Plan self-review

All six spec families map to Tasks 2–7. Every family owns an initial red test,
pure constraints, actual solids, family-specific boundary assertions, integration
and focused review. Shared recovery/privacy/offline/display failure cases map to
Task 8; full commands, slice evidence and visual inspection map to Task 9.
Physical print fit is explicitly distinguished from software verification.
No database/provider changes or public tracking are required. Workspace and
execution choices are pending; no implementation task has started.
