# machine4.me expansion plan

The discovery and progress entries below are historical. For current mail
routing evidence and launch checks, see [MACHINE4-GO-LIVE.md](MACHINE4-GO-LIVE.md);
do not repeat the old Cloudflare Email Routing setup.

Status: discovery complete 2026-12-07; no production changes made yet.

## Offerings and equipment

| Machine | Service paths |
|---|---|
| xTool F2 Ultra | laser engraving and cutting |
| xTool F2 Ultra UV | UV laser marking and engraving (glass, metal, plastics) |
| xTool O1 Omni Printer | UV / UV DTF / DTG / DTF inkjet printer (not a laser); see the correction below |
| Makera Carvera | CNC milling, PCB manufacturing, engraving |

Existing 3dprint4.me: FDM printing, design, repair, consulting. machine4.me: laser, CNC, PCB, CAD/CAM design. Both share one operator back office.

## Discovery findings (2026-12-07)

- **DNS**
  - `machine4.me` is on Namecheap registrar DNS (`dns1/dns2.registrar-servers.com`), currently the parking IP.
  - `3dprint4.me` and `jdhpro.com` are on Cloudflare (`sky`/`johnathan.ns.cloudflare.com`).
  - Adding the zone to Cloudflare and switching nameservers at Namecheap is the first step for machine4.me, and it needs the owner's Cloudflare and Namecheap access.
- **Hosting.** Vercel team `jerrettdavis-projects` holds projects `3dprint4me`, `3dprint4me-operator`, `-operations`, `-partners` and `-status`. There is no machine4 project yet. jdhpro is Blazor WASM on GitHub Pages and Vercel, and it has no reference to 3dprint4me yet.
- **Whitelabel gap.** 3dprint4.me is hardcoded: about 1,136 occurrences in 402 files outside docs. Brand lives in `public/assets/js/config.js` (`SITE_CONFIG`, `SERVICE_LABELS`, pricing for print, design, repair and consult only), plus CSP strings, JSON-LD, emails and the operator apps.

## Architecture decision (recommended)

One codebase, one set of backends, a **brand/tenant layer**. No fork.

1. `brands/<id>.json` defines name, domain, email, service list, pricing, theme tokens and legal copy. `3dprint4me` and `machine4me` are the first two.
2. Build-time `BRAND=<id>` selects the brand. Each brand deploys as its own Vercel project from the same repo, with its own domain, env vars and CSP.
3. Services become data-driven. New service paths: `laser`, `cnc`, `pcb`, and a `cam-design` variant of `design`. Each service has its own intake fields and estimate model, and the invariant that unrelated fields are never required is kept.
4. The database gains a `brand` column on requests. The operator inbox shows both brands and filters by brand. The storage bucket stays private.
5. jdhpro links both brands from a "Fabrication" section and a shared footer. No shared auth is needed at first.
6. A browser CAM prep tool (xTool Studio-style) is a later phase. It must keep the "no remote requests" and "no secrets in the browser" invariants, like `/customize/*`.

## Phases

1. **Infrastructure (needs owner):**
   - Add `machine4.me` to Cloudflare.
   - Switch the Namecheap nameservers.
   - Create the Vercel project `machine4me`.
   - Attach the domain.
   - Set email (SPF, DKIM, DMARC) for `hello@machine4.me`.
2. **Brand layer:** extract the hardcoded brand strings into `brands/*.json` with a test proving 3dprint4.me output is byte-identical.
3. **machine4 storefront:** home, services (laser, CNC, PCB), materials and capabilities, intake, estimate engine and screenshots.
4. **Operations:**
   - Add machine records and capacity to the operator app.
   - Add the material catalogue (wood, acrylic, anodized aluminum, FR4 and others).
   - Add the safety and ventilation checklist.
   - Add the job-file retention policy.
5. **jdhpro:** add the cross-links and copy for the new offerings.
6. **CAM prep tool:** begins once the additional plans are linked.

## Open questions for the owner

- Cloudflare and Namecheap credentials, or whether the owner will change the nameservers themselves.
- Pricing inputs: hourly machine rates, material costs and minimums for each machine.
- Whether machine4.me shares the Stripe account, Resend sender and Supabase and Neon projects, or gets its own.
- Whether jdhpro stays on GitHub Pages or moves to Vercel for the cross-links.

## Progress log

### 2026-12-07
- Created Vercel project `machine4me` (`prj_MuQvkIjHEuY2kYVBrAK7mMIT0QzB`) and attached `machine4.me`. There is no deployment yet, and the domain is flagged misconfigured until DNS changes.
- **DNS records to set** (at Namecheap Advanced DNS now, or in Cloudflare after moving the zone):

  | Type | Host | Value |
  |---|---|---|
  | A | `@` | `216.198.79.1` (Vercel also lists `64.29.17.1`) |
  | CNAME | `www` | `cname.vercel-dns.com.` |

  Remove the Namecheap parking A record (`162.255.119.130`) and any parking URL redirect. Add MX, SPF, DKIM and DMARC records once the mail provider is chosen.
- Added `brands/` (`3dprint4me.json`, `machine4me.json`, `index.mjs`) with `selectBrand()` driven by the `BRAND` environment variable, plus `tests/unit/brands.test.mjs`. Nothing consumes it yet. The next step is moving `SITE_CONFIG`, the CSP, the JSON-LD and the emails onto it.
- jdhpro: branch `feat/machine4-crosslinks` adds a "Fabrication" footer section linking both brands. It is not pushed or deployed.
- Added `public/assets/js/fab-estimate.js` (laser, CNC and PCB non-binding estimates) with `tests/unit/fab-estimate.test.mjs`. **Rates are provisional placeholders** (`FAB_RATES.provisional`) until real machine rates arrive. The module is not wired into the intake form, server validation or `calculateEstimate` yet. Server-side revalidation (invariant 4) is still required before any machine4 service accepts orders.
- Added `sites/machine4me/`: a self-contained interim landing site (no scripts, strict CSP, light/dark, focus styles) with email-based quote requests until private intake exists. Deploy it with root directory `sites/machine4me`. The `machine4me` Vercel project is not yet connected to a git repository or deployed. The email fallback needs the `hello@machine4.me` mailbox to exist, which also depends on DNS and mail setup.

### Corrections and operations data (2026-12-07, later)
- **xTool O1 is unverified.** A web search found no xTool product named O1 (it surfaced the X1, which is a different machine). The brand file marks it `unverified` with no specs, and public copy no longer describes it. Confirm the exact model.
- Specs found for the other machines are in `brands/machine4me.json`, with their source quality noted. They come from retailer listings and Makera pages, which disagree on the Carvera's laser module (2.5 W built in versus 5 W optional). Confirm against the actual units.
- Operations data lives in `machine4/data/`: `materials.json` (per-process compatibility with hard bans), `formats.json`, `workflow.json`, `maintenance.json`, plus `docs/MACHINE4-SAFETY-SOP.md`. The bans are defined as data so server revalidation can enforce them later. They are not enforced yet, and the SOP is a draft.
- The `machine4me` Vercel project now has root directory `sites/machine4me` and no build command, so it can no longer pick up the 3dprint4.me storefront.
- **Before any production deploy:**
  - Mail: `hello@machine4.me` currently only has Namecheap forwarding MX records (which stop working when the nameservers move). Move the zone to Cloudflare with Email Routing, matching 3dprint4.me and jdhpro.com (records DNS-only, grey cloud), or point the landing page at a working address in the meantime.
  - Visuals: screenshot `sites/machine4me` at 390 and 1440 px in light and dark.

### Fabrication handoff v0.2 (2026-12-07)
The owner supplied `3dprint4me_Fabrication_Handoff_v0.2.zip` (prototype studio, calibration research, process-aware roadmap). It was extracted to `G:\git\_handoff-v0.2` outside the repos and treated as untrusted data; nothing in it was executed. Private evidence (lab photos, vendor templates, QT branding, native projects) stays out of the repo and `public/`.
- **PR 1 slice (this branch):** `public/assets/js/fabrication/contract.js` defines the process-discriminated contract (`print-3d`, `laser-marking`, `laser-cutting`, `cnc-milling`). Public results cannot carry executable machine parameters, and CNC geometry cannot carry toolpaths or G-code. No existing generator declares a process, and a test proves they all resolve to `print-3d`.
- **Not yet done:** PR 2 (operator calibration UI and local-template XCS), PR 3 (medallion/QR and portal generators), PR 4 (laser intake and operator recipe qualification), PR 5 (CNC geometry), PR 6 (unified catalogue). None of the recipes or colors in the handoff are production-qualified.
- **PR 2 slice (core only):** `public/assets/js/fabrication/calibration.js` is a readable port of the prototype calibration core with a real per-vertex edge and attachment-hole keep-out, an orientation marker, SVG/CSV/manifest output and a CSV formula-injection guard. Lab presets, photos and recipes are deliberately not in the repo, so its tests use synthetic profiles. **Still missing for PR 2:** the operator-only route and UI, the parameter/range matrix editor, local-template XCS export (needs your known-good F2 Ultra template; reopen it in xTool Studio before trusting it) and browser tests.
- **PR 5 slice (design geometry only):** `public/assets/js/fabrication/cnc-plate.js` makes rounded plates with holes and grid or bolt-circle patterns, enforces minimum features and a provisional machine envelope (the published Carvera work area, unconfirmed), and exports a DXF. Output is stock plus feature intent only, never toolpaths or G-code, and passes the public contract. **Not done:** STEP export, brackets and other profiles, CAM integration and any UI. Every machining job still needs a reviewed CAM step, simulation and operator approval.
- **PR 3 slice (QR tag geometry):** `public/assets/js/fabrication/laser-qr-tag.js` lays a QR module matrix (from the repo's `qrcode-generator`) on a round blank with an optional attachment hole, merges row runs, enforces an edge reserve, hole keep-out and a provisional minimum module size, and exports SVG. Its tests rasterize the **laid-out geometry** (not the source matrix) with a quiet zone and decode it with `jsqr` to prove the payload survives. **Not done:** medallion artwork, portal generators, Customize integration, logos and a live preview. Module-size floors are provisional, and results always warn that a physical scan test is required before anything is advertised as scannable.

### Constraint found: the 12-function Vercel limit (2026-12-07)
`api/` already holds exactly 12 functions (the Hobby cap, guarded by a unit test), so **no machine4 endpoint may be added under `api/`**. Options for machine4 intake and estimates:
1. Give the `machine4me` project its own functions and its own `api/`, deployed from a repo-root project that uses a brand-specific `vercel.json`, so it does not share the cap. The current `sites/machine4me` root directory cannot import `../../lib`, so this needs the "include source files outside the root directory" setting or a build step that copies `lib/machine4` and `machine4/data`. This is the recommended path and fits the brand layer.
2. Route machine4 through an existing function with a `kind` switch, as `api/inquiry.js` already does for the customizer download event. This couples the two brands' deployments and is not recommended.
3. Upgrade the Vercel plan. This is the owner's decision.
The server-side pieces (`lib/machine4/compatibility.js`, `public/assets/js/fab-estimate.js`) are already plain modules, so they work under whichever option is chosen.
- **Brand layer, first seam (2026-12-07):** the hold was lifted once the plans arrived. `scripts/build-brand.mjs` generates `public/assets/js/brand.js` from `brands/<BRAND>.json` (default `3dprint4me`, only browser-safe fields, committed). `SITE_CONFIG` now takes `brand`, `owner`, `city` and `email` from it, and `npm run validate` fails if the file is stale. Tests assert the 3dprint4.me identity values are unchanged. **Not yet moved:** the other hardcoded references (CSP strings, JSON-LD, HTML pages, emails and operator apps), the pricing and service config, and the `BRAND` build step for a machine4 project.
- **Brand layer, service labels:** `brands/*.json` now carry `serviceLabels` (machine4me: laser, cnc, pcb, design, consult) and `SERVICE_LABELS` is built from them. 3dprint4.me's four labels are asserted unchanged. Pricing config and the order form's per-service fields are still 3D-print-specific and are not yet brand-driven.
- **Estimates wired into the browser quote engine:** `calculateEstimate` now routes `laser`, `cnc` and `pcb` to `fab-estimate.js` (still provisional rates), and the request summary's `source` is the brand. 3dprint4.me paths are asserted unchanged. **Still not reachable by a customer:** the order form has no laser/CNC/PCB fields, and `lib/validation.js` does not yet accept those services, so server revalidation (and the material and format checks) are not on the submit path. That is the intake slice.
- **Server validation is brand-aware (2026-12-07):** `normalizeProjectRequest(input, brand)` takes its services, extra file types and `source` from the deployed brand (read from the generated `public/assets/js/brand.js`, which Vercel already traces; `brands/*.json` would not be). On a machine4 deployment, laser/cnc/pcb requests need a file or link and a material, and are rejected when the material is banned for the process or a file type is not accepted, using `lib/machine4/compatibility.js`. UV laser is chosen by the `machine` specification. 3dprint4me (default brand) is asserted unchanged: same four services, no fabrication extensions. **Follow-ups before any machine4 deploy:** the upload-token and storage paths still apply their own extension rules; SVG uploads need sanitising and must never render inline in the operator view; request IDs still use the `3DP-` prefix; and the order form and operator inbox need the new service fields.
- **Generator validation fixes (2026-12-07 evening):** two real defects found by review and fixed with failing tests first.
  1. The hole keep-out in `calibration.js` and `laser-qr-tag.js` only checked polygon vertices, so a wide rectangle whose edge passed under the hole could slip through. Both now use point-to-polygon distance (`fabrication/geometry.js`). The new tests fail against the old code and pass on the new.
  2. The QR quiet zone was not physically guaranteed (auto-fit sized only the dark modules). The code is now sized so the whole 4-module quiet-zone square stays inside the blank's edge reserve and clear of the hole, and the decode test rasterizes the real blank, worst case: everything outside the disc and the hole dark. The decoder was sensitive to pixel resolution, so the test uses 16 px per module. Real scanners and real material still need a physical scan test.
  3. The CNC corner check now uses a signed distance to the rounded outline.
- **Data design:** `docs/MACHINE4-DATA-DESIGN.md` records that `service_requests.service` is CHECK-limited to the four existing services (so machine4 requests would pass validation but fail at the database), proposes one reversible migration with a `brand` column, and maps the workflow states. Design only; no migration applied.
- **Defect found by CI and fixed (2026-12-07):** `lib/machine4/compatibility.js` read `machine4/data/*.json` from disk at import time. The native Docker image copies only `lib`, `api` and `public/assets/js`, and Vercel's function bundle includes `public/assets/js/**`, so the API would have crashed on start (the guarded-rollout `docker compose` step failed). The ban list and accepted formats now live in `public/assets/js/fabrication/data/` as JS modules with static imports, and `tests/unit/machine4-bundle.test.mjs` imports the server modules from a copy containing only the image's files. Rule going forward: nothing the server needs at runtime may live outside `lib`, `api` or `public/assets/js`.
- **xTool integration checked against real files (2026-12-07):** the owner's Downloads held real F2 Ultra projects and SVGs, so the adapters were validated against them rather than a prototype.
  - `fabrication/xcs.js` parses and validates `.xcs` (JSON): regions with polygons in mm and laser profiles, text objects, device/association checks, plus the handoff's experimental writer. All 7 real projects parse with 0 errors, and a real project works as the writer's template and round-trips. **Real-file findings:** the per-region `processingLightSource` ("red" = MOPA, "blue" = diode) is the truth, while the plane-level `lightSourceMode` is not (colour-fill projects have plane "blue" and every region "red"); colour-fill regions use density 5000 with `notResize`, not a chosen line density; scales can be non-uniform; text objects exist. The handoff adapter assumed plane = laser.
  - `fabrication/svg-intake.js` accepts or rejects customer SVGs (scripts, external refs, entities, handlers, animation, oversize, too many paths) and converts them to mm regions per fill colour. All 4 real SVGs parse and keep their stated sizes. Unitless files are flagged as assuming 96 px/in. A bug found by the hostile-input test (an `xml-stylesheet` instruction slipped through) is fixed.
  - Real-file tests run only with `XCS_EXAMPLES_DIR` / `SVG_EXAMPLES_DIR` set to a local directory (the operator's own private files are never committed). **Not verified:** opening a written file in xTool Studio. That still needs a manual reopen. SVG checks are not yet on the upload path, which needs a step that reads stored file content.
- **Operator inspector:** `node scripts/inspect-fabrication.mjs <file.xcs|file.svg>` prints a summary, warnings and errors for an xTool project or an SVG, and exits 1 on errors or rejection. Read-only. Use it before opening any file in xTool Studio.
- **DNS done (2026-12-07 evening, via the owner's signed-in browser):** `machine4.me` added to Cloudflare (Free plan, same account as 3dprint4.me). Records: `A @ 216.198.79.1` and `CNAME www cname.vercel-dns.com`, both DNS only (grey cloud). The Namecheap eforward MX records and SPF TXT were imported and left in place: Namecheap had **no email forwards configured**, so they are unused defaults and can be replaced by Cloudflare Email Routing. Namecheap nameservers set to Custom DNS `johnathan.ns.cloudflare.com` / `sky.ns.cloudflare.com`. Cloudflare reports the zone active once resolvers pick it up. The Namecheap parking URL redirect (`machine4.me` to `www.machine4.me`) still exists but stops mattering once Cloudflare answers. **Not done:** Cloudflare Email Routing, the Vercel repo link, merging #111.
- **Email routing done (2026-12-07 evening):** Cloudflare Email Routing is enabled for `machine4.me`. Destination `mxjerrett@gmail.com` (the Cloudflare account email, already verified). Rule `hello@machine4.me` to that address is Active; the catch-all stays on Drop and disabled, so other addresses bounce. The five unused Namecheap `eforward` MX records and the old SPF TXT were deleted (Namecheap had no forwards configured), then "Add missing records" added Cloudflare's three MX (`route1/2/3.mx.cloudflare.net`), SPF and DKIM. A and CNAME were left untouched. **Not yet tested end to end:** send a message from another address to `hello@machine4.me` and confirm it reaches the inbox. A DMARC record is also not set (Cloudflare recommends adding one).

### Correction: the xTool O1 (2026-12-08)
Earlier notes here called the O1 unverified and, before that, a large-bed laser. Both were wrong. The owner supplied xTool's product page, and the **xTool O1 Omni Printer is an inkjet printer for UV, UV DTF, DTG and DTF printing** (from $2,499), which matches how the owner described it ("XTool O1 Printer"). It prints on rigid items (acrylic, wood, glass, metal, ceramic) and, on the fabric editions, apparel. Specs from that page are recorded in `brands/machine4me.json`. Three editions exist (UV + DT Fabric, Dual-Head UV, Single UV) and **which one the owner has is unconfirmed**.

Consequences: it is a separate service line, UV printing and UV DTF transfers, with its own materials, file types (raster artwork, not vector cut paths) and pricing (ink and film per area, not machine hours). Nothing is offered or priced yet, the public landing page does not mention it, and the laser ban list does not apply to it. A UV-print compatibility matrix and service definition are follow-ups.

### Operator laser calibration page (2026-12-09)
`operator/calibration.html` (served at `/calibration` on the operator site) builds a calibration grid or wheel of laser settings from parameter ranges and exports SVG, CSV and a JSON manifest, with an experimental `.xcs` export from the operator's own template. It is a static, fully client-side page with its own strict CSP (`connect-src 'none'`): no network, no storage, nothing uploaded. Settings entered there are not qualified recipes.
- **Not behind sign-in.** The page is static and handles no private data, so nothing is protected by hiding it, but it is `noindex` and not linked from the inbox yet. Linking it from the workspace dock touches the heavily tested inbox shell and is a follow-up.
- Shared code stays in `public/assets/js/fabrication` (one tested copy). `operator/build.mjs` copies it into the operator build and strips the storefront's `?v=<hash>` import suffix, because the service worker precaches exact URLs: a versioned import misses the precache and breaks the page offline. A unit test pins that, and the clean-URL browser test now proves the page generates a job offline after a redirect.
- Precaching is all-or-nothing (`cache.addAll`): one 404 in `SHELL_ASSETS` stops the worker installing. The cache name was bumped to v39.
- Colour fill uses the fixed 5000 lines/cm seen in every real F2 Ultra colour project. The `.xcs` writer is still unverified in xTool Studio.

### Operator machine list (2026-12-09)

`/machines` in the operator app (`operator/machines.html`) lists the four machines from `brands/machine4me.json` with their specs, an "unconfirmed" badge where a spec still needs owner confirmation (the O1 edition), and operator-defined housekeeping prompts (not manufacturer intervals). It is read-only, local-only (CSP `connect-src 'none'`, no storage) and offline-capable. Data is generated into `operator/assets/machines-data.js` by `npm run machines:build`; `npm run validate` fails when it is stale. It is a read-only registry: recording maintenance history needs the database and waits on migration 021.

### Operator project check (2026-12-09)

`/inspect` in the operator app reads an xTool `.xcs` or an SVG locally and lists shapes, laser and mode settings, warnings and errors (same parsers as `scripts/inspect-fabrication.mjs`). Customer files are untrusted: parsed as data, never displayed, never uploaded or stored (CSP `connect-src 'none'`). It is the first CAM-prep step; editing or exporting projects beyond the calibration generator is not built and needs an owner scope decision.

### Laser cutting generators: finger-jointed box and kerf coupon (2026-12-09)
`fabrication/laser-box.js` builds a finger-jointed box (open top or fingered lid) from inside dimensions, material thickness, target finger width and kerf, packs the panels onto sheets and exports one SVG of cut outlines per sheet (`laser-cutting` process, public contract, no machine parameters). Joints are notches only; front and back own the corner cubes and every edge has exactly complementary profiles. The tests assemble the box in a 3D occupancy sweep and require every shell point to be owned by exactly one panel and the cavity to be empty, for open and closed boxes at several sizes and thicknesses, then model the beam (material is the drawn outline eroded by kerf/2) and require the same exactly-one-owner result at kerf 0.1 to 0.3 mm, check outlines stay simple polygons at kerf 0 to 0.5 mm, round-trip the SVGs through the operator's `svg-intake` parser, panels fit the sheet with gaps, and oversize panels are rejected. `fabrication/laser-kerf-coupon.js` makes a column of finger pairs at stepped kerf values; at kerf 0 the two pieces tile the joint line exactly, and a finger is drawn `kerf` wider and a notch `kerf` narrower. In both, the whole outline is offset outward by kerf/2, so each drawn panel is (w + kerf) x (h + kerf) and a part cut with the true kerf has the nominal size.

Not done: the sheet presets are xTool's published figures (below), not measured on the owner's unit, kerf and finger limits are unmeasured, there is no customer-facing UI or intake wiring, and no joint has been cut in real material. Both generators warn that a physical test cut is required.

`/laser` in the operator app (`operator/laser.html`) generates the box and the kerf coupon for download. Like `/calibration` and `/inspect` it is static and client-side with `connect-src 'none'`, no storage and no uploads, and the SVGs carry geometry only. Operator build tests now build into private temp directories (`OPERATOR_DIST`) so parallel test files no longer race on `operator/dist`.

**F2 Ultra work envelopes (xTool published, 2026-12-09, unmeasured on the owner's unit).** Bed 220 x 220 mm; with the Auto Streamline conveyor 220 x 500 mm (a few retailer listings say 550, xTool's own conveyor page says 500; the 500 is used); maximum work height 150 mm; conveyor load up to 10 kg. The UV model is different: 200 x 200 mm surface, 70 x 70 mm inner engraving, 200 x 500 mm with the conveyor. Rotary: maximum diameter 150 mm (RA2 Pro / RA3 Pro attachments). The box page defaults to the bare 220 x 220 bed and offers a conveyor preset; the conveyor and rotary remain unrecorded in `brands/machine4me.json`. Sources: xtool.com Auto Streamline Conveyor page, xTool F2 Ultra product and tech-spec pages, retailer listings.

**Rotary wrap (owner has the xTool RA3, 2026-12-10).** `fabrication/laser-rotary.js` builds flat artwork whose width is the unrolled circumference (pi x diameter), so the operator enters the real diameter in xTool Studio. RA3 diameter ranges from xTool support: jaw chuck 0 to 130 mm (tumblers 55 to 130 mm need the height-extension module), roller 3 to 198 mm (levels S 5-45, M 40-70, L 60-100), ring 11 to 70 mm; sphere mode is not offered. Retailers list an "RA3 Pro" but xTool publishes only the RA3 and RA3 Lite; no maximum workpiece length or load was published, so the 150 mm band length is provisional. `makeRotaryBand` snaps the motif count to an integer so the pitch closes the circumference exactly and nothing touches the seam. `makeRotaryQr` centres a QR code on the circumference and limits its angular span (warn past 30 degrees either side of centre, refuse past 60; provisional). Its test rasterizes the cylinder as a camera would see it (a point at lateral offset x shows surface arc R x asin(x / R)), with a dark surround, and decodes it with `jsqr`. `/laser` offers the band; the QR wrap is generator-level because the offline operator page carries no QR encoder. No physical scan test has been done.

### Project editing (2026-12-10)

Owner chose "edit settings, export .xcs" for the CAM prep tool. `/inspect` now lets the operator change power, speed, passes and (MOPA only) frequency and pulse width on the shapes of a loaded F2 Ultra `.xcs` and download a new file. `editXcs` in `public/assets/js/fabrication/xcs.js` never touches geometry or other fields, never mutates its input, enforces limits (`EDIT_LIMITS`), refuses MOPA-only settings on diode shapes and a density change on colour fill. Verified against all seven real example projects locally (private, not committed). Edited files are not qualified recipes and must be reopened and inspected in xTool Studio. Not built: SVG colour-to-layer mapping, adding or removing shapes.
