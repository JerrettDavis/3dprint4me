# Independent Christmas visual review — 2026-11-28

Scope: all 29 Christmas recipes, indices 0–28 of `index.json`. I viewed **all four** `christmas-1.png` through `christmas-4.png` boards with image tools. I additionally inspected original-resolution public WebPs for stocking/card boxes, all three characters, the scene deer, both cottage scenes, layered/LED trees, default/mantel countdowns, evergreen/snowflake/gift spinners. Decisions concern the images actually viewed, not test success or an earlier approval.

I read `docs/GENERATORS.md`'s Christmas contract and the current gift-box, scene, tree, flexi and spinner builders. These are actual generated-model renders. Assembled display and printable layouts deliberately differ by rigid placement; no visible advertising-only geometry was found. A fidelity score of 5 means no image/model discrepancy observed, **not** certification of physical fit, strength, surface finish or support removal.

Scores are **accuracy / fidelity / appeal**, each 1–5. Accuracy includes whether the named variant or character is clearly represented; fidelity is agreement with actual printable geometry; appeal is finish, composition and, for characters, cuteness. Functional coupons are judged for clear mechanical representation, not forced character styling. `Accept` is an independent current-image decision. `Revise` means the concern remains open until refreshed evidence is reviewed.

## Prioritized blockers

1. **Character anatomy and cuteness:** snowman's almost absent crown and flattened base; gingerbread's narrow, tangled pelvis/feet and red crotch mark; reindeer's long featureless barrel torso and rigid splayed limbs. These are model issues, not lighting fixes. Images: `public/assets/images/products/holiday-flexi-snowman.webp`, `holiday-flexi-gingerbread.webp`, `holiday-flexi.webp`.
2. **Variant/subject recognition:** gingerbread house looks like a snowy brown masonry cottage; spinner snowflake is an eight-spoke asterisk; spinner gift resembles a bag/robot; stocking box needs clearer cuff/heel/ankle identity. Images: `winter-scene-kit-gingerbread-house.webp`, `holiday-spinner-snowflake.webp`, `holiday-spinner-gift.webp`, `holiday-gift-box-stocking.webp` under the same product directory.
3. **Scene finish:** deer antlers and runner curls remain square-ended/prismatic against rounded animal relief. Smooth/taper the actual outline, not renderer normals. Image: `public/assets/images/products/winter-scene-kit.webp`.
4. **Hidden differentiators:** closed card-box photo never shows the card cradle; LED-tree photo never shows the LED cavity. Show actual open/underside geometry through an accurate alternate or compound view; do not invent a card, emitter or glow. Images: `holiday-gift-box-gift-card.webp`, `christmas-tree-led-tree.webp`.
5. **Mantel finish:** the large unframed slab surrounding the tiles reads unfinished relative to the other countdowns. Image: `public/assets/images/products/holiday-countdown-mantel.webp`.

## Decisions for every recipe

### 0 — holiday-gift-box — ACCEPT — 5 / 5 / 4
Image: `public/assets/images/products/holiday-gift-box.webp` (board 1).

Immediately reads as a wrapped present. The fitted lid seam, side bands, sculpted bow loops and notched tails create a coherent finished object. The separate adhesive-attached bow is consistent with the builder and assembly contract. No mandatory correction; preserve the physical bow rather than replacing it with painted/render-only ribbon. Attractive restrained design, though not exceptional enough for appeal 5.

### 1 — holiday-gift-box-evergreen — ACCEPT — 4 / 5 / 4
Image: `public/assets/images/products/holiday-gift-box-evergreen.webp` (board 1).

Tree-shaped perimeter, green finish and continued ribbon work together. Bough steps are readable and the rim/lid fit appears plausible. The orthographic view foreshortens the upper tree slightly, but recognition is adequate. No mandatory correction; a more overhead secondary view would show the silhouette even more clearly.

### 2 — holiday-gift-box-stocking — REVISE — 3 / 5 / 3
Image: `public/assets/images/products/holiday-gift-box-stocking.webp` (board 1, original viewed).

The broad upper crossbar and nearly rectangular shaft read as a T-shaped package or oven mitt before a Christmas stocking. A same-red cuff provides no semantic help. Add a substantial contrasting cream cuff on the actual lid/body, distinguish a heel and toe, and ease the angular ankle transition so the sock identity survives this camera angle. Preserve the guaranteed rectangular interior; do not silently sacrifice it for the silhouette. Re-review the actual modeled result.

### 3 — holiday-gift-box-gift-card — REVISE — 3 / 5 / 4
Image: `public/assets/images/products/holiday-gift-box-gift-card.webp` (board 1, original viewed).

The package itself looks good, but this image is visually indistinguishable from an ordinary closed gift box. It does not demonstrate its defining card cradle or usable interior. Provide an open assembled view with the real lid/bow placed beside the real box, clearly exposing the cradle and finger opening. Do not add an invented branded card or change printable geometry solely in the render. Exterior design can remain.

### 4 — holiday-gift-box-fit-sample — ACCEPT — 5 / 5 / 4
Image: `public/assets/images/products/holiday-gift-box-fit-sample.webp` (board 1).

Both mating pieces are visible separately, cavities/skirt readable, and the composition correctly distinguishes this from the complete decorated gift box. Precision is the purpose. No mandatory decoration or cuteness changes. The image alone cannot measure clearance, but it does not claim to.

### 5 — winter-scene-kit — REVISE — 4 / 5 / 3
Image: `public/assets/images/products/winter-scene-kit.webp` (board 1, original viewed).

Deer, sleigh and cargo are recognizable, and the corrected long legs/hoof clefts/head are markedly stronger than the original shapes. However, tall antlers are visibly assembled from square-ended straight bars, and the sleigh runner curls are hard polygonal hooks. Their crude terminations clash with the smooth torso/muzzle and rounded presents. Replace antler branches with tapered curved XY sweeps and rounded tips while keeping broad roots and the backed panel; round runner turns/end caps without disturbing assembly ledges or feet. The kit can remain intentionally relief-based; it need not pretend to be a fully round sculpture. Re-render this same actual geometry.

### 6 — winter-scene-kit-gingerbread-house — REVISE — 3 / 5 / 3
Image: `public/assets/images/products/winter-scene-kit-gingerbread-house.webp` (board 1, original viewed).

This reads as a brown brick/wood cottage under snow, not a confection. Brown-on-brown door/window trim and masonry score lines dominate. Add real cream icing relief around the arched door, window frames and gable edges, plus a few restrained red candy accents using the existing palette. Treat roof snow as frosting consistently or clearly separate snowy cookie-house styling. Keep glazing, roof keys and recess backing intact. A naming-only escape would not satisfy the requested enticing gingerbread offering.

### 7 — winter-scene-kit-winter-village — ACCEPT — 5 / 5 / 4
Image: `public/assets/images/products/winter-scene-kit-winter-village.webp` (board 1, original viewed).

Three varied-height cottages, snowy roofs, chimneys and framing make a coherent winter village. The brown architecture is appropriate to this name. Complete side walls and detailed windows are visible, and the panel assembly is plausible. The trees and margins support the composition without overwhelming it. No mandatory correction; retain intentional kit seams rather than suggesting invisible seamless construction.

### 8 — winter-scene-kit-fit-sample — ACCEPT — 5 / 5 / 4
Image: `public/assets/images/products/winter-scene-kit-fit-sample.webp` (board 1).

Clearly a simple vertical keyed panel seated in a base, matching the scene attachment concept. Straight edges and unadorned surfaces are appropriate. No mandatory correction. A supplemental separated view would explain the key, but the present assembled fit-sample image is not misleading.

### 9 — christmas-tree — ACCEPT — 5 / 5 / 4
Image: `public/assets/images/products/christmas-tree.webp` (board 2, original viewed).

The broader bough shoulders remove the earlier pinched cone-stack appearance. Scalloped tiers, stable plinth, rich green and small gold star read as a cohesive stylized tree. Visible horizontal tier seams are honest assembly boundaries. No mandatory correction; preserve the softened shoulder proportions and real keyed assembly.

### 10 — christmas-tree-spiral — ACCEPT — 4 / 5 / 4
Image: `public/assets/images/products/christmas-tree-spiral.webp` (board 2).

Reads as a deliberate contemporary folded Christmas tree with broad curved fins and a star, not thin disconnected wires. The twist is restrained, but the flowing surfaces are visible. No mandatory correction. A secondary azimuth showing more of the twisting valley would explain the spiral variant better; do not widen beyond validated printable slopes just for drama.

### 11 — christmas-tree-ribbed — ACCEPT — 5 / 5 / 4
Image: `public/assets/images/products/christmas-tree-ribbed.webp` (board 2).

Clean softly fluted taper, proportionate star and base, and readable winding highlights. This is a coherent minimalist decorative object. No mandatory detail clutter; realism is not needed for this chosen style.

### 12 — christmas-tree-led-tree — REVISE — 3 / 5 / 4
Image: `public/assets/images/products/christmas-tree-led-tree.webp` (board 2, original viewed).

Looks attractive but almost identical to the unlit ribbed tree; only a tiny cable notch hints at the feature. The recess and usable opening are hidden. Supply a faithful tilted/underside secondary view or composition showing the actual cavity and opening alongside the upright tree. Do not add a fictitious glowing/translucent body, included light or cutaway presented as printable output. Main sculpture can remain.

### 13 — holiday-countdown — ACCEPT — 5 / 5 / 4
Image: `public/assets/images/products/holiday-countdown.webp` (board 2, original viewed).

Clearly organized 24-day tree, legible proportional numerals, contrast tile faces, visible marked day, molded title border and stable stand. Spare Christmas tile is honestly shown. The result is functional and festive; more ornament would risk clutter and obstructing tracks. No mandatory correction.

### 14 — holiday-countdown-mantel — REVISE — 4 / 5 / 3
Image: `public/assets/images/products/holiday-countdown-mantel.webp` (board 2, original viewed).

Numbers and mechanics are clear, but the large plain rectangular green slab and square outer corners look unfinished. The carefully bordered title contrasts with unframed upper margins. Add a proportionate actual perimeter molding and soften or shape the top corners, or tighten the board envelope around the grid while preserving structural margins. Keep ornament clear of all tile/marker removal paths. The goal is a finished calendar object, not extra microscopic decoration.

### 15 — holiday-countdown-twelve-days — ACCEPT — 5 / 5 / 4
Image: `public/assets/images/products/holiday-countdown-twelve-days.webp` (board 2).

Compact balanced tree silhouette with readable complete 1–12 set and a clear day-12 marker. Title and star coordinate with the default. No mandatory correction; preserve the modest negative space and contrast.

### 16 — holiday-countdown-twenty-five-days — ACCEPT — 5 / 5 / 4
Image: `public/assets/images/products/holiday-countdown-twenty-five-days.webp` (board 2).

Complete 25-day arrangement, centered top tile, readable marker and coherent base/title. Larger width remains visually balanced. No mandatory visual correction. Do not infer single-plate multicolor feasibility from this assembled photograph; the documented tower/layout limitation remains relevant separately.

### 17 — holiday-countdown-fit-sample — ACCEPT — 5 / 5 / 4
Image: `public/assets/images/products/holiday-countdown-fit-sample.webp` (board 2).

Actual pocket/retention geometry, blank tile and windowed star marker are individually visible. Appropriate precision-oriented sample. No mandatory styling change or fake numbered tile needed.

### 18 — holiday-flexi — REVISE — 4 / 5 / 3
Image: `public/assets/images/products/holiday-flexi.webp` (board 3, original viewed).

The head is recognizable and substantially cuter: cream branching antlers, pointed ears and visible red nose work. The body remains a long largely featureless barrel with straight sideways limbs; large black hoof patches look cup-like. Improve the animal's silhouette with a shaped chest/haunch transition, a restrained cream belly/chest patch and slightly angled/bent limb gestures. Refine hooves so their black ends read as solid capped hooves rather than sockets. Preserve exact joint exclusion envelopes, bed contacts and requested length. This requires actual geometry/material revision; a more flattering camera alone is insufficient.

### 19 — holiday-flexi-snowman — REVISE — 3 / 5 / 2
Image: `public/assets/images/products/holiday-flexi-snowman.webp` (board 3, original viewed).

The coal smile and scarf are pleasant, but the hat has essentially no visible crown, reading as a black lid/beret. The lowest snowball is a flattened pancake while the head is a tall oversized oval; tiny dark arm stubs further weaken the snowman silhouette. Give the actual hat a substantial black crown above a brim, make the lower ball fuller and rounder with visible size graduation, and produce recognizable short branching twig arms or intentional mittens. Retain true articulated links and exact length by redistributing decorative mass, not hiding gaps in the render.

### 20 — holiday-flexi-gingerbread — REVISE — 3 / 5 / 2
Image: `public/assets/images/products/holiday-flexi-gingerbread.webp` (board 3, original viewed).

Smiling cookie face and icing ring are clear. Below that, the long rectangular central section, very narrow pelvis, exposed crotch loops and two bulb feet look tangled. A red spot lands at the crotch rather than reading as a cookie button. Form a broad rounded cookie pelvis with two separated stout leg lobes, place buttons on the actual torso, and use icing cuffs/piping on wrists/ankles rather than isolated white oval spots. Preserve moving-link clearances and visible genuine articulation; do not cover the mechanism with geometry that locks it. Re-review front and clay views.

### 21 — holiday-flexi-fit-sample — ACCEPT — 5 / 5 / 4
Image: `public/assets/images/products/holiday-flexi-fit-sample.webp` (board 3).

Captured loops and both rigid pads are clearly visible at an informative angle. The plain geometry accurately communicates joint fitting, without being confused with a complete character. No mandatory correction.

### 22 — holiday-spinner — ACCEPT — 5 / 5 / 4
Image: `public/assets/images/products/holiday-spinner.webp` (board 3).

Strong five-point frame, delicate molded border, restrained beads, clean nested rings and recognizable dimensional center star. Motion gaps are visible. No mandatory correction; this is an appealing coherent ornament rather than the former nearly pentagonal slab.

### 23 — holiday-spinner-evergreen — ACCEPT — 4 / 5 / 4
Image: `public/assets/images/products/holiday-spinner-evergreen.webp` (board 3, original viewed).

Broad lower branches, stepped shoulders and peaked top read as a stylized evergreen around the circular mechanism. The circular low edge is deliberate to accommodate rings, and the surrounding border is consistent. No mandatory correction. Stronger middle bough definition could help at thumbnail scale but is not a rejection-level issue.

### 24 — holiday-spinner-bauble — ACCEPT — 5 / 5 / 4
Image: `public/assets/images/products/holiday-spinner-bauble.webp` (board 3).

Circular bauble outline, functional hanging loop, molded border and large inset star form a well-proportioned object. The bigger center is more immediately readable than the small-center star frame. No mandatory correction.

### 25 — holiday-spinner-snowflake — REVISE — 2 / 5 / 2
Image: `public/assets/images/products/holiday-spinner-snowflake.webp` (board 3, original viewed).

Center is an unbranched wheel/asterisk with eight visible spokes, not a convincing sixfold snowflake. Source confirms sixfold bars plus an unmatched horizontal bearing axle. Align a true sixfold branch axis to the required axle so the mechanical shaft does not introduce an extra spoke pair; add substantial paired side twigs and shaped/rounded tips. Keep every added surface inside the validated spherical moving envelope and give it a backed flat print start. Frame itself is acceptable.

### 26 — holiday-spinner-gift — REVISE — 2 / 5 / 3
Image: `public/assets/images/products/holiday-spinner-gift.webp` (board 3, original viewed).

Two tiny circular top holes and the raised vertical central rectangle make the center read as a shopping bag, lock or robot. It does not clearly depict a wrapped present. Add a definite box lid seam/cross ribbon and two visible outward teardrop bow loops with a knot, preferably a larger readable motif if the selected mechanism allows it. Incorporate the necessary axle into the box silhouette and retain the spherical motion envelope. Do not simply enlarge a renderer-only symbol.

### 27 — holiday-spinner-three-rings — ACCEPT — 5 / 5 / 4
Image: `public/assets/images/products/holiday-spinner-three-rings.webp` (board 4).

All three nested ring boundaries and the center star remain legible, with a consistent border and loop. The repeated circles look intentional and emphasize the mechanism. No mandatory correction.

### 28 — holiday-spinner-fit-sample — ACCEPT — 5 / 5 / 4
Image: `public/assets/images/products/holiday-spinner-fit-sample.webp` (board 4).

Compact ring/socket and contrasting axle disk are visibly separate with a clear fitting gap. Correctly utilitarian and distinct from the full ornament. No forced embellishment needed. A lower oblique supplemental view could explain the retained bearing, but the current view is acceptable for a fitting sample.

## Review outcome

**18 accept, 11 revise.** All 29 were visually reviewed. Approval is deliberately withheld for the eleven listed revisions. No source edits, builds or tests were performed. Changes to failed models must be re-rendered from their real printable geometry; refreshed evidence should include the same index/recipe IDs and original-resolution WebPs, with clay/front views for character geometry changes. Existing fit, clearance, assembly, bed-contact and printability guarantees must survive the refinements.

## Source confirmation of the visual blockers

- `public/assets/js/customize/holiday-gift-box.js`, `giftBoxOutline`: stocking is the guaranteed rectangle plus a circular toe and broad rectangular cuff. `customizer/generators/holiday-gift-box/build.js`: the cradle is entirely internal; the presentation closes the lid. These explain indices 2 and 3, rather than a rendering error.
- `public/assets/js/customize/winter-scene-kit.js`: deer antlers use constant-width `beam` polygons with square endpoints. `customizer/generators/winter-scene-kit/build.js`: architecture features are joined to the main wall material; icing fascia is geometry but remains brown with the wall. This confirms the visible issues at 5 and 6.
- `customizer/generators/christmas-tree/build.js`: the LED opening is subtracted from the bottom, leaving the visible ribbed shell unchanged. Index 12 therefore needs a revealing view, not a fabricated light effect.
- `public/assets/js/customize/holiday-countdown.js`: the mantel uses a full rectangular outline. `customizer/generators/holiday-countdown/build.js` adds title molding and crest, but no outer upper frame; this explains 14's unfinished margins.
- `customizer/generators/holiday-flexi/build.js`: deer uses the same elongated global torso dome clipped into cells and straight center-to-foot limbs; hoof color is elliptical face masking. Snowman crown is only a `2.7*k`-radius dome at `0.973*L`, with its face color mask concentrated in the brim band. Gingerbread feet cluster around `footX=0.05*L`, with a narrow added pelvis and a red accent on each non-last cell, including the pelvis cell. These are actual model/material causes of 18–20, not a pose-only impression.
- `customizer/generators/holiday-spinner/build.js`: snowflake is six rotated full bars plus the separate axle rectangle, with no side branches. Gift is a square box and two small ring loops plus a raised rectangular emblem. The source matches the asterisk/bag appearance of 25 and 26; neither is a texture problem.
