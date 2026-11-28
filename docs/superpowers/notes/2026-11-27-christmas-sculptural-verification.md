# Christmas sculptural redesign verification

Owner approved the redesign and implementation on 2026-11-27 (“go”, “approvewdc”).
Baseline local commit: `54a737e5`. No push, deployment or merge is part of this work.
Unrelated invoice, roadmap and design-artifact edits remain outside this scope.

## Quality decisions

The previous software verification established working mechanisms and integration,
not an adequate artistic result. The owner rejected the flat primitive appearance.
Two specialist reviews agreed that the geometry needed redesign. The approved
[specification](../specs/2026-11-27-christmas-sculptural-redesign.md) targets
finished storybook forms and actual downloadable detail.

The existing personalized ornament was inspected separately. Its composed flat
relief, readable lettering and decorative border are intentional product features;
the ornament and its image/text paths remain preserved.

## Rendering correction

Old Blender renders smoothed every mesh edge, creating radial lighting streaks on
flat extrusions. The renderer now splits real creases at 35 degrees while leaving
coplanar triangle edges and gently curved surfaces smooth. A regression exercises
right-angle folds, coplanar triangles, curved strips and degenerate faces. Its
initial run failed before the helper existed; the implemented classifier passes.
An actual Blender render of the old spinner confirmed the streaks were removed.
No product vertices or printable surfaces change through this shading correction.
The orthographic camera also scales its clipping planes to the model bounds;
Blender's default 100 mm near plane cut through the small flexi fit coupon.
Normal-motion browser review found a separate stale-frame bug: after an animated
swap, the old model was removed without painting the final scene/shadow map.
The viewer now requests that final frame. A pixel-comparison browser regression
failed before the fix (2.13% mean difference after a forced repaint) and passes
after it. Reduced-motion screenshot captures had correctly bypassed this path.

## Benchmark review

Tree benchmarks exported the actual print file and assembly geometry for all
three styles, then rendered colored, plain-material, back, side and print-layout
views in Blender Cycles/OPTIX. The scalloped layered boughs and substantial flowing
fold variants were inspected and accepted for the collection. Initial combined
print/presentation exports took 351/76/86 ms for layered/ribbed/spiral respectively
on this workstation; these are observations, not a customer performance promise.

## Final checks

Independent geometry review resolved three reproducible defects: a disconnected
gingerbread pelvis at 140 mm/three links/0.5 mm gap, a mirrored sleigh side whose
printed shape did not match assembly, and long sign lettering entering base slots.
The final flexi family passes 17 tests, including a 204-model connectivity and
clearance sweep. Independent scene checks found zero rigid reconstruction error
and zero sign/slot intersection in 18 scene, width and name combinations.

Small LED trees now retain their full-width base; actual packaged exports at
45 and 50 mm pass for continuous styles. Layered trees reject LED cavities. Countdown tracks now retain tiles with
short lower clips and provide 1.5 mm pocket headroom. Removal is a 1.2 mm lift
followed by a forward pull. The marker window has 1.6 mm horizontal bars to clear
raised numerals during that lift. An independent sweep covered 32 valid boundary
configurations and 29,600 solid-intersection queries without path collisions:
both fonts and styles, 12/25 days, minimum/maximum valid tiles, both clearance
limits and every slot, including co-seated numerals and neighboring tiles.
Direct forward withdrawal while seated still intersects the retaining clips.
Remove the marker before extracting its underlying tile. These geometric checks
do not establish printed retention strength.

Offline Bambu Studio 2.09.01.70 checks exported 41 house-model fixtures with the
P2S 0.4 mm / 0.20 mm Standard profile. After isolated retries, 35 sliced without
warnings; five tree fixtures sliced with floating-region/support warnings. The
25-day display required arrangement disabled and a wipe tower at X166/Y125.
The first gingerbread run exceeded 180 seconds during concurrent verification;
its isolated retry sliced successfully. The maximum 180 mm village occupies
about 213 × 213 mm, and its complete multi-color layout failed automatic plate
arrangement and conflicted with the wipe tower in manual-position retries.
Use separate plates for that large layout; do not interpret this as a verified
single-plate multi-color build. All evidence remains in the ignored local
`.private/christmas-sculptural-slices/` directory, including original failures.

The unit/contract runner now caps file concurrency at four. The previous suite
verification repeatedly exhausted a partner-release subprocess's 120-second budget
at Node's default concurrency, while the isolated file and full bounded run passed.
This keeps the ordinary `npm test` command within the tested concurrency; it does
not change test assertions or individual time limits.

## Printability follow-up

The owner requested easy-print or self-supported customizers and suggested threaded
or similar tier joints. The version-3 layered tree now exports a base, individually flat-printing
scalloped tiers and a flat star, joined by coarse keyed slip fits. Dedicated peg,
socket and star-tab samples reproduce the actual joints. The assembled preview uses
rigid transforms of the printable pieces. Continuous styles retain full-width plinths
and conservative slope/twist limits; layered LED configurations reject clearly.

All six tree style/topper combinations slice without warnings after an isolated
ribbed-star retry. Four additional boundary fixtures also slice without warnings:
70 × 45 mm/seven-tier layered, 180 × 100 mm/three-tier layered, 80 × 55 mm ribbed
with a 45 × 35 mm LED envelope, and 180 × 45 mm spiral at 180 degrees twist.
Evidence: `.private/sculptural-printability-v2/` and `.private/tree-boundary-slices/`.
Layer support tests explicitly account for short socket and cable-notch bridges.

The gift bow retains folded volumes while adding broad bed contacts; the body rim
uses a drafted shoulder. Actual 0.2 mm sections cover 40/65/95 mm widths and the
supported dimensional extremes in all three outlines. Family tests cover complete
parts, fit, cavity size and material separation.

Nine flexi configurations have no unsupported component starts above 0.0025 mm²;
short joint bridges remain, with at most 1.2 mm lateral reach after a 45-degree
allowance. The large five-link actual slice contains bridge toolpaths and no
support toolpaths. Keep supports out of moving gaps and print the fit sample first.

Pumpkin v10 rejects inaccessible sealed parametric cavities unless an active face
cutout or lattice provides support-removal access. Accepted sealed cavities allow
supports to start on the inner floor. Ornament v4 rejects nonblank raised rear
years; engraved/cut-through rear years and blank years remain available.

The broader default audit covers 13 existing house generators. Isolated retries
resolved load-related timeouts for the rating card and Gridfinity base. The pumpkin
hat exposed a real configuration defect: built-in posts disabled automatic supports.
An identical-model controlled slice with automatic on-model tree supports enabled
passes without warnings and produces 351 Support toolpaths. The builder now retains
that fallback even when removable posts are included. Evidence:
`.private/pumpkin-support-audit/`.

## Final integration checks

Independent final review found no must-fix geometry, privacy or integration defect.
Lattice openings establish access geometry, not proven physical extraction of
supports through every opening. The final rebuilt default pumpkin and gift box
both slice without warnings. All 13 existing-generator defaults pass after
recorded retries and the pumpkin support correction.

All 107 gallery views were regenerated with Blender Cycles/OPTIX from final
geometry. Input receipt: `98aba82eed3b96ba9237812db53001d3a3e63a6e85a575c128973bf9644db9de`.
Asset release: `b635b798034dbb03`. Static validation passes after the final UI rebuild.

The full `npm test` run passed 1,719 unit/contract checks, then browser verification
finished with 713 passed, 7 skipped and four stale tree draft-version expectations.
Those four tests used version 2 while the modular tree correctly uses version 3.
The corrected final-build rerun passes all 11 selected tree/animated-preview checks,
including all four failed cases. Across the complete browser run and corrected
rerun, all 717 active cases pass; the seven skips remain unchanged. The separate
UX audit passes 289/289 checks. The original full command exits at the four stale
expectations, so its audit step was run separately rather than reported as a
single green command.

Final caption, shading and catalogue regression checks pass 20/20. The flat tree
fit sample caption failed a meaningful regression before correction and now
identifies a studio view rather than an assembled display. All 288 standard
screenshots and 12 supplemental seasonal views were captured; supplemental views
were refreshed after the caption rebuild. Inspected readable crops from the
preview board, finished gallery and seasonal studio board, including assembled
trees, flat fit samples, domed characters and the drafted gift box/bow.
Independent final review found no must-fix defects. Unrelated audit documents
were restored after preserving the new audit output privately.

Physical joint fit, strength, support release and stability require printed
samples; slicer success and attractive renders do not establish these properties.
