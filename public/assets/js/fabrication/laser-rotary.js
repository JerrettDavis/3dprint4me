// Rotary wrap designs for the xTool RA3 (design only, millimetres).
//
// The rotary engraves artwork that is drawn FLAT: its width is the unrolled circumference
// (pi x diameter) and its height runs along the cylinder axis. The operator enters the real
// diameter in xTool Studio. Two generators:
//   - makeRotaryBand: a seamless repeating band. The motif count is snapped to an integer so the
//     pattern closes exactly around the circumference, and nothing touches the seam.
//   - makeRotaryQr: a QR code on a curved surface. A code wrapped around a cylinder is foreshortened
//     towards its edges, so the angular span is limited: warn past 30 degrees each side of centre,
//     refuse past 60. These thresholds are provisional; run a physical scan test on a real cylinder.
// No machine parameters appear here (see contract.js). Diameter ranges come from xTool's published
// RA3 figures and are not measured on the owner's unit.
import { FABRICATION_SCHEMA } from "./contract.js?v=fcbfe42dd894f70b";
import { rowRuns, QR_LASER } from "./laser-qr-tag.js?v=fcbfe42dd894f70b";

// RA3 diameter ranges by mode, xTool support (RA3 user guide and P3 FAQ). Sphere mode is for balls,
// not cylinders, so it is not offered. Tumblers 55-130 mm need the height-extension module in chuck mode.
export const RA3_MODES = Object.freeze({
  chuck: Object.freeze({ label: "Jaw chuck", min: 1, max: 130 }),
  roller: Object.freeze({ label: "Roller", min: 3, max: 198 }),
  ring: Object.freeze({ label: "Ring", min: 11, max: 70 })
});
export const ROTARY = Object.freeze({
  minBandMm: 2, maxBandMm: 150,  // provisional length along the axis; confirm against the support module and the bed
  warnHalfAngleDeg: 30, maxHalfAngleDeg: 60,
  seamMarginMm: 1.5, minMotifMm: 2, maxMotifs: 400
});

const finite = v => typeof v === "number" && Number.isFinite(v);
function need(v, lo, hi, name) {
  if (!finite(v) || v < lo || v > hi) throw new Error(`${name}: expected ${lo} to ${hi}`);
  return v;
}
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

function target(mode, diameter) {
  const m = RA3_MODES[mode];
  if (!m) throw new Error("mode: expected chuck, roller or ring");
  need(diameter, m.min, m.max, `diameter for ${m.label} mode`);
  return { circumference: Math.PI * diameter, mode: m };
}

/** Seamless repeating band. `motifMm` is the target pitch; the real pitch is circumference / count. */
export function makeRotaryBand({ diameter, mode = "roller", heightMm = 10, motifMm = 6, motif = "bars", title = "Rotary band" } = {}) {
  const { circumference } = target(mode, diameter);
  need(heightMm, ROTARY.minBandMm, ROTARY.maxBandMm, "band height");
  need(motifMm, ROTARY.minMotifMm, circumference, "motif width");
  if (!["bars", "diamonds"].includes(motif)) throw new Error("motif: expected bars or diamonds");
  const count = Math.max(1, Math.round(circumference / motifMm));
  if (count > ROTARY.maxMotifs) throw new Error(`motif width gives ${count} repeats; at most ${ROTARY.maxMotifs}`);
  const pitch = circumference / count;
  const h = heightMm, regions = [];
  for (let i = 0; i < count; i++) {
    const x0 = i * pitch, mid = x0 + pitch / 2;
    // Each motif sits inside its own pitch cell with a quarter-pitch gap, so none touches the seam or its neighbour.
    const a = x0 + pitch * 0.15, b = x0 + pitch * 0.85;
    regions.push({ id: `m${i + 1}`, polygon: motif === "bars" ? [[a, 0], [b, 0], [b, h], [a, h]] : [[mid, 0], [b, h / 2], [mid, h], [a, h / 2]] });
  }
  return {
    title: String(title).slice(0, 100), units: "mm", diameter, mode, circumference, width: circumference, height: h,
    count, pitch, regions,
    warnings: [`Design geometry only. Set the diameter to ${diameter} mm in xTool Studio and run a test on a spare cylinder first.`]
  };
}

/** QR code on a cylinder. `matrix` is boolean[][]; the code is centred on the circumference. */
export function makeRotaryQr({ matrix, diameter, mode = "roller", moduleMm = 0.5, heightMm = null, title = "Rotary QR" } = {}) {
  const { circumference } = target(mode, diameter);
  if (!Array.isArray(matrix) || matrix.length < 21 || matrix.length > 177 || !matrix.every(r => Array.isArray(r) && r.length === matrix.length)) throw new Error("QR matrix must be 21 to 177 modules square");
  const n = matrix.length, q = QR_LASER.quietModules;
  const m = need(moduleMm, QR_LASER.minModuleMm, 5, "module size");
  const side = n * m, span = (n + 2 * q) * m;      // the quiet zone must stay on bare cylinder
  const halfAngle = (span / 2) / (diameter / 2);   // radians from the centre line to the quiet-zone edge
  const deg = halfAngle * 180 / Math.PI;
  if (span > circumference - 2 * ROTARY.seamMarginMm) throw new Error("The QR code and its quiet zone do not fit around the circumference");
  if (deg > ROTARY.maxHalfAngleDeg) throw new Error(`The code spans ${(2 * deg).toFixed(0)} degrees of the cylinder; past ${2 * ROTARY.maxHalfAngleDeg} it will not scan. Use a smaller module, shorter content or a larger diameter.`);
  const h = heightMm ?? span;
  need(h, span, ROTARY.maxBandMm, "artwork height");
  const warnings = ["Design geometry only. Set the diameter in xTool Studio and run a physical scan test on a real cylinder before relying on it."];
  if (m < QR_LASER.comfortModuleMm) warnings.push(`Module size ${m.toFixed(2)} mm is marginal; ${QR_LASER.comfortModuleMm} mm or more is safer.`);
  if (deg > ROTARY.warnHalfAngleDeg) warnings.push(`The code spans ${(2 * deg).toFixed(0)} degrees of the cylinder, so edge modules are foreshortened; scanning is unreliable until tested.`);
  const x0 = circumference / 2 - side / 2, y0 = (h - side) / 2;
  const regions = rowRuns(matrix).map((run, i) => {
    const ax = x0 + run.c0 * m, bx = x0 + run.c1 * m, ay = y0 + run.r * m;
    return { id: `m${i + 1}`, polygon: [[ax, ay], [bx, ay], [bx, ay + m], [ax, ay + m]] };
  });
  return { title: String(title).slice(0, 100), units: "mm", diameter, mode, circumference, width: circumference, height: h, moduleMm: m, modules: n, spanDegrees: 2 * deg, regions, warnings };
}

/** One SVG whose width is the unrolled circumference, so Studio places it at the true scale. */
export function rotarySvg(d) {
  const outline = `<rect width="${d.width.toFixed(3)}" height="${d.height}" fill="none" stroke="#888" stroke-width="0.1"/>`;
  const poly = d.regions.map(r => `M${r.polygon.map(([x, y]) => `${x.toFixed(3)} ${y.toFixed(3)}`).join("L")}Z`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${d.width.toFixed(3)}mm" height="${d.height}mm" viewBox="0 0 ${d.width.toFixed(3)} ${d.height}"><title>${esc(d.title)}</title>${outline}<path id="art" fill="black" d="${poly}"/></svg>`;
}

export function rotaryResult(d, { generatorId = "laser-rotary", generatorVersion = 1, parameters = {} } = {}) {
  return {
    schema: FABRICATION_SCHEMA, generatorId, generatorVersion, process: "laser-marking", units: "mm",
    parameters: { diameter: d.diameter, mode: d.mode, ...parameters }, geometry: { regions: d.regions },
    artifacts: [{ filename: "rotary-wrap.svg", mediaType: "image/svg+xml", role: "design" }],
    recipeRefs: [], warnings: d.warnings
  };
}
