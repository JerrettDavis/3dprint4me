# Christmas generator suite

Status: balanced suite approved by the owner on 2026-11-27 ("approve balanced suite").
Date: 2026-11-26.

## Product outcome

Add six original, locally generated Christmas product families: playful articulated
characters, spinning ornaments, useful gift boxes, buildable winter scenes,
decorative trees and countdown displays. Preserve and review the already present
Holiday Ornament work as a seventh seasonal family. This is a proposal for the
whole suite, not a claim that any new family is implemented or print-proven.

The research and its source/access limits are recorded in
[the research note](../notes/2026-11-26-christmas-generator-research.md).
Borrow category insights, not third-party artwork, meshes or distinctive mechanisms.
There is no verified current cross-provider popularity leaderboard.

## Customer experience

Each family has its own entry in `/customize/` and its own studio page. Its starting
designs are pictured examples of geometry customers can actually generate.
Customers pick a starting design, adjust the important dimensions and appearance,
inspect the model, and download it or continue into the private print request.

Keep the existing form sections, part focus, draft recovery, local estimates,
build status, retry behavior and ready-file gating. No new standalone editor.
No remote fonts, provider widgets, analytics or runtime model downloads.
All six definitions use category `seasonal` unless inspection of the catalogue's
category contract requires a documented alternative. Their origin is `house`.

The main preview must always identify whether it shows the printable layout or
an assembled display. Assembled display geometry never supplies a downloadable
file. Download and private order handoff always use the same validated print model.
Do not extend the preview framework merely to animate moving joints: inspect
motion with geometric tests and clearly describe the intended movement.

### Common controls and outputs

- Millimeters for dimensions. Explicit defaults, bounded ranges and field errors.
- At most five distinct material colors, with four or fewer in initial presets.
- Optional writing uses existing self-hosted font controls and fitted outline
  helpers. Unprintable or out-of-area writing gets a field error, never clipping.
- Fit-critical values do not randomize. Changing a decorative preset must preserve
  customer writing and fit settings where their meaning remains the same.
- Printable parts have stable descriptive names. A decorative color region is
  not mistaken for a physically separate assembly piece in customer guidance.
- 3MF and STL remain supported through existing download behavior. Multi-piece
  STL guidance explains which layout is included; no hidden assembly transform.
- Filenames contain the family and model kind, not arbitrary customer text.
- Local planning facts stay non-binding. The uploaded file remains the source of
  truth for server estimation; provenance is revalidated using the registry schema.

## Geometry and fit conventions

The following dimensions are design proposals to validate during implementation,
not experimentally established printer settings. Initial target is a typical
0.4 mm nozzle. Structural minimum sections are explicit geometry constraints,
not a guarantee of strength. Reduce an allowed range if the design cannot satisfy
its constraints; report that change during review rather than silently clamping.

`clearance_mm` for a joint means a **one-sided surface gap**. A cylindrical bore
diameter is `shaft_diameter + 2 * clearance`. `lid_clearance_mm` means the gap
on each opposing wall. `slot_clearance_mm` is the total excess slot width above
the tab thickness. Use those names and definitions consistently in UI help and
tests; no mixing radial and diametral allowances.

All printable solids start at Z >= 0 and the intended bed-contact face is planar.
Initial detached-part layout target is 220 x 220 mm, allowing the framework's
2 mm XY placement margin. This is a layout target, not a universal machine limit;
show actual bounds and existing bed-fit facts. Oversized combinations either
receive a readable field error or an explicitly designed separate-model output.
Never omit parts to fit the bed or silently export only the selected preview part.

Use original geometry and helpers already in the repository where appropriate.
Any use of the existing infinity-fidget's adapted code must preserve its MIT
attribution and notice; do not label adapted mechanisms as wholly original.
The preferred flexi mechanism is the existing house skeleton interlocked-link
approach after its topology and fit constraints are reviewed for the new shapes.

## 1. Holiday flexi friends

ID: `holiday-flexi`. Initial designs: reindeer, snowman, gingerbread friend.
Each has a recognizably different silhouette and face. The reindeer has a long
body and four legs; snowman and gingerbread use a torso with arms/feet. Do not
force all three through a recolored reindeer mesh.

Controls:

- `character`: reindeer (default), snowman, gingerbread.
- `length_mm`: 100 default, 80–140, step 5; longest bed-plane dimension including
  antlers/hat and hanger. Cross-field rules enforce minimum body widths.
- `body_segments`: 3 default, 2–5, integer; articulated torso sections, not a
  disconnected decorative segmentation line.
- `clearance_mm`: 0.35 default, 0.25–0.5, step 0.05; advanced and non-randomized.
- `attachment`: none (default) or a closed hanger loop; no open hook.
- `model_kind`: character (default) or two-link fit sample.
- Body, face/detail, accent and optional connector colors.

Print flat with captured interlocked links. Preserve at least 1.6 mm structural
section at attachment roots; thin antlers/arms must thicken or fail validation
at small sizes. Decorative relief must not enter a joint's swept clearance.
Any built-in support has a separate stable name, explicit removal instructions
and a regression test for the intended break point. Do not add supports by default
without slicing evidence that their removal leaves the mechanism intact.

Fit sample prints only the joint pair at the same scale, link dimensions and
clearance as the chosen character. Validate that each link is one connected solid,
links do not intersect, and they remain mechanically captured through the intended
motion range. Numeric nonintersection alone does not prove capture; test the
opening and link cross-section relationship. Print and inspect sample motion
before claiming a known-good default clearance.

Acceptance: all three silhouettes, minimum/maximum size, each segment count,
with/without hanger, all clearance endpoints and actual exported joint gaps.
No age-suitability claim; describe small parts and careful handling plainly.

## 2. Spinning holiday ornaments

ID: `holiday-spinner`. Initial designs: star, evergreen and round bauble.
Use an outer decorative silhouette with concentric moving rings and a center
motif; colors and seasonal center shapes do not replace a working mechanism.

Controls:

- `silhouette`: star (default), evergreen, bauble.
- `size_mm`: 85 default, 70–110, step 5; body excluding hanger.
- `ring_count`: 2 default, 1–3, integer.
- `center`: star (default), snowflake, gift.
- `clearance_mm`: 0.35 default, 0.25–0.5, step 0.05.
- `attachment`: closed loop (default) or none.
- `model_kind`: ornament (default) or bearing fit sample.
- Outer frame, rings and center colors.

Print flat. Outer silhouette surrounds circular gimbal rings; rings rotate on
opposed captured trunnions, with alternate axes perpendicular. Use tapered/self-
supporting bearing surfaces only after a real slice verifies support behavior.
Minimum 2 mm frame/ring sections and 1.6 mm bearing-root sections; bearing seats
retain a positive wall. A ring-count/size combination that cannot fit must fail
on the relevant fields, not erase an inner ring.

The center and each ring must rotate through the documented range without
touching fixed decoration; calculate swept envelopes for non-round center motifs.
No claim of continuous rotation unless the mechanism and chosen motif allow it.
The fit sample reproduces one bearing and frame wall at final dimensions.

Acceptance: original retained bearing implementation or preserved attribution
where required, motion/capture and endpoint-clearance tests, three distinct outer
silhouettes, all center motifs, counts and size extremes, hanger continuity.

## 3. Christmas gift boxes

ID: `holiday-gift-box`. Initial designs: wrapped present, evergreen and stocking.
The cavity and lid follow each design's outline; an evergreen label on a rectangular
box does not satisfy the tree variant.

Controls:

- `shape`: present (default), evergreen, stocking.
- `inner_width_mm`: 65 default, 40–100, step 5.
- `inner_length_mm`: 90 default, 60–130, step 5.
- `inner_height_mm`: 25 default, 15–50, step 5.
- `wall_mm`: 2 default, 1.6–3.2, step 0.2; advanced.
- `lid_clearance_mm`: 0.3 default, 0.15–0.6, step 0.05; advanced.
- `insert`: none (default) or gift card; the insert's default card envelope is
  85.6 x 54 x 0.8 mm, explicitly labeled as a proposed envelope to check.
- `name`: optional, up to 16 characters, existing font control.
- Body, ribbon/detail and lettering colors.
- `model_kind`: full box (default) or lid-fit sample.

For shaped boxes, width/length mean the **guaranteed rectangular usable envelope**
inside the irregular cavity; the overall outline can exceed it. Compute and show
outer dimensions from actual geometry. An insert that cannot accommodate the card
envelope fails with a useful size suggestion. Add finger access for card removal.
Keep a 2 mm minimum bottom. Lid is a lift-off friction/slip lid with a 4 mm mating
skirt; do not advertise a snap fit. Ribbon relief is joined to the lid and leaves
the mating surfaces untouched. Fit sample is a short matching rim/corner section.

Export body and lid open-side up as required by each shape's actual construction,
side by side with at least 4 mm gap. Use an assembled display only for inspection.
An upright roof-shaped lid or decorative bow must not introduce unsupported starts
without clear support guidance and slicer verification.

Acceptance: cavity envelope/height, wall and floor minima, skirt gap, card fit,
writing fit, detached layout and part names, all three outlines. No food-contact
or guaranteed printer-fit claims. Puzzle locks are future variants, not included
in this initial six-family commitment.

## 4. Slot-together winter scene kits

ID: `winter-scene-kit`. Initial designs: reindeer with sleigh, gingerbread house,
and village with three houses and two trees. Parts assemble by intersecting slots
and/or tabs in a base; the exported print layout contains all required pieces.

Controls:

- `scene`: reindeer-sleigh (default), gingerbread-house, winter-village.
- `width_mm`: 140 default, 100–180, step 10; assembled scene width.
- `thickness_mm`: 2.4 default, 2–3.2, step 0.2.
- `slot_clearance_mm`: 0.2 default, 0.1–0.4, step 0.05; total slot excess.
- `name`: optional base sign, up to 16 characters; existing font control.
- Main, detail and sign colors.
- `model_kind`: complete kit (default) or tab-and-slot fit sample.

Slots have width `thickness_mm + slot_clearance_mm`, with positive engagement
depth. Crossing slots terminate at complementary half-depths and maintain at
least 1.6 mm material beyond their ends. Provide lead-in chamfers and avoid knife-
edge antlers. Roof panels must mechanically seat; no implied glue requirement.
If a joint requires glue, identify that in the design and assembly instructions
before accepting it as a variant.

Export flat parts with 4 mm spacing and stable assembly names/numbers. Assembled
display uses the same local part geometry with rigid transforms. Avoid sprues
initially: a full card frame adds removal/strength requirements beyond useful
slot-together assembly. Show a concise numbered assembly guide on the page.

Acceptance: tab/slot mate dimensions for every pair, all required pieces in 3MF
and STL layout, assembled transforms, flat bed contact, no detached decorative
islands, thin-feature and layout limits across all scenes and sizes.

## 5. Christmas tree collection

ID: `christmas-tree`. Initial designs: layered evergreen, spiral evergreen,
and ribbed sculptural tree. Each produces a stable standalone object with a
tree-shaped taper and a flat base.

Controls:

- `style`: layered (default), spiral, ribbed.
- `height_mm`: 120 default, 70–180, step 10, including topper.
- `diameter_mm`: 70 default, 45–100, step 5, maximum body spread.
- `tiers`: 5 default, 3–8, integer; layered only.
- `twist_degrees`: 90 default, 30–180, step 15; spiral/ribbed only.
- `topper`: star (default) or none; topper is joined and included in height.
- `lighting`: none (default) or LED light cavity.
- `light_diameter_mm`: 38 default, 30–45, step 1; conditional on LED.
- `light_height_mm`: 20 default, 12–35, step 1; conditional on LED.
- Body, base and topper colors.

Layered style uses stacked tapered tiers. Spiral style uses connected swept ribs
around a structurally supported center, not a floating helix; ribbed style has a
closed taper with surface ribs. Maintain 1.6 mm structural sections and 2 mm around
the selected light envelope. LED cavity is accessible from below and includes
explicit clearance and cable/air openings where required; it must not be silently
truncated in a narrow tree. No flames. No implied included light or electronics.
Offer the LED variant only if geometry and slicer checks establish a printable
roof/transition. If not, leave that variant unavailable and report the limitation
for review rather than generating an obstructed or sealed cavity.

Acceptance: all styles differ geometrically, stable bed contact, height/topper
bounds, rib connectivity, base area and center-of-mass projection, light envelope
when enabled, overhang review in a real slicer. Do not advertise vase mode.

## 6. Holiday countdown display

ID: `holiday-countdown`. Initial designs: freestanding tree display and mantel
display. Both include every day tile and a movable marker, not just the currently
selected day. Days count down from the selected maximum through 1; a separate
Christmas-day marker completes the set.

Controls:

- `style`: tree (default), mantel.
- `days`: 24 default, options 12, 24, 25.
- `width_mm`: 160 default, 140–200, step 10.
- `tile_size_mm`: 16 default, 14–20, step 1; coupled to display layout.
- `slot_clearance_mm`: 0.25 default, 0.1–0.4, step 0.05; total excess.
- `title`: "Days until Christmas" default, up to 28 characters; existing font.
- Display, tiles, writing and marker colors.
- `model_kind`: complete display (default), display body, complete tile set,
  or tile-and-slot fit sample.

Use numbered tiles that slide into display positions with a mechanically retained
day marker; choose a visible marker shape that cannot be confused with a tile.
Tree layout and mantel layout must have defined slot coordinates and remaining
wall sections rather than packed rectangles clipped to a silhouette. A 12-day
selection generates 12 numbered tiles; a 25-day selection generates 25. Dates
are explicit configuration, with no network or clock dependency.

The display has a flat, wide foot or a separate keyed stand with an explicit
assembly step. Test the center-of-mass projection inside the support polygon in
the assembled configuration. This is a static geometric check, not a tip-proof
claim. Show actual part count and print-layout bounds. If the complete layout
cannot fit the target bed, require body/tile-set selection with a field explanation;
the complete tile-set output must still include every configured tile and marker.
Do not invent unsupported multi-plate behavior in the shared 3MF writer.

Acceptance: both display styles, every day count, all numbered tiles and marker
present exactly once, legible fitted numbers/title, slot mates, fit sample,
minimum wall sections, layout validation, stable assembled orientation. A drawer
cabinet is a later variant and is not represented by this tile mechanism.

## Integration responsibilities

Every new ID needs the complete `docs/GENERATORS.md` checklist, including definition,
schema/rules/presets, original builder, definition and builder registries, studio
page, sitemap, representative media and screenshot captures. Exercise server
`normalizeCustomization` using each definition, invalid combinations and version
handling. Registry import remains the single source of server validation.

Follow `model.js` ownership conventions: returned solids belong to `buildModel`;
temporary Manifold/CrossSection objects are freed even when a field-specific
geometry error occurs. Every part must be closed, nonempty, finite, free of
degenerate exported triangles and use a valid color. Separate materials within
one printed piece must partition geometry without volumetric overlap.

Keep new shape/mechanics calculations in small family-owned pure modules when
shared by schema rules and builders. Never duplicate a clearance equation with
different meanings in server and browser. Avoid broad unrelated UI changes.
Existing holiday-ornament and other dirty work must not be reset or overwritten.

## Verification and completion criteria

1. Definition tests cover defaults, all presets, minimum/maximum fields, invalid
   combinations, hidden-field behavior, fit-model selections and server provenance.
2. Real Manifold tests build every variant, check bounds, nonempty volume, closed
   mesh, material partition, component counts and family-specific relationships.
   Use targeted boundary and pairwise cases beyond presets. Repeated builds and
   forced failures exercise resource cleanup, with instrumentation where possible.
3. Joint and mate tests inspect final exported meshes as well as pure equations.
   Motion, capture, minimum sections and intended clearances have independent
   geometric assertions. Fit sample geometry matches its full-model counterpart.
4. Browser tests cover editing each family, offline generation, draft recovery,
   error/retry, every model-kind output and private order handoff. Confirm
   same-origin-only requests and no remote model dependencies.
5. Run `npm run customizer:build && npm run assets:version`, `npm test` and
   `npm run screenshots`. Inspect `screenshots/preview-board.png` and individual
   views for every new family on desktop/390 px and both themes. Confirm system
   theme, keyboard focus and reduced motion remain functional.
6. Real slicer checks cover representative joints, every family, minimum sections,
   unsupported starts, bridge/overhang behavior and all physical pieces. Record
   results and limitations. No success claim rests only on a valid mesh.
7. Record physical tests separately. Fit, motion, removal and stability remain
   unverified until printed samples are inspected. Software can be reviewed with
   those limitations explicit; release copy cannot claim tested fit prematurely.
8. Update `docs/GENERATORS.md`, rights notes, assembly guidance and operational
   expectations. Review the entire six-family suite against this spec, plus the
   existing ornament integration, before declaring the objective complete.

## Proposed execution order

Gift box and scene-kit contracts establish fitted detachable pieces and print
layouts. Tree and countdown establish display and packed-part cases. Flexi and
spinner add captured movement with their own joint/coupon checks. This order
does not reduce the committed suite; all six remain in the review matrix.
First inspect the existing ornament tests and integration so the seasonal entry
is treated consistently without rewriting unrelated work.

## Approval and next step

The owner approved the balanced suite on 2026-11-27. All six families above remain
in scope alongside preservation and review of the existing ornament work.
Write and review the implementation plan using the writing-plans skill, then
execute the approved suite and its verification gates.
