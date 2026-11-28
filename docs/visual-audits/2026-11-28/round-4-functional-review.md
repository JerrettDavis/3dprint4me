# Corrected functional offerings — independent visual review

Reviewed 2026-11-28 by the sculptural reviewer, who did not author these functional builders or presentation changes. Baseline: `functional-review.md` and the mantel finding in `christmas-review.md` in this directory. Every accepted image below was actually opened at its original 1200×900 resolution. Source corroboration follows the visual inspection; tests alone are not visual approval.

Final decision: **14/14 accepted views; no required correction remains in this set.** Reopened all six final production route images after the named-preset color and rigid rear-pose corrections. I-95 now has deep highway blue; all three rear inscriptions read upright with real QR geometry visible. The route paths below point to those final production renders, not the superseded first correction.

Ratings are Accuracy / Fidelity / Appeal, each 1–5. These functional objects are assessed for accurate form, honest feature presentation and readability; cuteness is not a requirement. Image paths below are relative to this audit directory.

| View | Decision | Rating | Exact image | Visual evidence |
|---|---|---|---|---|
| Route 66 hero | Accept | 5 / 5 / 4 | `../product-renders/catalogue-route-shield-route-66-r1.png` | Recognizable U.S.-route scalloped contour, plain white field, strong black ROUTE 66 and perimeter. Interstate split and square lower branding stem are gone. |
| Route 66 rear | Accept | 5 / 5 / 4 | `../product-renders/catalogue-route-shield-route-66-r1-detail.png` | Actual QR is clearly separated from the upright, complete 100 Years on the Mother Road / 1926-2026 / Tulsa, OK inscription. Text reads normally and the full correct contour remains visible. |
| I-95 hero | Accept | 5 / 5 / 4 | `../product-renders/catalogue-route-shield-i-95-r1.png` | Correct Interstate contour, deep highway blue lower field, red upper field, clean white perimeter and readable raised INTERSTATE 95. Lower square stem is gone. |
| I-95 rear | Accept | 5 / 5 / 4 | `../product-renders/catalogue-route-shield-i-95-r1-detail.png` | Actual rear QR and upright Interstate 95 / Maine to Florida inscription are completely visible and readable. Real shield silhouette is preserved. |
| US 101 hero | Accept | 5 / 5 / 4 | `../product-renders/catalogue-route-shield-us-101-r1.png` | U.S.-route contour, uninterrupted white field, large readable black 101 and black perimeter. No Interstate color division or lower rectangular stem. |
| US 101 rear | Accept | 5 / 5 / 4 | `../product-renders/catalogue-route-shield-us-101-r1-detail.png` | Full upright US Route 101 / Olympia to Los Angeles inscription above the actual black-on-white QR, with ample visible clear separation and correct U.S.-route outline. |
| Wi-Fi placard | Accept | 5 / 5 / 4 | `renders/catalogue-wifi-tag-placard-r1.png` | Strong black-on-white code with clear surrounding white margin. WIFI and GUEST WI-FI remain complete and readable, separated from code. |
| Wi-Fi keychain | Accept | 5 / 5 / 4 | `renders/catalogue-wifi-tag-keychain-r1.png` | Visible quiet white perimeter around code, smoothly connected ring and open hole. Correctly has no label in this text-disabled configuration. |
| Wi-Fi card | Accept | 5 / 5 / 4 | `renders/catalogue-wifi-tag-card-r1.png` | Clear code-to-edge and code-to-label separation. WIFI and two-line GUEST WI-FI remain readable; rounded card shape is intact. |
| Countdown mantel | Accept | 4 / 5 / 4 | `renders/holiday-countdown-mantel.png` | Continuous slim gold outer molding, lower framed title rail and crown make the green board look finished. All 24 cream numbered tiles read clearly. Outer frame does not cross open tracks or tile lift paths. Large green side margins remain a deliberate balanced plaque composition, not unfinished edges. |
| Display sign-only hero | Accept | 5 / 5 / 4 | `renders/catalogue-display-sign-sign-only-r1.png` | Actual thin plaque lies flat on its back. Raised border, full business/contact text and QR are visible. The unsupported standing pose is gone. |
| Display sign-only detail | Accept | 5 / 5 / 4 | `renders/catalogue-display-sign-sign-only-r1-detail.png` | Face-on flat-plaque detail gives complete readable text and QR without inventing a holder or mounting fixture. |
| Display starter detail | Accept | 5 / 5 / 4 | `renders/catalogue-display-sign-starter-r1-detail.png` | Elevated three-quarter view exposes real card well depth, front access notch, side walls and engagement of the standing sign. Business/contact/QR copy remains readable. |
| Magnetic Gridfinity underside | Accept | 5 / 5 / 4 | `renders/catalogue-gridfinity-base-magnetic-r1-detail.png` | True underside displays 24 recessed circular magnet pockets, countable as six columns by four rows. No invented inserted magnets. Recess shading communicates pocket depth and surrounding base thickness. |

## Source corroboration and limits

- Wi-Fi builder uses `QUIET = 4`, plus `QUIET_PAD = 1` mm for the unframed layout. Framed size explicitly reserves the four-module zone separately from frame gap and frame width. Labels/dividers occupy separate reserved regions, and `QR_FLOOR_MODULE_MM` remains enforced. These facts support the visible clear margins; no live scan or phone-join success is claimed.
- New road-shield profiles omit the legacy lower-edge maker-mark geometry entirely (`if (!layout.profile)` in the builder). Therefore this review does not approve the orientation of the still-preserved legacy badge maker mark, which is outside the three named road-profile recipes.
- Mantel builder adds a genuine rounded perimeter ring outside existing tile tracks; it is modeled trim, not a decorative render overlay. Image approval does not establish the force needed to release tiles or fit the stand.
- Magnetic pocket view demonstrates the modeled recesses and count. It does not certify real magnet interference, pocket bridge quality or a physical Gridfinity fit.
- Product text uses the configured block typeface. The intentional pixel shapes are not missing geometry. Rendered QR contrast and spacing are useful visual evidence, not a scan certification.

## Flexi/spinner verification handoff

These builders were authored by this reviewer and are **not self-approved visually**. Independent reviewer `sculpted_flexi_build` accepted final round-5 deer (5 / 5 / 4), round-4 gingerbread and snowman; root/other reviewer accepted the spinner corrections. Final frozen family verification: `flexi-spinner-round5-family.log`, **33/33 pass**, exit 0, 260800.9179 ms, including the 204-model sweep. Focused pair: `flexi-round5-focused.log`, **21/21 pass**, exit 0. The new narrow-U regression first failed the prior beaded smile, then passed the continuous offset-strip smile.
