# Main integration visual review — November 28, 2026

**Visual decision: ACCEPT.** Actually inspected all 45 current catalogue hero/detail pairs (90 images), the 18 additional product-page states, both Seasonal collection states, and all 35 bounded sections of the completed preview board. No new release-blocking accuracy, fidelity, appeal, clipping, contrast or layout regression was found. The final integration checks below also completed before landing.

## Exact scope and evidence

- `npm run screenshots`: **exit 0**, 321 captures and `screenshots/preview-board.png` (1280 × 81992). Reviewed bounded crops `preview-01.png` through `preview-35.png` under the integration checkout's ignored `.private/docs-publication-review/preview-sections/`.
- Integration initially omitted six Christmas homepage cards. The homepage builder was corrected to **23 starting points / all 19 public generators**. Refreshed all 17 affected home/inquiry/project-dialog/full-page captures, exit 0; independently checked all six Christmas links and absence of horizontal overflow at 390px dark. Regenerated the first 16 homepage thumbnails with the official board renderer, retaining the completed suite's remaining board pixels. The refreshed board was actually reviewed. Root independently accepted sections 01 and 03.
- Additional live local-HTTP captures: nine product pages at **1440 × 1000 light** and **390 × 844 dark** (18 states), plus Seasonal collection pages at both sizes. Every product image decoded, every product page had no horizontal overflow or page/console errors, and all three ornament request links use **revision 2**. Complete captures are retained under `screenshots/integration-shop-review/`; filenames are `<product-id>-1440-light.png`, `<product-id>-390-dark.png`, and `seasonal-{1440-light,390-dark}.png`. Their exact paths, public image URLs, request links and SHA-256 hashes are recorded in [MAIN-INTEGRATION-evidence.json](MAIN-INTEGRATION-evidence.json).
- The nine directly captured products are `christmas-tree-layered`, `holiday-countdown-tree`, `holiday-flexi-reindeer`, `holiday-gift-box-present`, `holiday-spinner-star`, `winter-scene-kit-reindeer-sleigh`, and ornament `round-photo`, `snowflake-lace`, `snowman` (each prefixed `holiday-ornament-`). The Seasonal page visibly contains all 12 seasonal designs. Mobile cards, images, text, actions and footer remain within the viewport.
- Current catalogue contact boards `current-gallery-01.png` through `current-gallery-12.png` in ignored `.private/docs-publication-review/gallery-boards/` were all actually opened. They show hero/detail pairs adjacent, selected from 48 published revision snapshots / 45 current product IDs. Root independently reviewed boards 09–12, including the flexi and spinner authored by this reviewer. Another reviewer independently accepted preview sections 25–35; the section-26 focus skip-link overlay is an expected focus state, with neighboring non-focus views clear.

## Original audited geometry retained

Compared the final render receipt with audited commit `91d10a1f`: **all 107 prior IDs remain present, with zero changed `meshSha256` values**; 30 render IDs were added, giving 137 total. This comparison is included in the evidence JSON. The studio receipt hashes differ; `scripts/render-products.py` and `scripts/product_mesh_shading.py` are both exactly byte-identical to that audited commit, so neither renderer nor mesh-shading semantics changed. Actual regenerated gallery inspection supports the visual decision; hash equality alone was not used as approval.

## New render decisions

Each row accepts **both** new IDs `catalogue-<stem>` and `catalogue-<stem>-detail` (30 IDs total). Their shipped images are `public/assets/images/products/catalogue/<stem>.webp` and `<stem>-detail.webp`. Ratings are Accuracy / Fidelity / Appeal, each 1–5; decorative cuteness is considered for characters and seasonal gifts, not imposed on functional products.

| New stem | Decision | Rating | Actual visual evidence |
|---|---|---|---|
| `holiday-ornament-snowman-r2` | Accept both | 5 / 5 / 5 | Complete smiling snowman, hat, arms, falling snow and readable Noel; no clipping or overwritten ornament details. |
| `holiday-ornament-snowflake-lace-r2` | Accept both | 5 / 5 / 4 | Clear sixfold branched openwork, supported perimeter and legible name on the lower band. |
| `holiday-ornament-round-photo-r2` | Accept both | 5 / 5 / 4 | Honest empty photo opening/recess, balanced leafy decoration and complete name. |
| `skull-keychain-loop-r1` | Accept both | 5 / 5 / 4 | Rounded skull, separate rounded teeth, clean smile and visibly open joined ring. |
| `skull-keychain-engraved-r1` | Accept both | 4 / 5 / 4 | Intentionally single-color recessed face remains visible through relief/shadows; no invented dark inlay. |
| `skull-keychain-large-r1` | Accept both | 5 / 5 / 4 | Broad head, strong eye/smile contrast, rounded tooth row and complete loop. |
| `skeleton-figure-fused-r1` | Accept both | 4 / 5 / 4 | Complete honest flat-back figure; crisp pinstripes and connected anatomy. No unsupported standing pose. |
| `skeleton-figure-threaded-r1` | Accept both | 5 / 5 / 4 | Actual separated head, neck and collar/torso arrangement exposes assembly without fabricated parts. |
| `skeleton-figure-flex-r1` | Accept both | 5 / 5 / 4 | Actual captured-joint figure, complete limbs and rounded expressive head; gaps remain visible. |
| `holiday-gift-box-present-r1` | Accept both | 5 / 5 / 4 | Coherent wrapped parcel, raised cross bands, dimensional bow and separate lid seam; complete shape. |
| `winter-scene-kit-reindeer-sleigh-r1` | Accept both | 5 / 5 / 5 | Recognizable rounded antlered deer, colored nose, curled sleigh runners and backed presents. Description discloses craft adhesive. |
| `christmas-tree-layered-r1` | Accept both | 5 / 5 / 4 | Scalloped overlapping boughs, complete star and base; upper view exposes tier shapes without clipping. |
| `holiday-countdown-tree-r1` | Accept both | 5 / 5 / 4 | All 24 readable numbered tiles, marker, spare tile, frame and real stand; detail remains truthful to the assembled display. |
| `holiday-flexi-reindeer-r1` | Accept both | 5 / 5 / 4 | Clean cream belly/bib, hoof caps, continuous smile and visible segment gaps. Root supplies independent approval of this reviewer's authored geometry. |
| `holiday-spinner-star-r1` | Accept both | 5 / 5 / 4 | Complete star frame, nested rings and center star with visible moving gaps. Root supplies independent approval of this reviewer's authored geometry. |

Remaining current gallery pairs also retain the earlier reviewed corrections: distinct route outlines/deep Interstate blue/upright actual rear views, clear Wi-Fi QR reservations, flat sign-only plaques, exposed card well and 24-pocket magnetic underside. No new required revision emerged from their regenerated views.

No new slices or physical samples were performed in this integration review. It does not establish print fit, joint release, strength, QR scan success or real finish. Existing recorded slice evidence retains its original scope; browser/photographic views do not expand it. No geometry, render recipe or product image was edited during this review.

## Final integration verification

- Clean unit/contract rerun: 1,923 passed, zero failed.
- Full browser run: 739 passed, 7 skipped, 7 failed while media/assets were being finalized or because of stale assertions; its terminal failure reporting also encountered a Windows output error. All seven affected cases were rerun against the frozen final build and passed; pytest lastfailed is empty. The 23 homepage/shop/icon checks also passed after the homepage fix.
- Final accessibility audit after the homepage fix: 289/289 passed.
- Final catalogue build, asset versioning, static validation and architecture checks passed. Handbook build/check and all four documentation contracts passed.
- Model geometry is unchanged by the homepage and browser-test compatibility fixes.
