# Christmas generator suite: research and proposal

Research date: 2026-11-26. Status: proposal; product selection and design review pending.

## Existing work

The current worktree already contains an untracked `holiday-ornament` definition,
builder, page, media and unit tests, registered in both generator registries.
Its eight designs include snowman, sledding, reindeer, winter tree, snowflake lace,
woodland cutout and round/square photo frames. These are existing work to preserve
and review, not newly implemented by this research. The generator documentation's
public-set list does not yet include it. There are many other dirty files and
screenshots; implementation must preserve their ownership and changes.

## Evidence and limits

These sources establish recurring categories and interest, not a verified current
cross-provider hot ranking. Counts are snapshots, rounded by providers. Do not
compare differently defined metrics or infer commercial reuse permission.

### Printables: primary page opened successfully

[2023 Holiday Decorations](https://www.printables.com/contest/416-2023-holiday-decorations)
is an older, completed contest with 2,356 entries. Its page identifies gingerbread
village, a tree fairy house and an openwork bauble as winners. The likes-sorted
entries also include snowflakes, decorative tree sets, gift bows, spiral baubles,
a mechanically locking gift-card box and deer kit cards. This supports a broad
suite spanning small gifts, assembly activities and display pieces. It does not
establish November 2026 popularity.

### Thingiverse: primary challenge evidence

[Holiday Ornament Challenge](https://www.thingiverse.com/challenges/Holidays2025)
lists 210 entries and a winners section including an articulated reindeer,
gingerbread house card kit, spiral LED tree, advent calendar, nutcracker puppets
and a star-pattern gift box. These are evidence for the proposed categories,
not a license to copy their meshes or distinctive designs. Search retrieval
exposed the winners/entries; the direct-open result was not independently usable
in this session. Metric labels were not reliably exposed, so no numeric ranking
is claimed.

### MakerWorld: discovery evidence, direct verification incomplete

Creator posts link to [Christmas Fidget Toy](https://makerworld.com/en/models/3617445-christmas-fidget-toy)
and [Christmas Bubble Pop](https://makerworld.com/en/models/3594819-bubble-pop-fidget-toy-christmas).
Both direct model opens returned HTTP 402 through the research tool. Search also
surfaced creator posts about bauble fidgets and money-surprise gift boxes.
These are discovery leads only: model popularity, mechanics and license are
unverified. No MakerWorld counts are used to choose or advertise our suite.

## Approaches

1. **Balanced suite (recommended):** six new generators covering toys, trinkets,
   gifts and display pieces, alongside the existing ornament. Strong variety;
   requires mechanical and assembly review across several families.
2. **Toy-first:** emphasize articulated characters, fidgets, puzzles and kits.
   More playful, but physical joint testing is the critical path and decorative
   or practical gifting options would arrive later.
3. **Gift-and-decor-first:** emphasize boxes, trees, village scenes and countdowns.
   Easier to offer useful personalization early, with less of the requested toy
   variety. This does not replace the toy scope unless selected by the owner.

## Recommended suite and meaningful controls

Each entry is a real geometry family; variants must change the object, not just
its color or label. IDs below are proposed and must be checked before adoption.

### 1. Holiday flexi friends (`holiday-flexi`)

Reindeer, snowman and gingerbread character starting points. Body proportions,
segment count, pose-independent decorative details and optional hanger attachment.
Original articulated joint design with a bounded clearance setting and a fit
coupon. Antlers and narrow features require minimum-section checks. Verify moving
parts stay separate, captured joints remain captured, and export preserves gaps.
Do not market as suitable for young children or claim physical fit before prints.

### 2. Spinning holiday ornament (`holiday-spinner`)

Nested star, tree and bauble silhouettes with a retained central spinner. Controls
for size, ring count, center shape, clearance, hanger and colors. Keep hanging
hardware distinct from moving clearances. Review assembled motion envelopes and
print orientation; include a coupon. No switches, magnets or purchased bearings
required by the base design. Do not turn this into a recolor of infinity-fidget.

### 3. Christmas gift box (`holiday-gift-box`)

Present, tree and stocking-inspired containers with a removable lid. Usable inner
dimensions, wall thickness, lid clearance, ribbon relief and optional name. Gift-card
insert is an explicit fit option, with card dimensions stated. Bounds checks must
cover lid and body separately and validate usable cavity volume. A puzzle-lock
variant is additional scope after the ordinary fit works, not a promised feature
to silently substitute with a decorative lid. No food-contact claims.

### 4. Winter scene kit (`winter-scene-kit`)

Slot-together reindeer/sleigh, gingerbread house and small village starting points.
Size, material thickness, slot clearance, scene elements and optional name sign.
Offer flat printable layout and clear assembly instructions; assembled preview
must be labeled when export uses a different layout. Check every slot against its
matching tab and prevent disconnected decorative islands. Sprue/card frames are
optional only if removal and remaining part strength can be demonstrated.

### 5. Christmas tree collection (`christmas-tree`)

Tiered, spiral and ribbed forms; height, spread, tier count/twist, base and topper.
These need recognizably different geometry from the existing vase generator.
Solid decorative versions are the baseline. An LED variant requires an explicit
user-selected light envelope and an open, inspectable cavity; no flame use.
Avoid claiming vase-mode compatibility unless a single-wall toolpath is verified.

### 6. Holiday countdown (`holiday-countdown`)

Freestanding tree or mantel display with interchangeable numbered tiles and a
day marker. Controls for footprint, days (12/24/25), tile size, title and colors.
All numbered parts must be included in export, with print-bed layout limits and
assembly guidance. A full drawer-based advent cabinet is a separate larger
variant, not implied by the initial tile mechanism. Verify tile fit and display
stability through physical samples before making fit claims.

## Implementation contract and review gates

Use existing schema-driven forms, Manifold worker builders and multicolor 3MF/STL
exports. Original house geometry only; reference models inform categories, never
become copied meshes or remotely fetched dependencies. Keep at most five colors.
All generator, worker and font requests remain same-origin; no new external
requests on `/customize/*`. Preserve private handoff, server revalidation, draft
recovery and sensitive-field exclusions.

For every generator, follow `docs/GENERATORS.md`'s complete adding-a-generator
checklist: definition, builder, both registries, studio page, sitemap, rights,
screenshots, schema/geometry/error/leak tests and offline browser matrix. Cover
defaults, bounds, variants and interacting controls, not only a default mesh.
Check connected components, minimum sections, intended clearances, bed layout,
separate moving parts and multicolor export accounting as applicable.

After customizer edits run `npm run customizer:build && npm run assets:version`.
Run `npm test`, `npm run screenshots`, inspect `screenshots/preview-board.png`
and individual new generator views at desktop and 390 px in both themes. Review
keyboard, reduced-motion, error/retry and download-to-private-order flows.
Use real slicer checks for mechanical samples and overhang-prone shapes; physical
fit and motion remain explicitly unverified until actual prints are inspected.
Review implementation independently before declaring the suite finished.

## Outstanding decisions and next action

The owner approved the balanced suite on 2026-11-27.
The recommendation preserves all six families rather than reducing the objective
to more ornament presets. A concrete balanced-suite draft now records parameter
ranges, mechanical contracts, print layouts and acceptance criteria in
[the design spec](../specs/2026-11-26-christmas-generator-suite-design.md).
The design is approved; the next artifact is the implementation plan. No production
code, builds or tests were changed by this research/design work.
