# Christmas generator suite verification — 2026-11-27

Approved scope: gift boxes, winter scene kits, decorative trees, countdowns,
articulated holiday friends and captured-bearing spinners. The existing holiday
ornament implementation and unrelated workspace edits were preserved. Source
baseline: `3c5eb1d4b6746138a864fcace5e68f4daf91368a`, branch
`fix/jack-handbook-receipts`, with pre-existing uncommitted work.

## Geometry and integration evidence

- 49 initial focused family/page/presentation cases passed. After review, the
  spinner/presentation regression selection passed 11 cases.
- Each family passed the four shared generator gates: validated defaults, every
  preset, randomization from designs and analyzer-clean exports within budgets.
  The revised spinner passed all four gates again.
- 18 dedicated offline browser cases exercised all six families, scene/shape
  variants, fit samples and the complete/body/tiles/fit countdown outputs.
- Six browser-to-private-order round trips passed, including server validation
  and operator storage. Six provenance unit cases validate every preset and
  reject tampered versions and unknown fields.
- 13 additional browser cases passed: six draft recoveries, three flat-output
  caption cases and four assembled-preview worker failure/retry cases. These
  assert that preview failure preserves the ready print bytes and handoff.
- Three late-response browser cases pass: selecting Model while an assembly
  request is pending prevents its late reply from replacing the print view.
- The three shared test files corrected after the full run passed all 94 cases.
  Their old expectations omitted new IDs/advanced controls and did not activate
  optional writing before asserting a font-license requirement.

The full `npm test` outcome is recorded below after the final run. No build or
version operation runs concurrently with final validation. The validator now
excludes nested `.worktrees` checkouts, as it already excludes `.git` and
`node_modules`; previously it syntax-checked 13 independent worktree copies.

## Independent review and corrections

The fresh read-only reviewer requested three changes. All three were addressed:

1. Maximum-gap spinner capture previously had a 0.17 mm bed retaining lip. The
   revised geometry uses 3 mm-radius heads at Z=2.8 mm, 7.4 mm radial walls and
   2.25 mm head insertion. At the maximum 0.5 mm gap, the nominal retaining lip
   remains at least 0.4 mm through Z=0.4 mm, with at least 1.6 mm outside socket
   wall. Tests independently cover the two first-layer heights, final solid gaps,
   complete rotations and identical coupon mechanics. An actual maximum-gap
   Bambu slice contains toolpaths on both retaining sides at Z=0.2 and 0.4 mm;
   the inspection parses G0/G1 and G2/G3 arcs. This is software evidence, not a
   physical pull-out or wear test.
   A later cross-check corrected the sample's outer radius to `10 + wall`,
   retaining the same 7.4 mm shell as the full ornament. The actual exported
   sample width is 34.8 mm; unit, browser-download and fresh slicer checks cover it.
2. Applying “Three moving rings” now sets its promised 110 mm size and three
   rings while retaining the selected fit clearance. A behavior regression
   reproduces the original design-application failure.
3. Gift-box fit and countdown fit/tile outputs retain their flat geometry and
   now use the illustrative-layout caption. Only assembled outputs say
   “Assembled display.” Unit and real-browser regressions cover the distinction.

The reviewer retracted a preliminary LED roof-thickness concern after accounting
for both cone offsets. No roof change was made for that concern.

The full browser run also exposed missing definition metadata. Font-read errors
now go to the font control for all three new text generators while text-fit
errors retain their text fields. Scene/countdown focus prefixes now match actual
built part names. A regression builds the main parts and resolves their settings
sections; installed-font and real pointer-picking browser cases pass. Catalogue
tests now expect the six additional cards and their direct generator routes.

## Offline slicer evidence

Machine profile: **Bambu Lab P2S 0.4 nozzle**, process **0.20mm Standard @BBL P2S**.
Executable: Bambu Studio **02.09.01.70**;
SHA-256 `73e626fc06484a38f2b26a5e4e21a1a7d80ba2969ad3993d497bc7d21b34a129`.
No printer connection or customer models were used. App-data paths were isolated.

[Machine-readable receipts](2026-11-27-christmas-slice-evidence.json) record the
41 fixture hashes, parameters, final slice results and bearing-layer inspection.
All 41 final slices return success: **35 without warnings**, **six tree cases
with floating-region/cantilever warnings**. Tree guidance explicitly calls for
bridge/overhang review and supports where needed. The 180 mm thin village fails
the 220 mm complete-layout schema check as intended; it is not silently truncated.

The initial fixed purge-tower template position produced out-of-plate failures
on tall jobs. Automatic arrangement resolved them. Three flexi cases timed out
in a concurrent run; isolated reruns succeeded. The complete multicolor 25-day
tree cannot be automatically packed with its tower in this profile. With the
exported model unmoved, tower **X=166, Y=125 mm** slices without warnings. The
fixture report records that settings-only override and the sliced ZIP hash;
geometry remains unchanged. Exporting body and complete tiles separately is
also supported and was sliced. Other machines/settings need their own placement.

Reproduction tools: `scripts/christmas-slice-evidence.mjs`,
`scripts/christmas-slice-check.py`, `scripts/christmas-bearing-layers.py`.
CLI checks use the exported profiles and do not certify an X2D shop setup.

## Media and visual review

The actual-model Blender Cycles pipeline completed using local OPTIX rendering.
The suite has **29 local images** (six defaults and 23 variants). Final render
input hash: `0cb3b31163745f3d1f17b612973a65e8932d97cecb9d555661e4222ba9408371`.
All five media/recipe/provenance and shipped-gallery tests passed after the final
rerender, including the corrected bearing sample and definition metadata.

`npm run screenshots` completed with **288 captures** and
`screenshots/preview-board.png`. Each new family has desktop and 390 px views in
both themes. Ten supplemental captures cover assemblies, all fit samples,
countdown tiles and a failed assembly preview. The default studio contact sheet,
actual-model render sheet and supplemental views were visually inspected;
large preview-board sections are inspected as crops to retain legibility.

Print geometry stays distinct from the assembled preview. Private handoff and
download use the print result even when the display worker fails. Generator
pages/workers/fonts remain same-origin, and no provider, analytics or database
integration was added.

## Physical limits and release state

Fit, motion, strength, support removal, LED fit and stability require inspected
physical prints. Neither successful geometry checks nor slicing establishes
those properties. Print the matching fit sample before a complete fitted model.
There are no food-contact or young-child suitability claims.

No deployment, push or merge was requested or performed. The user explicitly approved including the verified shared storefront baseline, preserved ornament implementation, suite, render receipts and version updates in a local commit. Unrelated invoice/roadmap documentation and other artifacts remain outside that commit.

## Final full run

Build and validation pass with asset release `2d26a7ed8b2a0e84`: 59 HTML pages,
805 local references, 843 JavaScript files and 297 architecture-boundary checks.
All **1,673 unit/contract tests pass** using
`node --test --test-concurrency=4 tests/unit/*.test.mjs tests/contract/*.test.mjs`
(457.4 seconds). The default-concurrency `npm test` run passed validation and
1,669/1,670 cases; its remaining partner-release Python subprocess reached its
120-second timeout. The same file passed all three cases in isolation (79.0
seconds), and the complete bounded-concurrency run passed without changing the
timeout or weakening its assertions. An earlier run's three stale Christmas
integration expectations were corrected as described above.

The final `npm run audit` passes **289/289 checks**. The first full browser execution reached
all 722 cases, found 11 failures and seven conditional skips, then its Windows
terminal reporter failed while printing a Unicode traceback. A UTF-8/JUnit
recheck reproduced the 11 failures; all were addressed as described above.
The 12 affected/coupon browser cases pass across focused rechecks.

The frozen full browser rerun executed **723 cases: 715 passed, seven skipped,
one failed** (1,845.8 seconds). The remaining failure was the legacy Santa-pumpkin
handoff's default five-second wait for the request notice. That exact case passed
in isolation (12.4 seconds). Its test now uses the existing 30-second build budget
for the asynchronous handoff notice, retaining the same assertions; all three
festive preset flows passed afterward (32.1 seconds). Production code did not
change for that timing correction.

[Browser receipts](2026-11-27-christmas-browser-evidence.json) preserve both the
complete-run failure and the focused recheck. Unique-case coverage across those
runs is **716 passed, seven skipped**, rather than a claim of one zero-failure
monolithic browser execution. Six skips are optional grouping/picking capabilities
not declared by the two Gridfinity generators and vase; the seventh is a Linux
fresh-host setup contract on Windows. The browser run used UTF-8, unbuffered
per-case logging and JUnit XML, avoiding the earlier terminal reporting failure.

Final screenshots: **288 full-run captures plus ten supplemental views**, all
refreshed on the frozen build. The 24-view family contact sheet, supplemental
assemblies/samples/error sheet, and legible crops of the final preview board were
inspected. The final asset-version check remains green. Implementation, review
corrections, slicing, tests, documentation and visual checks are complete; the
approved local commit records this verified snapshot.
