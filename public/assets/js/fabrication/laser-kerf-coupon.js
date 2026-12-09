// Kerf and joint-fit test coupon (design only, millimetres).
//
// A column of finger-joint pairs, each drawn with a different kerf compensation. The operator cuts
// it in the real material and finds the pair that press-fits; that kerf value is then used for
// laser-box.js. Within a pair, piece A has fingers and piece B has the complementary notches. A
// finger is drawn `kerf` wider and a notch `kerf` narrower than nominal, so a pair fits exactly
// when the drawn kerf equals the machine's real kerf. Labels are plain text in an engraving
// colour, not cut geometry. No machine parameters appear here.
import { FABRICATION_SCHEMA } from "./contract.js?v=60647b6a975ef113";
import { alternating, panelPolygon } from "./laser-box.js?v=60647b6a975ef113";

export const COUPON_LIMITS = Object.freeze({ minPairs: 2, maxPairs: 12, maxKerf: 0.5, minThickness: 1, maxThickness: 10, fingers: 5, pieceWidth: 30, pieceHeight: 14, gapMm: 3, labelMm: 4 });

const finite = v => typeof v === "number" && Number.isFinite(v);
function need(v, lo, hi, name) {
  if (!finite(v) || v < lo || v > hi) throw new Error(`${name}: expected ${lo} to ${hi}`);
  return v;
}
const esc = s => String(s).replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);

/** Kerf values from `start` in `step` increments, rounded to 0.001 mm. */
export function kerfSeries({ start = 0, step = 0.05, count = 6 } = {}) {
  need(count, COUPON_LIMITS.minPairs, COUPON_LIMITS.maxPairs, "pair count");
  need(start, 0, COUPON_LIMITS.maxKerf, "start kerf");
  need(step, 0.005, 0.2, "kerf step");
  const out = Array.from({ length: count }, (_, i) => Math.round((start + i * step) * 1000) / 1000);
  if (out[out.length - 1] > COUPON_LIMITS.maxKerf + 1e-9) throw new Error(`kerf series exceeds ${COUPON_LIMITS.maxKerf} mm`);
  return out;
}

/** One strip. The joint edge is the bottom edge; fingers start full on A and notched on B. */
function piece(thickness, kerf, withFingers) {
  const { fingers, pieceWidth: w, pieceHeight: h } = COUPON_LIMITS;
  const flat = L => [{ len: L, d: 0 }];
  const bottom = alternating(fingers, w / fingers, withFingers ? 0 : thickness, thickness);
  return panelPolygon(w, h, thickness, { bottom, right: flat(h), top: flat(w), left: flat(h) }, kerf);
}

export function makeKerfCoupon({ thickness = 3, series = kerfSeries(), title = "Kerf coupon" } = {}) {
  need(thickness, COUPON_LIMITS.minThickness, COUPON_LIMITS.maxThickness, "thickness");
  if (!Array.isArray(series) || series.length < COUPON_LIMITS.minPairs || series.length > COUPON_LIMITS.maxPairs) throw new Error("series: expected 2 to 12 kerf values");
  series.forEach(k => need(k, 0, COUPON_LIMITS.maxKerf, "kerf"));
  if (new Set(series).size !== series.length) throw new Error("series: kerf values must be distinct");
  const { pieceWidth: w, pieceHeight: h, gapMm: gap, labelMm } = COUPON_LIMITS;
  const pad = COUPON_LIMITS.maxKerf; // outlines grow by up to kerf outward; reserve it
  const rowH = h + pad + gap + labelMm;
  const pairs = series.map((kerf, i) => {
    const y = i * rowH + labelMm;
    const a = piece(thickness, kerf, true).map(([x, py]) => [x, py + y]);
    const b = piece(thickness, kerf, false).map(([x, py]) => [x + w + pad + gap, py + y]);
    return { index: i + 1, kerf, a, b, labelY: y - 0.8 };
  });
  return {
    title: String(title).slice(0, 100), units: "mm", thickness, series: [...series], pairs,
    width: 2 * (w + pad) + gap, height: series.length * rowH,
    warnings: ["Design geometry only. Cut it in the production material, assemble each pair dry and record the pair that press-fits; use that kerf value for boxes."]
  };
}

export function couponSvg(c) {
  const d = poly => `M${poly.map(([x, y]) => `${x.toFixed(3)} ${y.toFixed(3)}`).join("L")}Z`;
  const body = c.pairs.map(p =>
    `<path id="a${p.index}" fill="none" stroke="#f00" stroke-width="0.1" d="${d(p.a)}"/>` +
    `<path id="b${p.index}" fill="none" stroke="#f00" stroke-width="0.1" d="${d(p.b)}"/>` +
    `<text x="0" y="${p.labelY.toFixed(2)}" font-size="3" fill="#00f">${p.index}: ${p.kerf.toFixed(3)} mm</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${c.width}mm" height="${c.height}mm" viewBox="0 0 ${c.width} ${c.height}"><title>${esc(c.title)}</title>${body.join("")}</svg>`;
}

export function couponResult(c, { generatorVersion = 1, parameters = {} } = {}) {
  return {
    schema: FABRICATION_SCHEMA, generatorId: "laser-kerf-coupon", generatorVersion, process: "laser-cutting", units: "mm",
    parameters,
    geometry: { regions: c.pairs.flatMap(p => [{ id: `a${p.index}`, polygon: p.a }, { id: `b${p.index}`, polygon: p.b }]) },
    artifacts: [{ filename: "kerf-coupon.svg", mediaType: "image/svg+xml", role: "design" }],
    recipeRefs: [], warnings: c.warnings
  };
}
