# Parametric generators (Customize)

The guided studio keeps editing available during model generation. A preview status card
distinguishes the first build, updates (with the previous view dimmed and explicitly labeled),
and preview preparation after the print file is ready. An eight-second wait adds a longer-build
explanation without inventing percentages. Request/download actions follow model readiness;
realistic-preview preparation does not block a ready print file. The preview exposes `aria-busy`,
with a separate polite live region so pending updates can be announced. Reduced motion stops
the spinner. Errors clear the busy state and preserve the existing validation/retry actions.

Route shield outlines and color fields use chord-weighted cubic Hermite
curves sampled at 0.25 template units. Explicit shoulder corners, center points,
straight dividers and the bottom tab are preserved. The same contours feed
the preview and printable solids, including 3MF and STL downloads.

Route shield defaults to the self-hosted OFL Overpass Black highway face. `top_text`
accepts explicit newlines (72 characters total); rows share one size and fit the upper field.
`lower_heading` is optional (32 characters) and uses the lower text font, size and offset
controls. It reserves a smaller band above the route number only when present; a blank
heading leaves the number centered at its full automatic size. A heading without a number
centers in the lower field. Overlapping or out-of-field text fails with a readable field error.
Existing links with an explicit font retain their chosen face.

Route text printability warnings inspect final fitted outlines: a morphological opening with
a 0.4 mm diameter warns when more than 5% of a text region's area cannot be retained.
This catches small strokes and islands after model/text scaling, including multiline text,
the optional heading and back text. It is an advisory heuristic for a typical 0.4 mm nozzle,
not a slicing guarantee or a measurement of every minimum gap; customers should check the
slicer and can increase size, shorten text or choose a heavier font. QR cell checks remain
independent and enforce their existing minimum.

Product galleries and pinned starting configurations are described in
[PRODUCT-CATALOGUE.md](PRODUCT-CATALOGUE.md). The generator bundles public
revision snapshots, loads an explicit product before any ordinary saved draft,
and preserves that draft under its original storage key. Operator promotion
rebuilds safe public settings; it never renders a submitted private model.

A **generator** is a small plugin that turns a handful of validated parameters into a printable,
multi-color 3MF, entirely in the customer's browser. The Customize section (`/customize/`) lists
the public generators; each has a page (`/customize/g/<id>/`) with a schema-driven form, a 2D/3D
preview, local planning facts, and **Continue to request**, which hands the built model to the
ordinary print request on `/order.html`. The server never builds geometry; it re-validates the
parameters as provenance. The uploaded 3MF is the object that is estimated and printed.

Public set: `route-shield`, `wifi-tag`, `rating-card`, `name-plate`, `pumpkin`, `display-sign`, `gridfinity-base`, `gridfinity-bin`, `infinity-fidget`, `vase`, `skull-keychain`, `skeleton-figure`, `holiday-ornament`, `holiday-gift-box`, `winter-scene-kit`, `christmas-tree`, `holiday-countdown`, `holiday-flexi`, `holiday-spinner`.

**Skull keychain and Skeleton figure** generate their geometry locally from equations.
Reference measurements inform proportions, but no STL vertices, sampled heights or baked
head surface are shipped. The skull uses a variable superelliptic outline, recessed eyes
with raised socket rims and three nose openings, a swept-up grin and rounded generated
tooth crowns. Chin fullness, socket
depth and tooth count change anatomy rather than scaling a reference mesh. Dark face
inlays follow the entire generated eye/nose cavities; there is no painted mouth stripe.

The keychain has a closed flat back and selectable forehead hole, external loop or no
attachment. The figure adds a curved narrow-waisted jacket, raised lapels, conformal
shirt/pinstripe inlays, smoothly shaped sleeves and trousers, four curled fingers and a
thumb on each hand, flat cuffs and rounded shoes. Elbow and knee bend controls change
the bed-plane pose without changing the configured bone segment lengths. These are
sculpted bends, not extra moving joints. Narrower elbows/knees, shallow fabric folds,
and flush pinstripes follow the curved limb surfaces; hands align with the forearms.
Knee bends redistribute the thigh/shin angles according to their lengths, keeping the
overall hip-to-ankle stance narrow rather than splaying the feet. A raised collar,
broader lapels, split side tails and tapered, relief-shaped bow rays carry the reference's
silhouette without importing its surface. The five digits have a distinct palm, rounded
knuckles and staggered finger lengths rather than a set of closed-looking loops.
Bow thickness sets the ray base thickness; the separate knot adds up to 0.6 mm of relief.
An attached knot rises over the jacket while the outer rays stay near the bed.
Jacket depth and limb depth are independent. The fused neck is ivory with the
skull in multicolor exports. Disabling multicolor preserves the complete solid jacket.

Fused figures print on their backs. The optional paired coat tails can be shortened or removed;
the branched bow can be attached, exported separately for gluing, or omitted. Screw-on
heads use a matching helical neck stud normal to the bed and a blind socket in the
separately laid-out skull. The threaded fit coupon checks per-side radial clearance.
The flexi assembly uses six rigid pieces connected by five pairs of closed interlocked
loops at the neck, shoulders and hips: **not TPU or bending flexures**. Its bow must be
separate or omitted so it cannot bridge the moving neck. Its shoulder anchors spread
farther apart when needed to keep large hands and sharply bent elbows clear of the legs.
The compact loops use round tube sections and tapered, rounded attachment stems rather
than broad slab connectors. Hip anchors widen only when needed to keep broad shoes
or thick trousers apart. Joint loop wall sets the tube thickness; the selected
clearance is retained between the interlocked loops. The coupon uses the same joints as
the figure. Fused and screw-on assemblies are unchanged by these flexi joint dimensions.
Export the joint coupon first.
These are print layouts, not evidence of physical strength or support-free fit. Fingers
and bow branches remain delicate; verify bridging, elephant foot, joint movement and
thread fit with real prints before committing to the full figure.

The **algorithmic vase** has an editable shape-preserving spline profile, ten original presets,
polygon sides, twist, lobes, seeded organic displacement, and smooth/ripple/dune/scale/cell/zigzag/
bounded multiscale surfaces. The profile supports 3–12 normalized points with pointer dragging and
labeled numeric controls; drafts, 3MF metadata, and server validation retain the same structured
data. Profile heights start at 0 and end at 1, remain ordered at least 0.02 apart, and radii range
from 0.05 to 1. The complete deformed envelope is scaled to the chosen maximum diameter. Base and mouth outside-diameter controls use the shared envelope sampler to update profile endpoints and announce achievable ranges; these are centered outside envelopes, not hollow openings or polygon flat spans.

Choose **Solid · slicer vase mode** for a closed positive volume: enable spiral/vase mode, no top
layers/infill, and appropriate bottom layers in the slicer. Its planning volume and weight describe
the solid input, not the final spiral print. **Hollow · modeled walls** has an open mouth, a closed
base, and a geometric minimum wall thickness; print it normally. Conservative morphological erosion
can make actual walls thicker than the selected minimum. Complex hollow builds can take several
seconds; excessive detail and collapsed/narrow cavities are rejected with corrective instructions.
Inspect actual sliced layers for overhangs and relief. Physical print quality and water retention
are not certified. Deploy the API's shared vase-v1 registry before the storefront.

Vase opts into interrupting superseded worker computations (`interruptBuilds: true`) and initially
collapses the design gallery (`openDesigns: false`) to prioritize profile editing. Field definitions
may use `randomizeWhen(params)` to preserve costly hollow surface settings while Randomize changes
proportions, facets, and color; construction and profile points remain explicit customer choices.
Implementation, measured budgets, and release evidence: [Vase studio](VASE.md).

Infinity fidget provides cube, rectangular, spherical and infinity-triangle bodies, actual engraved textures, per-block writing and colors, and locally traced artwork. Its captured conical bearings and eight-link layout adapt Jan Pieper's MIT source; the complete notice is shipped locally and included in 3MF provenance. The triangle uses alternating diagonal corner cuts and offset, narrower bearings measured from the user's permissioned source. Adjustable gaps reserve the maximum coupled corner sweep, not only the first fold. Five unique material colors are supported across blocks, links and marks. STL retains geometry and attribution but has no material colors.

Choose **Bearing fit sample** before printing the complete mechanism. Only the selected model is downloaded or handed off. Samples use the selected production bearing dimensions and clearance. Use 0.2 mm layers, Arachne walls and automatic supports off. The complete assembly contains intentional breakaway side strips, top posts and four tiny bearing-tip stalks; remove/free them after cooling. Do not turn built-in supports off for production printing. All configured shapes have supported layer starts, analyzer-clean exports, a sampled closed folding sequence and successful Bambu slicing fixtures. Physical bearing fit, release force and durability remain unverified; print a sample with the actual printer/material settings. Small moving parts are unsuitable for young children. Reference measurements and limitations: [fidget evidence](design-concepts/infinity-fidget-reference-evidence.md).

Gridfinity uses a 42 mm grid, 7 mm bin height units and the MIT Gridfinity/Rebuilt mating profile
(notices in `customizer/static/licenses/gridfinity.txt`). Baseplates offer standard magnetless,
less-material magnetless, solid magnetic and magnetic light construction, with 1–6 rows and columns. Bins offer
1.2–2.4 mm walls, dividers, paper-label shelves, optional stacking lips and optional 6 × 2 mm
glue-in magnets. Advanced controls allow 6–6.4 mm pocket diameters and 2–2.4 mm depths.
Print upright without supports; magnet pocket roofs require bridges up to 6.4 mm. Multi-cell
floors bridge the small gaps between rounded feet. The stacking lip ends in a printable 0.4 mm
land, 4 mm above the nominal rim. See [geometry and slicing evidence](GRIDFINITY-PRINTABILITY.md).
Physical fit has not been certified: print a single-cell fit sample before a full grid.

**Magnetic light baseplates** use open cells and rounded corner magnet tabs inspired by
[RIP_Plo-Koon's Magnet Light Baseplate](https://www.printables.com/model/250550-gridfinity-magnet-light-baseplate).
Four upward-open pockets per cell sit on the standard 26 mm magnet spacing. Small optional
through-holes under the pockets allow removal or screw fastening; turn them off for closed
glue pockets. These pockets print open from above and have no bridge roof. Check screw head
clearance and magnet polarity before assembly. The other magnetic construction retains its
original downward-open pockets and solid subfloor.

Choose **Magnetic light**, **Magnetic fit sample**, or **Tight magnet sample** in the design gallery.
Advanced controls change the actual geometry: base thickness below the sockets (2.4–5 mm),
cell opening (30–39.6 mm before the corner tabs), tab walls (0.8–2 mm), magnet pocket diameter
(5.8–6.6 mm in 0.01 mm steps), pocket depth (2–2.4 mm), and through-hole diameter (2.8–3.6 mm).
The total height is the base thickness plus the fixed 4.75 mm mating profile; grid pitch and
magnet centers do not scale. Default 6.5 mm pockets provide glue clearance for nominal
6 × 2 mm magnets; 6.09 mm is a tight-fit starting point, not a guaranteed press fit. At least
0.4 mm remains beneath each pocket (around any through-hole), and outer rails remain at least
1.2 mm wide. Committed form edits clamp depth/thickness to preserve that floor; direct invalid
server submissions are rejected. Larger openings and thinner tabs reduce stiffness. These are
independent configurable geometry inspired by the reference's appearance, not a measured CAD
replica or a certified physical fit. All controls remain local, saved in the draft and revalidated
as provenance on private request hand-off.
The widest openings create a short bridging ledge (at most 1.9 mm) beneath the mating rails;
tune bridging and cooling on a sample before printing a full baseplate.

**Vase is two print operations.** Select and download the shell and adapter separately with
matching rows/columns. The shell is a solid positive volume for the slicer to hollow in spiral
mode (0.4 mm nozzle, 0.45 mm line width, 0.2 mm layers, six bottom layers, no top/infill).
The local planning figures describe the solid shell input, not its final spiral material use;
the page warns that the actual print estimate needs confirmation. The adapter has conventional
feet and a flat glue land and must be printed normally. Glue the
flat faces together after printing, aligning their outside edges. Only the selected component
is downloaded or handed off to a print request; order the other component separately. Shell
and adapter have distinct filenames and saved parameter provenance. Never apply spiral mode
to an adapter or to a combined shell/adapter job. Verify the actual sliced toolpath before printing.

The future pixel occupancy editor is not part of this release. Research and numeric decisions:
[`2026-11-05-gridfinity-design.md`](superpowers/specs/2026-11-05-gridfinity-design.md).

All public generators have local representative images on the home shop and Customize catalog, without
building a model. See [Product browsing images](PRODUCT-IMAGES.md) for media assignments,
illustration provenance, generation prompts and the catalog update checks.

This document describes the contract **as implemented**. Where the design spec
([2026-10-02-parametric-generators-design.md](superpowers/specs/2026-10-02-parametric-generators-design.md))
differs, this document and the code win (see [Differences from the design spec](#differences-from-the-design-spec)).

## Where the code lives

### Realistic preview

Every generator offers **Model / Realistic preview**. Model retains front/back/3D editing,
part picking and the optional print bed. Realistic preview shows the configured product in
perspective on a procedural tabletop, with local studio lighting, smooth curved surfaces and
shadows. It is illustrative: actual filament colors, layer lines and finish vary. It uses
the customer's geometry and colors, not catalog images or a remote AI service.
Orbit and zoom remain available; flat views and print-bed controls are reserved for Model.
On narrow screens, entering the realistic view temporarily collapses Settings/Facts and
returning to Model restores their previous state. Settings can still be opened while previewing.

Most products reuse their built mesh. Pumpkin and display sign lazily request geometry-only
presentation builds in a separate local worker: lids, stems and glue-in pieces are assembled,
signs stand in their holders, and pumpkin face supports are removed. The print builder still
exports the original supported geometry and bed layout. Presentation results contain only
`parts`, never 3MF bytes, parameters, filenames, metadata or a hand-off record. The UI stores
them only in memory. `buildPresentationModel` sets the trusted builder context flag
`presentation: true`; it does not modify generator parameters or versioned provenance.

Edits invalidate the old presentation immediately. Pending/invalid/failed views hide stale
geometry; failed presentation builds offer **Retry preview** without disabling a valid print
download or request. Switching modes restores the original print meshes. No preview-specific
external requests, assets, logs or persistence are added; the existing sensitive-field and
same-origin/offline constraints apply unchanged. WebGL failure retains the existing model
build/download/request fallback. Studio frames render on demand and respect reduced motion.

Implementation: `customizer/framework/{presentation-controls,studio,viewer3d,app}.js`, the
geometry-only branch of `worker-core.js`/`model.js`, and presentation placements in the pumpkin
and display-sign builders. Tests: `tests/unit/customize-presentation.test.mjs` and the realistic
preview cases in `tests/e2e/test_customize.py`.

### Pumpkin face printability (generator version 3)

Cut-through faces default to **Optimize cutouts for printing**. Original decorative outlines
remain intact, including round eyes, smile arches, teeth, heart/star concavities and the sunglasses
connector. The adaptation adds material inside openings rather than convexifying or clipping
features into triangles. It works on the combined outline so overlapping features cannot remove
a support that another feature needs. Inlay and engraved geometry retain their original outlines;
vase mode ignores faces entirely.

The design uses a conservative 10 mm bridge span heuristic. Wider openings with shallow roofs
get narrow vertical supports that divide their spans; downward hanging tips and enclosed material
islands also get supports. Support bodies are 1.2 mm wide and taper to a 0.45 mm contact at the
roof, intended to break away after printing. They are part of the shell mesh, visible in both the
preview and downloaded file. Remove them through the face openings after printing. These contact
sizes are design defaults, not physically certified break-away behavior; material, nozzle size,
layer height, cooling and the curved wall affect both printing and removal. Check the slicer
preview and removal access. Turning optimization off exports the unadapted original outline.

Short curved shallow roofs retain their curves. A shallow curve is not automatically a two-ended
flat bridge: these connected overhangs may still require removable slicer supports. Warnings say
so rather than claiming all face roofs are supported. The planar heuristic checks shallow roof
runs, downward hanging tips and enclosed material islands. Independent upright slab tests reject
floating details and flat bridge closures over 10 mm; they do not certify curved cantilevers or
the curved shell. Existing tree supports are enabled from the build plate for hollow shells and
bowls; these may not reach face roofs, and some supports may need to start on the model. Check
  removal access. Version 10 rejects sealed hollow parametric shells without an
  active face cutout or lattice opening; supports inside an inaccessible cavity
  cannot be removed. Accepted sealed shells allow supports to start on the inner
  floor. Bowl and lid orientation is unchanged.

Empty glue-in pockets warn separately because their loose pieces print beside the pumpkin and
cannot support the pocket roofs. Engraving warns about the short cantilever across recess depth;
filled multicolor inlays do not get the empty-pocket warning. Cheeks are included in recess checks
and omitted from cutouts. Generator versions 1 and 2 remain accepted as historical provenance;
version 1 defaults its missing optimization flag to false. Version 2 described the former peaked
roof adaptation; version 3 records the bridge-first behavior. Uploaded model bytes remain the
authoritative geometry for historical requests; provenance is not a promise of identical rebuilds.

Deploy the API's shared generator registry before publishing the version 3 storefront.
An API still running version 2 rejects a version 3 hand-off as stale. The updated API continues
accepting versions 1 and 2. Rollback the storefront first if reverting the API registry.

For a side-by-side review of all 16 actual preset outlines, run
`python scripts/render_pumpkin_faces.py`. It writes
`screenshots/pumpkin-bridge-faces.png`, highlighting added support material in coral.

| Path | Role | Runs in |
|---|---|---|
| `public/assets/js/customize/registry.js` | `GENERATORS` (id → definition), `getGenerator`, `listPublicGenerators` | browser, worker, server |
| `public/assets/js/customize/generators/<id>.js` | The generator **definition**: schema, rules, presets, rights, hooks | browser, worker, server |
| `public/assets/js/customize/schema.js` | `validateParams`, `clampParams`, `redactSensitive`, `sensitiveKeys` | browser, worker, server |
| `public/assets/js/customize/{color,fonts,wifi}.js` | Shared isomorphic helpers (contrast, curated font list, WIFI: payload) | browser, worker, server |
| `public/assets/js/customize/pumpkin-shape.js` | The pumpkin's pure shape math (profile, lobes, texture, mesh arrays, base/opening/split planes, tealight fit); the definition's rules and the builder both use it | browser, worker, server |
| `customizer/generators/index.js` | `loadBuilder` (id → dynamic `import()` of the builder) | worker |
| `customizer/generators/<id>/build.js` | The generator **builder**: params → solids (Manifold) | worker only |
| `customizer/framework/` | Engine loader, text/QR/shapes/icons/image tracing, 3MF writer, `buildModel`, worker + client, form, page app, catalog, hand-off writer | browser / worker |
| `customizer/framework/{app,form,windows,viewer3d,sections,motion,ui-state}.js`, `customizer/styles.css` | The page UI: the studio layout, tool windows, section grouping, part picking, transitions (see [Page layout](#page-layout-the-studio)) | browser |
| `customizer/g/<id>/index.html` | The generator page (Vite entry) | — |
| `customizer/static/fonts/` | Self-hosted OFL fonts, licenses, `SHA256SUMS`, `fonts.css` | served at `/customize/fonts/` |
| `public/assets/js/order/customize-handoff.js` | Order-page reader of the hand-off record | browser |
| `lib/customization/domain.js` | `normalizeCustomization` (server re-validation) | server |
| `operator/assets/customization-detail.js` | Operator work-detail "Customizer" section | operator PWA |

The definition is isomorphic: it must import nothing browser-only, because `lib/validation.js`
imports it through the registry (the Vercel function bundle includes `public/assets/js/**`).
Geometry code never ships to the server.

### Reference pumpkin and festive hats (version 7)

The pumpkin now defaults to the supplied original happy pumpkin and a curled witch hat.
Santa and baseball presets use the same exact 45.9473 × 45.9884 × 29.9548 mm body and
unchanged round Ø4 mm socket. Select **Parametric** to restore the original editable
shape/face/surface generator; existing designs and version 1–3 provenance retain that mode.
Reference mode hides controls it does not consume rather than pretending to resize the original.

The original is the user-supplied `PumpkinHappyEyesstl.stl` (SHA-256
`8bf2485d6549eb3fdfaca9ac3ecf6e6911a4b961474a4787dfc13a6a3c7cd991`). The import script
`python scripts/import-pumpkin-reference.py <path>` requires development-only Python trimesh;
it keeps all original main-shell coordinates and removes 98 microscopic disconnected debris
triangles. The exact shell and its crown envelope are compressed into worker-only
`customizer/generators/pumpkin/reference-data.js`; runtime decoding uses the existing fflate
dependency, with no new requests, external resources or uploaded source parameters.

Hat style builders live in `customizer/generators/pumpkin/toppers/`, registered through
`TOPPER_BUILDERS`. Each returns a connected detailed solid in assembled reference coordinates.
Version 9 keeps witch/Santa outer bases at assembled Z=28 mm. The cap base is
a level plane measured from the actual pumpkin: its default 36 mm crown sits
at about Z=25.92 mm, deepening the mould while retaining an uncut 2 mm outer land.
Each cap diameter (30-40 mm) derives its own safe level from the highest shoulder
outside that land, with 0.05 mm safety above the 0.2 mm mould clearance. The filled
reference crown and shell cut only an internal recess with 0.2 mm vertical clearance;
a continuous outer rim remains intact. Upper details retain version 7 heights, 3 mm
below the raw sculpt. The cap visor and crown share the same flat base.
The exact body and 4 mm socket remain unchanged. Do not center the reference on its bounding
box: its socket axis is X=Y=0 and the shell is slightly asymmetric.

The download offers both parts, hat only, or pumpkin only. Printable color volumes partition
the hat into its main surface and contrasting trim; the trim mask follows the same level-base height map.
The download lays parts out on the bed; Realistic preview assembles them. Local facts describe
the download layout, not the assembled height. The reference pumpkin exports unchanged, without
added supports. All three hats have recessed internal moulds and offer removable support
geometry beneath their seats, brims and hanging details, including Santa's pompom.
Automatic tree supports remain enabled as a fallback for hat overhangs even with these
posts included. Supports may start on the model; inspect and remove them after printing.
Pumpkin-only exports omit hat supports.
The baseball cap retains a separate upright mounting pin and a 4 mm blind bore; insert the pin
into the cap and original pumpkin socket, gluing the cap end if needed.
Inspect bridges and overhangs in the layer preview. Use 0.16 mm layers to preserve raised detail.
Physical fit, bridge quality and support removal still require printed samples. Use LED lights only.

Version 7 replaces level lower edges with pumpkin-specific contoured seats and restores
support generation for the curved cap. Version 6 introduced the separate cap pin and a flat
cap base; the flat cut is superseded by the contoured fit.

Version 5 broadens the cap crown to 36 mm, anchors both bill roots within its surface, and
uses smaller stitching and low-profile vents. Version 4 provenance retains the original
30 mm crown and omitted support geometry; its round mount and reference shell are unchanged.

For a new style, add its builder and registry/schema/design entries, test connected geometry,
body collision, peg clearance, analyzer-clean color/export combinations and offline hand-off,
then render front/side/underside views for visual review. Keep the reference checksum, bounds
and socket tests unchanged.

## Definition

`public/assets/js/customize/generators/<id>.js` default-exports a plain object:

| Field | Required | Meaning |
|---|---|---|
| `id` | yes | URL-safe id; the registry key, page folder, `loadBuilder` key and draft key (`3dp-customize:<id>:v<version>`). |
| `version` | yes | Positive integer. A request pins the version that produced its model; the server accepts `1..version`. Bump it when a parameter's meaning changes. |
| `versionDefaults` | no | Trusted defaults keyed by historical generator version, applied by the server only to missing provenance fields before ordinary schema validation. The pumpkin uses version 1 → `optimize_cutouts: false`; new version 2 models default to true. |
| `title`, `blurb` | yes | Catalog card text; `title` also prefills the order's project title (`"Custom <title>"`). |
| `category` | yes | Catalog label key (`badges`, `tags`, `cards`, `plates`; anything else is title-cased). |
| `origin` | yes | Where the design comes from (`"house"`, or the commission it derives from). |
| `rights` | yes | `{ publishable: boolean, note: string }`. Only `publishable: true` generators appear in the catalog and sitemap (see [Provenance and rights](#provenance-and-rights)). |
| `schema` | yes | Parameter fields (next section). |
| `rules(params)` | no | Cross-field rules; returns `{ limits, errors, fieldErrors }`. |
| `presets` | no | Named partial parameter sets, **data only** (the all-generators test builds every preset). The page offers `designs`, below. |
| `designs`, `defaultDesign` | no | Ready-made starting points shown in the page's "Start from a design" gallery: `[{ id, label, blurb, group?, params }]`, `params` a partial parameter set over the schema defaults (never a sensitive key). `defaultDesign` names the one equal to the defaults (marked "default"). See *Designs and Randomize*. |
| `preserveDesignFields` | no | Schema keys whose current values survive choosing a built-in design. Published shop products still apply their exact configuration. |
| `errorField(message)` | no | Maps a build (geometry) error message to the schema key it belongs next to, or `null` for the Settings summary. An unkeyed error keeps **Try again** visible. |
| `onParamChange(key, params)` | no | Runs only for a committed edit of `key`; returns values derived from it (e.g. a format's own defaults), or `null`/`{}`. |
| `image` | no | `{ when: { <field>: <value> }, threshold: <int field>, invert: <bool field> }` — while `when` holds, the page shows a local image picker under that field and traces the image (rating card). |
| `font` | no | The shared font spec `FONT_SPEC` (`public/assets/js/customize/fonts.js`): `{ key: "font", custom: "custom", system: "system", ack: "font_license_ack", curated: true }`. Every generator that prints text sets it; see *Fonts*. |
| `publicParams(params)` | no | Last-chance filter for the parameters written into 3MF metadata (applied after redaction). No launch generator uses it. |
| `slicerSettings` (returned by `build`) | no | `{ key: value }` slicer options written into the 3MF's `project_settings.config`; only keys the template already has (an unknown key throws). The pumpkin turns on build-plate tree supports for hollow types and `spiral_mode` for a vase. |
| `initialView`, `viewLabels` | no | `initialView: "3d"` opens the page in the 3D view; `viewLabels: { front: "Top", back: "Bottom" }` renames the flat views (a round object is not a "front"). The pumpkin uses both. |
| `sections` | no | `{ sectionKey: "Label", … }`, **ordered**: the model regions the Settings panel can group by (see [Sections and focus](#sections-and-focus)). |
| `focus` | no | `[{ part: "<solid name or prefix>", section: "<sectionKey>" }, …]`: which built solid belongs to which section, so the preview can be hovered and clicked. |

### Schema fields

`schema` maps a key to a field definition. Common options: `type`, `default` (required), `label`,
`help` (replaces the generated help text; for a number it is shown under the slider, e.g.
"0 = automatic / centered"), `group` (the **category** fieldset: `text`, `size`, `layout`, `back`,
`colors`, `font`, or any word, title-cased), `section` (the **model region** the field belongs
to, a key of `sections`) and `visibleWhen`.

| `type` | Options | Validation (`validateParams`) | Control |
|---|---|---|---|
| `number` | `min`, `max`, `step`, `unit` | finite, within `[min, max]`, on the step grid counted from `min` | slider + number box |
| `int` | same | as `number`, plus whole | slider + number box |
| `enum` | `options: [{ value, label, face?, group? }]`, `picker: "font"` | value is one of the options | `<select>`; `picker: "font"` renders the font picker (each option drawn in its own face; an option's `group` is a category heading, see [Fonts](#fonts)) |
| `bool` | — | boolean | checkbox |
| `color` | — | `#rrggbb` (stored lower-case) | color input |
| `text` | `max`, `optional`, `multiline`, `preserveWhitespace`, `sensitive` | string; no control characters (newlines allowed only when `multiline`; CRLF is normalized); at most `max` visible characters (zero-width characters are not counted; raw length is capped at `4 × max`); trimmed unless `preserveWhitespace`; whitespace alone never satisfies a required (non-`optional`) field | text box; `multiline` → textarea; `sensitive` → masked single-line box (never a textarea) with a fixed privacy note |

A field may also set `advanced: true`. When any field does, the Settings window offers **Simple | Advanced**
(`#cz-level`, remembered as `level` in the per-user UI state; the default is Simple): Simple hides the
advanced controls. A hidden advanced field keeps its value, is still validated and built and is still
sent, exactly like `visibleWhen`. A rule error that belongs to a hidden advanced field cannot point at
its control, so the summary lists the message with a **Show advanced settings** button. A generator
with no advanced field shows no switch (the other four are unchanged); pick the simple controls so a
first-time visitor can finish with them alone (the pumpkin has 14 of 49).

`visibleWhen` hides a control (and the page ignores it) unless it holds: an object
`{ key: value }` or `{ key: [values…] }` (all entries must match), or a function
`params => boolean`. Visibility is presentation only; hidden fields are still validated and sent.

`validateParams(generator, input, { skipSensitive })` returns `{ ok, errors, value, fieldErrors }`.
Unknown keys and arrays are rejected; missing keys take their defaults. `rules()` runs only when
every field is individually valid. With `skipSensitive` (the server), sensitive fields are not
validated and become `"[redacted]"`.

`clampParams(generator, params, changedKey)` is what the form applies on a committed edit: it runs
`onParamChange`, snaps the changed number to its own field range and step, then makes every other
number yield to the `limits` that `rules()` computes from the updated values ("the moved parameter
wins"). Without `changedKey` every number is clamped to the current limits.

### Sections and focus

`group` stays the **category** (text, size, colors…). `section` names the **region of the model** a
field changes, so the colors, fonts and sizes of one region sit together. All of it is optional
and isomorphic (plain data, no browser imports); a generator without it keeps the Category
grouping and no hover/click linking.

```js
export default {
  sections: { top: "Upper text", lower: "Lower text", back: "Back", qr: "QR code" }, // ORDERED: panel order
  focus: [                       // built solid name (or name prefix) -> section
    { part: "Upper text", section: "top" },
    { part: "Lower text", section: "lower" },
    { part: "Back", section: "back" }
  ],
  schema: {
    top_text: { type: "text", label: "Upper text", group: "text", section: "top", /* … */ },
    top_color: { type: "color", label: "Upper text color", group: "colors", section: "top", /* … */ },
    width_mm: { type: "number", label: "Width", group: "size", /* no section: "General" */ }
  }
};
```

- `sections` is an ordered object `{ key: "Label" }`. Keys that no field or `focus` entry uses are
  dropped; a key used by a field or `focus` but not declared gets a title-cased label.
  Fields without `section` go to **General**, placed last unless `sections` has a `general` key
  (then it sits where you put it). The Section grouping is offered only when at least one field
  has a `section`.
- `focus[].part` is matched against the `name` of each solid the builder returns (the `name` in
  `build()`'s `solids`, also the part name in the 3MF). An exact name wins; otherwise the longest
  prefix wins; ties go to the first entry. Several solids may map to one section, and a section
  may have settings but no part (or the reverse: a part with no settings just gets the tooltip).
- Pure helpers (unit-tested, `customizer/framework/sections.js`): `sectionList`, `sectionLabel`,
  `fieldSection`, `hasSections`, `partSection`, `partsOfSection`; `groupFields(generator, mode)`
  in `form.js` returns the groups for `"section"` or `"category"`. Both modes list the same fields.

### `rules(params)`

Return `{ limits, errors, fieldErrors }`, all optional:

- `limits`: `{ key: [min, max] }` — rule-derived ranges for numeric fields; the form also uses them
  as the control's `min`/`max`.
- `errors`: messages for the Settings summary (a rule error blocks the build and Continue).
- `fieldErrors`: `{ key: message }` — shown under that control (`aria-invalid`,
  `aria-describedby`); unknown keys are ignored.

`rules` receives the working object and may **normalize** it in place (the Wi-Fi tag forces
`show_text = false` for keychains); the same code runs in the browser, the build and on the
server, so all three agree. Keep messages free of parameter values that could be sensitive.

## Builder

`customizer/generators/<id>/build.js` default-exports
`async build(params, ctx) → { solids, warnings?, title?, filenameBase? }`:

- `params`: the validated value from `validateParams` (sensitive fields included — the builder is
  the only place a secret is used, e.g. encoded into QR geometry).
- `ctx = { wasm, font, imageContours }`: the initialised Manifold module (`wasm.Manifold`,
  `wasm.CrossSection`), an opentype.js `Font` or `null` (built-in block font), and a traced
  customer image as plain `[[x, y], …]` contours or `null`.
- `solids`: `[{ name, color, solid }]` where `solid` is a Manifold. Parts that share a color print
  in the same filament; **at most 5 distinct colors** (`buildModel` throws `too-many-colors`).
- `warnings`: plain-language strings shown under the facts (never containing sensitive values).
- `title`, `filenameBase`: 3MF title and download name (`safeName` keeps `[A-Za-z0-9_-]`, 40 chars).
  Never derive them from a sensitive field.

Throw an `Error` with a customer-readable message for geometry that cannot be made (text that
does not fit, a QR code too dense for the tag, disconnected letters); `errorField` decides where it
is shown. Do not throw raw library errors.

`buildModel(generator, params, ctx)` (`customizer/framework/model.js`) calls `build`, validates
colors, moves the model onto the plate corner, removes zero-area triangles (Manifold `simplify`
with a 1e-6 mm tolerance; otherwise the site's analyzer would warn "the mesh may need repair".
Surfaces may move by up to that tolerance: measured over every default and preset, the relative
volume change is at most 2e-7 and bounds shift at most 1e-6 mm), writes the
Bambu-compatible 3MF with `three-mf.js`, and **frees every solid it was given**, on success and on
error. It returns `{ data, parts, warnings, filename, metrics: { part_count, unique_colors, triangles } }`.

### Manifold rules (R11)

- Never write `new CrossSection([])`: it throws in manifold-3d 3.5.4. Use `CrossSection.union([])`
  for an empty cross-section.
- WASM objects are not garbage-collected. Collect every temporary and delete it in a `finally`
  (the pattern in `customizer/generators/route-shield/build.js`); only the returned solids may stay
  alive, and nothing may stay alive after a throw.
- Prove it with the leak guard: `trackLiveObjects(wasm)` in `tests/support/manifold-live.mjs`
  instruments `Manifold`/`CrossSection` and returns `{ live, ctxWasm, restore }`. Build with
  `ctx.wasm = ctxWasm`, then assert `live.size === solids.length` (and `0` after a failed build).
  `new Manifold`, `decompose()` results and getters are not visible to the wrapper.

### Worker and queue

Builds run in a module Web Worker (`customizer/framework/worker.js`): it loads the engine once
(the hashed `.wasm` URL from Vite), the builder through `loadBuilder`, and a font through
`loadFont`, then posts the 3MF bytes back (transferred). `worker-client.js` keeps **one request in
flight and at most one queued**: a newer edit supersedes older ones (their promises reject with
`SupersededError` and are ignored), so rapid edits cost at most one extra build. A build that takes
more than 30 s, or a worker crash, terminates and recreates the worker and shows **Try again**
(retryable). Font bytes and image contours are cloned only for the request that actually runs.

Failures are classified (`worker-core.js`, `build-status.js`). If the builder itself does not
load (the Manifold WASM, the generator's builder module, or a curated font from `/customize/fonts/`
fails to fetch or parse), the worker answers `{ retryable: true, code: "load-failed" }`, and the
client replaces the worker, because a failed module import can stay cached inside it. A worker
that does not start or that crashes gives `code: "worker-failed"`. In both cases the page says
"We couldn't load the model builder. Check your connection and try again." with **Try again**,
and the Settings panel shows no error. A timeout (`code: "timeout"`) keeps its own message.
Everything else (geometry, rule, or the customer's own unreadable font file) is a build error:
the message goes next to the field it concerns, and the status says "The model couldn't be built
with these settings".

On the page (`app.js`): a field edit is validated first (field and rule errors appear without a
build); typing rebuilds after a 150 ms debounce; a committed edit (change, slider release, select)
is clamped, and a commit that changes nothing does not rebuild (`applyEdit`). Facts (size,
volume, rough weight/time, color count) come from analysing the built 3MF with the site's own
`print-estimation/geometry.js`. Drafts are kept in `sessionStorage` without sensitive fields.

## Page layout (the studio)

All ten generator pages share the guided studio (`framework/studio-shell.js`,
`framework/studio-sections.js`, `studio.css`). Desktop devotes approximately two thirds
of the workspace to a stable model preview, with one contextual editing rail alongside it.
On mobile, the preview and status precede the controls in normal document flow. Controls
never cover the model, and there is no fixed-height bottom sheet.

- **Grouped sections:** two or three editing sections plus **Review design**, directly
  accessible in any order. Each contains related fields, rather than one field per step.
  Pumpkin groups appearance and construction; Gridfinity groups layout and construction;
  display signs retain a separate size/holder section. `editingSections(generator)` assigns
  every schema field once; unrecognized future groups fall into the final editing section.
  Sections with no currently visible fields are omitted from navigation and Next/Back.
- **Visual choices:** enums use labeled illustrated radio tiles with roving focus,
  arrow/Home/End keys, outlines and checkmarks. Colors use labeled swatches plus the native
  custom-color input. Native controls remain authoritative and use the existing validation,
  dependency and build path. Large sets show featured choices plus the selected value and
  a **See all** disclosure. Fonts retain their actual font samples and keyboard picker.
- **Accurate art:** `scripts/build-option-art.mjs` derives face paths from the actual pumpkin
  face builder into `framework/face-art.js`. Toppers and physical choices use local SVG
  illustrations; unfamiliar options use an honest typographic sample. Presets with verified
  catalogue renders retain them; other presets use illustrations. No remote assets or new CSP
  permissions are needed. Regenerate face art after changing the face geometry.
- **Advanced and expert access:** Simple/Advanced stays within the editing surface. **All
  settings** provides the full Category/Section inspector, preserving specialized controls,
  group collapsing, locks and Randomize. Navigation re-parents existing fields; image/font
  attachments, sensitive live values and pending edits survive. Presets retain replacement
  semantics and Undo. The first section holds the expandable preset gallery.
- **Review:** the facts/warnings panel replaces settings, with a readable specification.
  Sensitive, transient and dependency-hidden values are excluded. Existing facts update live;
  planning figures remain non-binding. Download and Continue to request retain their existing
  behavior and availability checks. Product request shortcuts open Review initially.
- **Validation and model linking:** error links above the editing surface open the relevant
  section and Advanced when necessary. Picking a model part opens its containing editing
  section and focuses the appropriate settings. Camera/view, realistic preview, export,
  order handoff, drafts and provenance use the same engine as before. Layout and theme
  changes do not rebuild geometry. `windows.js` remains a legacy module; it no longer
  supplies overlay insets or collapses panels in the default studio.
  Presets, Undo, Reset and body-source changes refit the camera to the model; ordinary
  edits retain the user's camera view. The sticky preview stays below the site header.

## Download my model

Every generator page has **Download my model** (`#cz-download`, enabled with Continue). It opens a
thank-you dialog (`download-dialog.js`, `#cz-download-dialog`): "Yes, I'd like a print" runs the
normal Continue hand-off; "No, just give me my file" downloads the 3MF; Escape or × does neither.
A quiet **Download as STL instead** link in the same dialog saves one combined binary STL
(`customizer/framework/stl.js`: every part, the stem included, merged into one mesh at its plate
position; STL has no colors or part names, so the 3MF stays the format for multi-color prints). It
is tracked as a plain `download`. The email field is optional and never gates the download. Each choice posts
`{ generatorId, action: "download"|"print", email? }` to the same-origin `/api/inquiry?kind=customize-download` (the quick-inquiry function; Hobby caps functions at twelve)
(`lib/customization/download-event.js`): a privacy-safe log line (no email), plus an owner email via
Resend when delivery is configured and an email was given. Settings, text, sensitive values and the
file are never sent; a failed or missing endpoint never blocks the file. Privacy copy: `privacy.html`.

## Hand-off to the order page and server validation

**Continue to request** (`continue.js`) stores one record in IndexedDB (`3dp-customize` /
`handoff` / `pending`): `{ file (Blob), filename, generatorId, generatorVersion, generatorTitle,
params, createdAt }`, where `params` holds only the schema's own keys with sensitive fields
replaced by `"[redacted]"`. It then opens `/order.html?service=print&from=customize`.

The order page reads the record once (read-and-delete in one transaction; older than 30 minutes or
malformed reads as "no hand-off"), attaches the file through the normal model path, prefills an
empty title/description, and shows "Loaded from the customizer — review and continue." From there
the request is an ordinary print request: private upload, verified estimate, queued slice job,
every existing fallback. The customization is dropped when the customer removes or replaces the
handed-off file, and it is only ever sent for the print service.

If IndexedDB is unavailable or throws, the 3MF is **downloaded** instead and the order page opens
with `&handoff=download` and asks the customer to attach it.

Server: `lib/validation.js` calls `normalizeCustomization(input.customization)` for print requests
only (other services always get `null`). It rejects a non-object, an unknown generator, a version
outside `1..version`, non-object params, params over 8000 bytes of JSON, unknown keys and any
schema/rule violation (HTTP 400). A version mismatch or a schema/rule violation is usually a stale
design, made before the generator changed. For those, the message ends with "This design was made
with an older version of the generator. Remove the attached model and open the customizer again."
and the response carries `details.code: "customization-stale"`; it never includes a submitted
value. The order page then shows that message inside the handed-off model's row in the file list,
next to its Remove button. Otherwise it returns
`{ generatorId, generatorVersion, params (sensitive → "[redacted]"), redacted: [keys] }`. That
object is stored inside the request payload (`service_requests.payload` JSONB; no migration), sent
in owner email and webhooks with sensitive values shown as withheld, and rendered on the operator
work detail ("Customizer": generator, version, parameters, and "The attached 3MF is the model to
print; these values are provenance."). The customer's local submitted copy keeps only
`{ generatorId, generatorVersion }`.

## Sensitive fields

Mark a text field `sensitive: true` when its value must not leave the browser (the Wi-Fi
password). Then:

- It is **never stored**: not in the draft, the hand-off record, the request, the local dev log,
  the operator store, email, webhooks or the customer's downloadable JSON. The browser sends
  `"[redacted]"`, and the server replaces whatever arrives with `"[redacted]"` again.
- `buildModel` redacts it from the 3MF metadata (`redactSensitive` via `generator.schema`).
- The builder may use it only as geometry (the Wi-Fi password exists solely as QR modules).
  Filenames, titles, part names and warnings must not contain it.
- The form masks it, never writes it into markup, and shows a fixed note saying where it goes.
  The control is **not** `type="password"`: a password box next to a text field reads as a login
  form, so browsers would offer to save the Wi-Fi password as this site's password and autofill a
  saved site login into the form. It is a `type="text"` box masked by CSS (`.cz-secret`,
  `-webkit-text-security: disc`, supported by Chromium, Safari and Firefox 114+). It has no form
  `name` (it is found by `data-key`) and carries `autocomplete="off"` plus the LastPass, 1Password
  and Dashlane opt-outs. `#cz-form` has `autocomplete="off"` and never submits. A browser
  without CSS masking gets `type="password"` with `autocomplete="new-password"` at runtime, which
  is never autofilled.
- The 3MF itself necessarily encodes it, so the file follows the private-upload retention rules,
  and the page says so before Continue.

Tests that hold this line: `customize-all-generators.test.mjs` (a canary in every sensitive field
never appears in any inflated 3MF entry, the filename or part names), `customize-wifi.test.mjs`,
`customization-domain.test.mjs`, `project-request.test.mjs` (persisted, recorded, emailed and
webhooked copies are redacted) and the E2E Wi-Fi flows (the typed password is absent from
`data/dev-requests.ndjson`, the operator store and browser storage).

## Provenance and rights

Every definition records `origin` and `rights: { publishable, note }`. A design commissioned under
a contract that does not allow reuse gets `publishable: false`: it stays out of the catalog and
sitemap (validation fails if it is listed), though its page still builds and is reachable by
direct URL. The site is static: nothing in a generator can be kept secret from a visitor, so do
not add a generator whose geometry itself is confidential. All four launch generators are
`origin: "house"`, `rights: { publishable: true, note: "House design." }`.

## Fonts

- Only fonts under the **SIL Open Font License 1.1**, self-hosted under `customizer/static/fonts/`
  and served same-origin from `/customize/fonts/` (CSP `font-src 'self'`, `connect-src 'self'`).
  No remote font services.
- `LICENSES.md` lists each family, its upstream source and its license file; the OFL text ships
  beside each font; `SHA256SUMS` pins every file. `customize-name-plate.test.mjs` checks all three.
- A customer's own font is parsed in the browser (opentype.js) and never uploaded or stored.
  There are two sources, both behind a license confirmation (below): a **font file** they pick,
  and a **font installed on their computer**, listed through the Local Font Access API
  (`window.queryLocalFonts`: Chromium on a computer; the choice is disabled elsewhere with a note
  pointing to the file option). The browser asks permission, and only from a click on
  "Choose an installed font…", which stays disabled until the confirmation is checked.

### One font control for every generator

`fontSchema(group, used)`, `fontRule`, `FONT_OPTIONS` and `FONT_SPEC` in
`public/assets/js/customize/fonts.js` are the single definition. A generator spreads
`...fontSchema("text", used)` into its schema, calls `fontRule(params, used(params))` from `rules()`,
sets `font: FONT_SPEC` and maps font errors (`/font file|installed font/`) to the `font` field.
`used` says when the design prints text at all (the Wi-Fi tag's keychain format and a rating card
without a caption have none, so the controls and the confirmation disappear). The choices, in
order: `block` (built-in), the curated fonts, `system` (installed font), `custom` (font file).
`customize-shared-font.test.mjs` fails if any generator drifts from this.

- **License confirmation.** `system` and `custom` bring a font we did not vet, so the form shows a
  `font_license_ack` checkbox ("I have the right to use this font to make a printed item.") and the
  rule `fontRule` refuses the model until it is checked. Nothing in the own-font panel is usable
  before that. The confirmation is a schema field, so it is validated by the server and recorded
  with the request's customization parameters (provenance), but it is `transient`: never written to
  a draft. A draft that had a font from the customer's computer comes back with the default font
  (the font has to be picked again anyway).
- **Page.** `framework/font-area.js` builds the panel for both sources from the generator's
  `font` spec (no per-page markup); `framework/system-fonts.js` lists, filters (60 shown at a
  time) and reads installed fonts. The bytes go to the worker as `fontBytes` with a `fontKey`
  (`system:<PostScript name>` or the file's name/size/date) and live in page memory only. Samples in
  the list use the installed family by name (`font-family`), so no `blob:` font URL or CSP change is
  needed.
- **Text in a real font.** `framework/text.js` `fontTextLines` fits a one- or two-line label in a
  box (used by the Wi-Fi tag title and network name and the rating card caption); characters the
  font lacks are skipped with a warning, and a label with none drawable is an error next to its
  field. The "capital letters only" notes apply to the block font only.
- A font collection (`.ttc`) or some variable fonts do not parse; the customer is told to try
  another font or a font file.

### Per-location fonts

A text location (the upper line, the back text, a plate's second line…) may use its own font:

- **Schema**: `...locationFontField("top_font", "Upper text font", { group: "text", section: "top", visibleWhen })`
  (`public/assets/js/customize/fonts.js`) adds an enum whose options are `LOCATION_FONT_OPTIONS`:
  `inherit` ("Same as main font", the default), `block`, then every curated font. Overrides never
  offer the customer's own font or an installed font (those stay the single, license-confirmed main
  font). Keys should end in `_font`; the page renders them with the same font picker.
- **Build**: `locationFont(options, ctx, "top_font")` (`customizer/framework/text.js`) returns
  `{ mode, font }`: `inherit` (or a missing field) resolves to the main font, `block` to the
  built-in font (`font: null`), any other id to `ctx.fonts[id]` (loaded by the worker; it throws a
  readable "The selected font isn't loaded" otherwise).
- **Load**: `locationFontIds(generator, params)` lists the curated ids the overrides ask for (it finds
  the fields by the `locationFont: true` flag `locationFontField` sets, not by option identity: the module can be
  loaded twice, with and without `?v=`); the page sends them through `worker-client.js` to the worker as
  `locationFontIds`, which loads them into `ctx.fonts`.

### The font picker (`picker: "font"`)

Options keep definition order and may carry `group` (a category such as "Script"): the list draws a
heading whenever the group changes (an ungrouped option after grouped ones gets a plain divider), so
arrow-key order is always option order. The list scrolls inside a bounded box, supports type-ahead
(type a name; repeat a letter to cycle) and the usual arrow/Enter/Escape keys. Each option is drawn
in its own `cz-ff-<face>` class, but only the first ten are styled when the list opens; the rest get
their face as they scroll into view (IntersectionObserver), so a 35-font list does not download
every font file at once. Every face is same-origin (`fonts.css`, `font-display: swap`).

### QR size and printability

`public/assets/js/customize/qr.js` is shared by the page, the builders and the server:
`qrScaleField(group = "back", extra)` adds a `QR code size` number (25-100 %, default 100, step 5)
and `qrModuleStatus(moduleMm)` returns `{ level: "ok" | "marginal" | "unprintable", message }` for a
module (cell) width: below 0.6 mm (`QR_FLOOR_MODULE_MM`) a code cannot be printed (the builder
throws a readable error that `errorField` points at the QR fields; `framework/qr.js` already
refuses codes under the floor), from 0.6 to 1.0 mm (`QR_COMFORT_MODULE_MM`) it prints but may not
scan reliably (the builder returns `status.message` as a warning, shown under the facts), and from
1.0 mm it is fine.

To add a curated font: download the unmodified TTF from the OFL folder of the Google Fonts
repository (`https://github.com/google/fonts/raw/main/ofl/<family>/`; check the license is OFL,
not Apache), add the file and its `OFL.txt` (as `OFL-<family>.txt`) to `customizer/static/fonts/`,
add a line to `SHA256SUMS` (`sha256sum`), a section to `LICENSES.md`, an `@font-face` with family `cz-<id>` to
`fonts.css` (the picker draws each option in its own face; the test checks one rule per font),
and an entry to `FONTS` in
`public/assets/js/customize/fonts.js`. Run the name-plate tests and look at the picker.

## Generator parameter notes (current versions)

**Holiday ornament (v4):** Four solid scenes, two cut-through designs and two rear-load photo frames. Script names can be raised or cut through with stencil bridges. An optional four-digit year goes below the name or on the back and can be raised, engraved or cut through. Rear lettering reads from the back. A nonblank rear year must be engraved or cut through so the back remains flat on the print bed; raised rear years are rejected. The photo window and wider rear recess scale with the body; Local facts gives the paper insert size.

| Generator | Version | Notes |
|---|---|---|
| `route-shield` | 3 | `top_font`/`lower_font`/`back_font` overrides (default `inherit`); `qr_scale_pct` (25-100, default 100). `top_offset_mm`/`lower_offset_mm` are measured from the **auto-centered** position (0 = glyph ink centered in its color field, positive = up). Back parts are named "Back text", "QR code", "3dprint4.me mark" (same color, three parts). |
| `wifi-tag` | 2 | `qr_scale_pct`; border (`border_style` none/raised/engraved, `border_width_mm`, `border_inset_mm`); QR frame (`qr_frame`, `qr_frame_width_mm`, `qr_frame_gap_mm`); dividers (`title_divider`, `network_divider`, `divider_width_mm`, `divider_length_pct`); `decor_height_mm`, `decor_color`; `title_font`, `network_font`. All default to off/100, so the v1 look is unchanged. Parts "Title text inlay" and "Network name inlay" replace "Label text inlay". |
| `rating-card` | 2 | `corner_style` (round/chamfer/notch), `border_style`, `frame_style`, widths/insets, `groove_depth_mm`, `divider` (none/caption/icon/both), `caption_font`. Raised decorations print in `icon_color` (the card already uses five colors). |
| `name-plate` | 2 | New default plate `hug` ("Contour"): the letters grown by exactly `plate_margin_mm` (1-10, default 3) with round joins, clipped to ink ± margin, holes filled; constant thickness everywhere, never thicker above/below any letter. `none` keeps its hard-edged rectangular connector bars; they start/end inside each neighbour across the whole centre band (rows sampled), so slanted letters (A, V) are overlapped in every row. Old `none`/`pill`/`rect` values stay valid. |
| `name-plate` (office sign) | 2 (no bump) | `size: "office"` makes the standard 8 × 2 in desk sign (203.2 × 50.8 mm): a rounded rectangle regardless of `plate`, the name centered in the room inside a 5 mm margin (at most `height_mm` tall), no keychain loop. `plate_image: "custom"` (office only; `onParamChange` resets it when the size goes back to `fit`) adds the customer's image at the left, traced in the browser like the rating card (`image` spec, `ctx.imageContours`, never a parameter), as an extra "Image" part in `image_color`, raised or inlaid with the style. Defaults (`fit`, no image) keep old requests identical. |
| `pumpkin` | 10 | Types: `style` solid / hollow / vase / bowl (`opening` bottom (tealight cover) / top / sealed for hollow; `tealight_fit` enforces a 41 mm opening and 17 mm of cavity; `bottom_hole_pct` sizes the hole in the base as a share of the flat base width, never under 20 mm, at least 41 mm with a tealight, and past 100% up to the width 2.4 mm below the mouth's lower edge — `maxBottomHolePct`; a wider hole lifts the base plane so a full wall surrounds it). Shape: width, `height_pct`, `boxiness_pct`, `taper_pct`, `oblong_pct`, `twist_deg`, `dimple_pct`, `concavity_pct` (pinches both poles inward for a squat, nested-stem pumpkin; the top sinks and the base becomes a shallow dish inside the flat rim, up to 16% of the height), `flat_base_pct` (never under 30 mm across), `segments` (6-16 lobes), `rib_depth_pct`, `rib_sharpness`, `irregularity_pct` + `seed`. Surface: `decoration` smooth / ridges / knit / lattice (hollow only; diamond, round or slot holes keep at least 1.6 mm bars). Face: `face` presets (traditional, cute, adorable, awesome, cool/sunglasses, wink, heart eyes, star-struck, tongue out, cat, happy, spooky, angry, scared, surprised, sleepy) or custom eyes/nose/mouth; `face_size_pct` (Simple mode) scales the whole face; `face_style` inlay (own-color part) / engraved / cutout (hollow or bowl); inlay with `multicolor: false` (a non-AMS printer) becomes **glue-in pieces**: pockets in the pumpkin, and loose pieces 0.15 mm smaller all round and 0.2 mm shallower, each a separate part named `Face piece N` / `Cheeks piece N`, lying flat outer side up in a row in front of the pumpkin (a little support under the curve helps). Stem: `stem` fused (pocket in the body; one part in single color) / peg (separate part printed upside down, D-keyed peg, a plain keyed hole in the top, running on through the wall of a hollow pumpkin; no holder inside, nothing to support) / none; the peg switch is independent of `multicolor`. Parts: "Pumpkin" (or "Bowl" + "Lid"), "Stem", "Face", "Cheeks"; at most four colors. A vase is the **solid** body cut flat at the opening, with no face or stem; the 3MF presets `spiral_mode` (the slicer makes the one-line wall). A bowl splits at `split_pct` with a tongue (bowl) and recess (lid), 0.25 mm clearance, and the lid, stem and face never overlap the bowl. Geometry: a closed ring mesh wrapped as a Manifold; the hollow's cavity is the smooth surface inset along the meridian normal by the wall (an even wall for any shape; checked to stay inside the real surface, retried a little thicker with a note, then refused with a readable error); faces, the stem pocket and a bowl's joint use the same inset. `geometry().top` is the true top (a deep dimple lowers the shoulders), used for the lid split and face limits. Vertex pairs that coincide at 3MF precision are merged and the zero-area fin dropped in `manifoldToMesh` (`weldSlivers`), so boolean seams don't trip the analyzer. |

Old drafts and requests stay valid: missing keys take their defaults, and the server accepts versions 1..current.

## Images

The rating card's "My own image" is decoded and traced in the browser (`image-input.js`,
`image-trace.js`); only the traced contours go to the worker and into the model. Nothing is
uploaded, logged or stored, and the image is never a parameter.

- The file is refused before reading when empty or over 8 MB, and before **decoding** when its
  declared size (read from the header — PNG IHDR, GIF screen, WebP VP8/VP8L/VP8X, JPEG first SOF;
  at most 512 KB of header is read, enough for large EXIF/ICC segments) exceeds 4096 px on a side
  or 64 MP. The type is sniffed from the bytes, never trusted from the name or MIME type.
- The browser decodes it resized to at most 512 px on the long side; tracing is bounded
  (200 000 contour points) and failures are readable messages next to the control.

## Build pipeline

- `npm run customizer:build` — Vite (8.3.2, Rolldown) builds `customizer/` into
  `public/customize/` (gitignored): hashed `assets/`, the catalog and one page per
  `customizer/g/<id>/`, the Manifold `.wasm`, and `customizer/static/` (fonts) copied verbatim.
  `npm run customizer:dev` serves it with hot reload.
- `npm run assets:version` must run **after** the Vite build: it versions only the HTML under
  `public/customize/` (Vite hashes its own assets) and rewrites `?v=` keys in tracked public files.
  The release key includes the built customize HTML, so customizer changes can change `?v=` in
  tracked files: commit those changes.
- `npm run vercel-build` = `customizer:build && assets:version && validate`; `npm test` builds first.
- Node: `package.json` pins `22.x`; Vite 8.3.2 and Rolldown require Node `^20.19.0 || >=22.12.0`
  (verified on 22.22.0). esbuild was bumped from `^0.25.12` to `^0.28.0` because Vite 8.3.2's
  optional peer range (`^0.27 || ^0.28`) conflicted at install (npm ERESOLVE); esbuild still builds
  the operator auth bundle (`npm run operator:build`).
- **CSP split** (`vercel.json`, source of truth `scripts/csp.mjs`, drift-tested): the global header
  rule matches `/((?!customize/).*)`; `/customize/(.*)` has its own complete policy adding
  `'wasm-unsafe-eval'` and `worker-src 'self' blob:`, with `connect-src 'self'` only. The dev server
  applies the same split, so the E2E tests run under the real policy. `/customize/assets/*` is
  cached immutably; `/customize/fonts/*` for a day.

## Validation gates

`npm run validate` (part of `vercel-build` and `npm test`) fails when a registered generator lacks
`customizer/g/<id>/index.html` with `<meta name="generator-id" content="<id>">`, a `loadBuilder`
entry, a built page, an `origin`, a positive integer `version`, or a `rights` record with a
boolean `publishable` and a non-empty `note`; when a publishable generator is missing from the
sitemap, the catalog or `scripts/capture_screenshots.py`; when an unpublishable one is listed; and
when anything under `public/customize/` contains a remote URL or a remote request
(`scanRemoteRequests` in `scripts/browser-secret-scan.mjs`: every absolute URL literal must be one
of a short list of XML/SVG namespace strings or opentype.js message links, or start with
`https://3dprint4.me/`; `fetch`, XHR, `import()`, `importScripts`, `sendBeacon`, `WebSocket`,
`EventSource` and `Worker` calls with a literal remote or protocol-relative target are flagged, as is any `//host` URL in an HTML resource attribute, a CSS `url()`/`@import` or a JS string literal). The shared site assets the generator pages load (site.css, shared.css, site.js and the modules it imports, favicon, manifest) are checked for remote *requests* only, since site.js legitimately contains profile links. The gate logic is `scripts/generator-gates.mjs` (`checkGenerators`, `checkCustomizeNetwork`), unit-tested on fixtures.

`tests/unit/customize-all-generators.test.mjs` builds every generator's defaults and every preset
on real Manifold and requires: validation passes (defaults may fail only on sensitive fields, then
must pass with a value there), a build under 20 s, 1–5 colors, no analyzer warning other than
`embedded_settings_ignored`, and no sensitive canary anywhere in the 3MF text, filename or part
names. The E2E matrix in `tests/e2e/test_customize.py` runs every generator page end to end.

## Designs and Randomize

**Designs** (`customizer/framework/designs.js`, `explore-ui.js`). A generator lists `designs`; the
settings window gets a collapsible "Start from a design" gallery above the form (open on a first
visit on a wide screen). Choosing a card applies *schema defaults, then the design's `params`,
then clamping*, so a design also replaces the sample text and colors; a sensitive value the
customer already typed (the Wi-Fi password) is kept and never stored in a design. The page notes
"Based on <design>" (", with your changes" after an edit) and every jump offers one **Undo**.
Every design is built in `customize-all-generators.test.mjs` (with its curated font), so a design
that does not fit fails CI. Designs can group (`group`), e.g. route shield: Historic /
Interstates (Route 66 first and the default) / US and state routes; name plate: Plate styles /
Common names.

**Randomize** (`customizer/framework/randomize.js`). The toolbar's Randomize re-rolls *appearance*:
colors, curated fonts, enum styles, booleans and numbers (a number moves at most 20 % of its range
from where it is, inside the live `rules().limits`). It never changes text, a sensitive or
transient field, a per-location font, the customer's own font/image or QR code settings, and
fields that opt out with `randomize: false` (function-changing switches such as the name-plate
`size`, the Wi-Fi `format`, QR size/depth, text scale/offset). An enum option can be excluded with
`randomizeExclude` (rating card: `custom`). Each field that can be randomized gets a padlock;
a locked field keeps its value. A draw must pass `validateParams` (contrast rules included); the page
then trial-builds it (same worker, curated fonts only) and tries up to 8 draws before saying it
found nothing that builds, leaving the settings as they were. Opt a new field out with
`randomize: false` when changing it can break fit or scanning.

## Display sign and holder (`display-sign`)

The freeform generator: a countertop sign that reproduces the commissioned Chef Curt and Bradley's
Bakery displays, and any layout in their spirit. It is flat-schema like the others (so drafts,
validation, designs, Randomize and the order hand-off work unchanged) but built from **slots**:

| Part | Fields | Notes |
|---|---|---|
| Palette | `color_1`..`color_5` | Color 1 is the sign body. Every element picks a palette slot (`"1"`..`"5"`) rather than a hex, so a sign uses at most five colors. |
| Text | `t1_*`..`t8_*` | `text` (multi-line), `x`/`y` (mm from the board's middle, +y up), `size` (capital-letter height), `align`, `color`, `rot`, `fit` (maximum width, 0 = none) and a per-text font (`locationFontField`). A slot shows when the one before it has text. |
| Shapes | `d1_*`..`d10_*` | `kind`: rounded-rectangle outline or plate, ring, disc, arc, line, heart, star, diamond, and envelope/globe/pin/phone icons (`customizer/generators/display-sign/shapes.js`). |
| Logo | `logo`, `logo_colors`, `logo_x/y/w/h`, … | The customer's image, traced in the browser. 1 color = threshold silhouette (as the rating card); 2–4 = each pixel snaps to the nearest of Colors 2.. and the border color is the left-out background (`traceLayers`). The page passes `ctx.imageLayers` (`[{ index, contours }]`) or `ctx.imageContours`; neither is ever a parameter. |
| QR | `qr_*` | Dark modules plus an optional background tile; printability is checked by `qrModuleEstimate` in `rules()` and warned in the build. |
| Holder | `holder_*`, `lean_deg`, `fit_gap_mm`, `holder_card`, `card_w_mm`, `pocket_*`, `h1_*`, `h2_*` | A sloped-front holder with a slot that leans the sign back, an optional card pocket with a front notch, optional accent stripes (a color assigned to slabs of the body, no extra volume) and raised lettering on the front. `holderLayout()` in `public/assets/js/customize/sign.js` is the one place slot, pocket and wall positions are computed (rules and builder share it). |

`output` selects `both` (the holder sits below the sign in one file), `sign` or `holder`. The commissioned
designs are offered as separate sign and holder designs because a 225 mm pair does not fit one bed
(the site's analyzer flags `exceeds_build_volume`; the build also warns).

Painter's order (`build.js`): shapes, then the logo, then the QR, then text; each region is clipped to
the board and has later regions of any color subtracted, so colored parts never overlap. Color 1 art is
unioned into the body part. Sign body thickness is `thickness_mm - relief_mm`; the tongue is body thickness
and the holder's slot is that plus `fit_gap_mm`.

Designs use only block or curated fonts and no `http(s)://` literals (invariant 11 scans the bundle): QR
payloads in designs are bare domains. The commissioned designs approximate each customer's logo with
lettering and shapes; the customer adds the real logo on the page.

## Adding a generator

1. **Definition** — `public/assets/js/customize/generators/<id>.js` (schema, rules, presets,
   `origin`, `rights` with a real note, `designs` (with a `defaultDesign` equal to the defaults), hooks). Isomorphic imports only, with `?v=` suffixes like
   its neighbours (`npm run assets:version` maintains them).
2. **Builder** — `customizer/generators/<id>/build.js` per [Builder](#builder): `CrossSection.union([])`
   for empties, temporaries freed in `finally`, readable errors, ≤ 5 colors.
3. **Registry** — import it in `registry.js` and add it to `GENERATORS`; add
   `"<id>": () => import("./<id>/build.js")` to `customizer/generators/index.js`.
4. **Page** — copy `customizer/g/<existing>/index.html` to `customizer/g/<id>/index.html`; set
   `<meta name="generator-id">`, title, canonical, `<h1 class="cz-title">` (top bar), the
   `<p class="cz-intro">` in the "About this design" block and any generator-specific notes (a
   note under `#cz-form`, an area attached with `form.attach`). Keep the studio markup and ids
   intact ([Page layout](#page-layout-the-studio)). No inline scripts (CSP). Vite picks the
   folder up automatically. Declare `sections`/`focus` in the definition and a `section` on each
   field to get the Section grouping and the click-a-part behavior.
5. **Sitemap** — add `<url><loc>https://3dprint4.me/customize/g/<id>/</loc>…</url>` to
   `public/sitemap.xml` (publishable generators only).
6. **Screenshots** — add views of the page to `scripts/capture_screenshots.py`.
7. **Tests** — a `tests/unit/customize-<id>.test.mjs` with schema/rules cases, golden geometry
   checks (bounds, part count, volumes, minimum web), a leak-guard test and failure messages; add
   the generator's flow to `edit_and_wait` in `tests/e2e/test_customize.py` (the matrix fails until
   you do); extend `customize-pages.test.mjs` if the page has special copy.
8. **Rights** — confirm the design may be published and say why in `rights.note`.
9. **Build and check** — `npm run customizer:build && npm run assets:version`, then `npm test`,
   `npm run screenshots`, and look at the screenshots. Commit any `?v=` changes.

## Troubleshooting

| Symptom | Check |
|---|---|
| "Preparing the model builder…" never ends, or **Try again** right away; console `Refused to compile or instantiate WebAssembly` / `Refused to create a worker` | The page did not get the customize CSP. Inspect the `Content-Security-Policy` response header on `/customize/...`: it must include `'wasm-unsafe-eval'` and `worker-src 'self' blob:`. Link generator pages **with the trailing slash** — `/customize` without it falls under the global rule. |
| A build fails with "too dense" (Wi-Fi tag, route shield QR) | The QR payload needs more modules than fit at the 0.82 mm/module floor. Shorten the network name/password or URL, or choose a larger format. |
| A curated font shows "couldn't be loaded" | The worker fetches `/customize/fonts/<file>` same-origin. Check that the file is in `public/customize/fonts/` after the build, that it returns `200` with `font/ttf`, and that nothing (extension, proxy) blocks it. The page offers **Try again**. |
| `npm run validate` reports a remote URL in `public/customize/` | A dependency or new code added an absolute URL. Remove it; if it is a harmless name (an XML namespace), add the exact string to `allowedUrlStrings` with a comment saying why. |
| `npm run validate` says `?v=` keys are stale | Run `npm run customizer:build && npm run assets:version` and commit the changed files. |
| The order page warns about the model's mesh | Run the all-generators test; `buildModel` should leave no zero-area triangles. |

## Differences from the design spec

- Layout: the definition lives in `public/assets/js/customize/generators/<id>.js`, not
  `customizer/generators/<id>/schema.js`; there is no `preview.js` or `catalog.js` per generator
  (the catalog is the registry).
- `build` returns `{ solids: [{ name, color, solid }], … }` (Manifolds, freed by `buildModel`), not
  meshes; `ctx` is `{ wasm, font, imageContours }`, not `text()/qr()/icon()/image()` helpers (those
  are imported from `customizer/framework/`).
- Adding a generator needs a page, a sitemap entry, registry and `loadBuilder` lines and a screenshot
  entry — not "only a folder plus a catalog entry" (success criterion 3).
- Presets themselves are data only; the UI offers `designs` (and Randomize) instead.
- "Reopen in customizer" from the operator detail is not implemented.

## Known notes

- **Route shield maker mark reads mirrored in the 3D preview.** The fixed "3dprint4.me" mark is
  inlaid in the lower vertical edge. The builder mirrors it (`mirror([1, 0])`) before rotating it
  onto that face, exactly as the ported prototype does (`customizer/generators/route-shield/build.js`,
  "Fixed 3dprint4.me mark"). In the 3D preview, seen from the front, the edge text therefore
  reads right-to-left (see `screenshots/customize-route-shield-3d-desktop-dark.png`). The
  behaviour was kept as-is to match the prototype's known-good output. Whether the mark should
  read correctly on the printed edge is an open product decision; check it on a physical print
  before changing the geometry, and update the route-shield golden checks if it changes.

### Pumpkin hat bases (versions 8-9)

All three hats have a planar outer base; witch/Santa remain at assembled Z=28 mm.
Version 9 seats the cap lower (about Z=25.92 mm at the default diameter) with a
2 mm structural outer land. Only the internal
recess is moulded to the original pumpkin, with 0.2 mm vertical clearance.
The outer rim remains uncut; the default cap recess is about 4.24 mm deep.
Upper details retain version 7 heights. The baseball visor shares the crown's
base plane; its raised stitches move with the visor. The pumpkin is unchanged.
Witch and Santa retain attached pegs; the cap retains its separate mounting pin.
Included supports serve the recess, attached pegs and hanging details; inspect
the slicer's layer preview. Physical fit and support removal await print tests.

## Christmas suite

The six additional house generators are `holiday-gift-box`, `winter-scene-kit`,
`christmas-tree`, `holiday-countdown`, `holiday-flexi` and `holiday-spinner`.
They use the same local worker, download, draft and private-order handoff as the
existing generators. No runtime provider/model downloads are introduced.

- Gift-box dimensions describe guaranteed rectangular usable space inside the
  selected outline. The complete export includes the box, matching lid and a
  separately printed sculpted bow, attached to the lid with a little adhesive.
  Raised wrapping bands continue down the softened box body. The rim has a drafted
  shoulder, and the folded bow has broad flat bed contacts with supported slopes.
  The lid prints exterior-down with flush mirrored decoration; the assembled
  preview turns the entire asymmetric lid over to match the cavity. The sample
  uses the same wall, skirt and one-sided lid clearance. Card cradles require a
  proposed 85.6 × 54 × 0.8 mm card envelope; they change the interior.
- Scene kits contain every backed wall, roof, base and decorative piece. Complete
  cottages have four decorated walls, framed windows, an arched door, integral
  chimney and irregular roof snow. Tabs and slots share a total width allowance.
  Walls/roofs print relief-up; presents print upright. Cottage corners/roof may
  use craft adhesive after checking fit. The curved sleigh basket requires craft
  adhesive: end-wall ledges face inward and support the floor. Follow the on-page
  assembly guidance. Inspect short window bridges in the slicer. Large village
  layouts may need separate plates to leave space for a multi-color wipe tower;
  the 180 mm village occupies approximately 213 × 213 mm before the tower.
- Trees have scalloped layered boughs, five broad flowing spiral folds or a
  ten-fold softly fluted taper. Layered trees print as a base and individual tiers
  joined with coarse keyed slip joints (tree version 3). The optional star prints flat and slots
  into the top. Print the peg/socket and star-tab fit samples first. Total height
  includes the removable star. Continuous spiral/ribbed trees print upright on
  a full-width plinth; slope and twist combinations are limited for printability.
  Layered boughs carry broad shoulders beneath the next tier; their upper radius
  follows that next bough rather than narrowing each tier to a cone tip.
  LED lighting is available only for continuous styles. LED recesses are open
  underneath, include a cylindrical light envelope and a sloping internal roof,
  and leave at least 2 mm of surrounding material. No light is supplied; never
  use a flame. These exports are ordinary solids, not vase-mode slicer inputs.
- Countdowns contain every numbered tile in the 12/24/25-day selection, a spare
  Christmas tile, windowed sliding day marker and a keyed stand. The marker sits
  over a numbered tile inside the same retained pocket. Version 2 uses short
  lower-corner clips and 1.5 mm extra pocket headroom: lift a tile or marker about
  1.2 mm, then draw it forward, rather than sliding toward the row above. Remove
  the marker before extracting the tile underneath it. This
  avoids the blocked removal path of the previous full-length caps. Replace
  day 1 with the Christmas tile on Christmas Day.
  `marked_day` changes the assembled display only; it never removes other tiles.
  Body-only and complete-tile-set outputs support larger builds without silently
  dropping parts or inventing multi-plate exports. Fit samples reproduce the
  track, blank tile and marker. Tile-only/sample previews retain flat layout.
- Flexi friends use the house skeleton mechanism's rigid captured loops, with
  2 mm joint walls and unscaled joint clearances. Character length and segment
  count may be rejected together when they leave less than 6.5 mm of body width.
  Version 2 replaces flat silhouettes with domed flat-backed anatomy, a full
  muzzle and cheeks, rounded limbs and antlers, scarf and raised icing. Distinct
  gingerbread and snowman anatomy does not reuse the reindeer silhouette. Raised
  color volumes avoid unstable coincident exterior skins. Legs, arms and antlers
  are shaped details; only torso sections articulate, with limited bend travel.
  The fit coupon retains the original full-size joint mechanics.
  Reindeer refinements use a slimmer torso, tapered muzzle, pointed ears and
  distinct cream antlers. The scene deer has a separately colored nose using the
  existing accent color; it remains a backed, relief-up piece with keyed feet.
- Spinners use original opposed ball axles with alternating X/Y axes. Moving
  bodies stay within spherical envelopes about their axles. Geometry tests cover
  full rotations; retained heads start on flat bed contacts. The minimum nominal
  surface gap includes small 0.02–0.03 mm tessellation allowances. Socket walls,
  the inner port and the bottom opening retain the heads across the allowed gap
  range. Bearings and center geometry are rejected when the selected rings cannot
  fit; rings are never silently removed.

All fit and movement claims above describe designed geometry, not physical print
certification. Print the matching sample first. Keep supports and brim out of
moving gaps; inspect socket roofs, shaft bridges, tree overhangs and fine details
in a slicer. Strength, real fit, support removal and stability remain unverified
until actual prints are inspected. There are no young-child suitability or
food-contact claims.

`presentation: 'assembled'` opts the box, scene kit, tree and countdown into the existing
geometry-only presentation worker. The caption identifies an assembled display;
tile-only and fit-sample outputs identify their illustrative flat layout instead.
Download/order actions still use print geometry. Existing pumpkin/display-sign
presentation behavior is preserved. Ready print files remain available when the
display preview fails. API deployment must include the new shared registry before
the new storefront routes are published, or their provenance will be rejected as
an unavailable generator. Roll the storefront back before removing API support.

Offline slice evidence uses Bambu Studio 02.09.01.70, the P2S 0.4 mm nozzle and
0.20 mm Standard profile. Arrange the object and purge tower before slicing;
the inherited template tower position can extend outside the plate on tall jobs.
The complete multicolor 25-day tree layout needs manual tower placement: with
the exported model unmoved, X=166, Y=125 mm passed this profile. Other printers,
materials and changed settings need their own placement check. Alternatively,
export the body and complete tile set separately. The revised tree's six
style/topper combinations slice without warnings in this profile. Layered sockets
use short bridges; inspect these and the LED cable-notch ceiling in layer preview.
See the
[suite verification note](superpowers/notes/2026-11-27-christmas-generator-verification.md)
for the model hashes, exceptions, review corrections and physical-print limits.

## Pictured catalogue starting points

Gallery links pin a product ID and immutable revision. Explicit product links
start from those settings while preserving the ordinary saved draft; reload/back
resumes edits for that product. Stale/withdrawn links stop with recovery actions.
Private print handoff may carry the bounded starting reference and friendly title;
this is provenance, never model or pricing proof. Sensitive fields remain local.
Generator-version updates hide old snapshots from discovery and never reinterpret
them with a newer builder. Review breaking safety-schema changes before release.
See [PRODUCT-CATALOGUE.md](PRODUCT-CATALOGUE.md) for the complete contract.

## November 2026 offering fidelity audit

The [107-view visual audit](visual-audits/2026-11-28/README.md) records independent per-view decisions and correction rounds. Geometry corrections include supported character expressions, clean material boundaries, rounded tooth crowns, uncluttered openwork and recognizable seasonal motifs. Raised colored decorations can begin above the bed when their aggregate physical piece is continuously backed by another material; component tests check the joined piece as well as material non-overlap.

Named route designs use explicit U.S./Interstate profiles, while the default legacy badge preserves historical geometry. Wi-Fi and route QR reservations include four quiet modules. Gallery inspection views rigidly turn original parts or move an intact lid beside its box; they do not alter printable exports. The LED-tree underside inset shows the actual recess and cable channel without a light included. Fused skeleton output remains a flat-back figure. These images and offline slices do not replace physical fit, joint motion, strength or QR scan samples.
