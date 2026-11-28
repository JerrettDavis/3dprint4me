# Christmas suite: sculptural product redesign

Status: approved by owner on 2026-11-27 (“go”, “approvewdc”); replaces the previous visual quality target.

## Product intent

The current suite works technically but its primitive geometry is not an enticing
product offering. Improve the printable objects themselves. They must read as
finished holiday products in untextured, single-color views at thumbnail size and
in close-up. Attractive lighting cannot substitute for developed forms.

Recommended direction: cohesive sculpted storybook Christmas, with expressive
cartoon characters and convincing dimensional architecture and decor. Realistic
proportions and materials inform the objects without promising photographic
sculpture. This direction is a proposal, not an approved owner preference.

## Approaches and recommendation

1. Refine the current flat silhouettes: cheapest, but leaves the principal quality
   problem intact. Reject as the primary approach.
2. Sculpt procedural volumes with the existing local Manifold framework:
   recommended. Reuse the skull generator's surface-construction approach where
   appropriate, curved profiles, lofted surfaces, rounded relief and deliberate
   proportions. Retains meaningful customization and offline generation.
3. Bundle authored sculpted mesh templates: potentially useful for selected
   complex organic details, but adds asset provenance, deformation and mesh-repair
   costs. Do not introduce a runtime remote generation dependency. Reconsider
   locally authored templates if procedural benchmarks cannot meet the visual bar.

The implementation method is the agent's recommendation. The owner has requested
stronger models for refinement; specialist reviews inform the design and build.

## First benchmarks

### Reindeer

Replace the long bead chain with a cohesive, rounded animal: distinct head and
muzzle, inset expressive eyes, broad ears with inner relief, branching rounded
antlers, a full torso, short substantial legs with hooves, tail and a scarf or
collar. Show a believable character silhouette from three-quarter and side views.
Avoid thin sticks, identical circular body segments, a rectangular mouth stripe,
or unsupported floating details. Keep articulation where it supports the anatomy;
do not preserve the current arrangement at the expense of character quality.

### Snowy cottage

Replace open gable slabs with a complete architectural volume: four walls,
dimensional window frames and recesses, a framed door, deep roof eaves, chimney,
layered roof texture and softly shaped snow caps. Include a designed base and
clear assembly. Preserve a printable breakdown; explicitly revise the old tab
layout if a closed building requires different assembly. A house must look
finished from the sides and rear, not only in the catalogue camera.

The reindeer-and-sleigh scene also needs a redesigned deer, curved raised sleigh
sides, curled substantial runners and a composed snowy base. Preserve all scene
choices or explicitly migrate them; do not silently replace the family with only
a cottage. Keep fit samples, descriptive part names, and separate print/assembled
transforms. Specify bed orientation and connection strategy for every roof,
chimney and wall before implementing; avoid unsupported first-layer islands.

## Remaining suite

- Snowman: stacked rounded snow volumes, carrot nose, coal eye recesses, shaped
  scarf and hat; a distinct anatomy rather than a recolored reindeer chain.
- Gingerbread: recognizable cookie proportions, rounded icing relief, expressive
  face, cuffs and buttons; its own torso and limbs.
- Trees: developed layered bough profiles and scalloped edges, visible trunk and
  intentional base; spiral variants need substantial continuous sculptural ribbons.
- Gift boxes: softened box edges, dimensional wrapping bands, a printable sculpted
  bow with convincing folds and tails. Revise the face-down lid strategy or split
  the bow into an explicit attached part; no decorative geometry hidden from export.
- Countdown: retain readable tiles, add a shaped frame, dimensional trim and
  seasonal focal ornament; avoid cluttering numbers or compromising tile access.
- Spinner: retain verified bearing clearances and full motion envelope; develop
  frame profiles and dimensional center motifs outside those interfaces.
- Existing ornaments: review against the same finish standard; preserve customer
  photos, text and current recovery behavior.

## Constraints and acceptance

All gallery images must render actual downloadable geometry. Concept art, if
used, is clearly labeled and never substituted into product listings.

Maintain same-origin generation, private order handoff, parameter revalidation,
STL/3MF exports, drafts, accessibility and mobile controls. Version any changed
geometry contract and update saved preset provenance appropriately. Preserve
joint mechanics only when their location, connectivity and clearance remain valid;
new anatomy needs fresh interference and slicing checks. No silent part omission.

Flat-backed sculpted flexi volumes must start on the bed, keep joint gaps and
motion envelopes clear, and derive the fit coupon from the exact same joints.
Revise segment-count/length bounds and guidance when the anatomy requires it.
Use no more than five colors and non-overlapping printable color volumes.
Benchmark generation time, peak memory and export complexity against the existing
worker budgets before multiplying variants; increased tessellation is not itself
a quality criterion.

Design for a typical 0.4 mm nozzle with substantial connected features. Use
size-dependent feature limits, avoid needle antlers, flimsy limbs and decorative
microdetail that disappears in slicing. Keep user-visible support/assembly guidance
accurate; physical fit and strength still require test prints.

First acceptance gate: inspect actual exported reindeer and cottage renders in
neutral single-color, front/side/back and three-quarter views, plus print layouts
and slicer layers. They must meet the visual intent before propagating the style.
The gate requires actual visual judgment, not a polygon-count assertion.

After the benchmark treatment succeeds, complete remaining families, regenerate
actual-model media and receipts, rebuild/version assets, run the full required
tests, screenshots and audit, and inspect the preview board. Record slicer
warnings and any remaining physical validation limits honestly.

## Scope boundaries

Improve existing offerings rather than adding more primitive presets. No new
remote AI service, public tracking, deployment or physical-print certification.
Preserve unrelated invoice, roadmap and design-artifact work in the checkout.
