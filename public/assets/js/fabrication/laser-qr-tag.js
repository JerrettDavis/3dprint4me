// Laser-marked QR tag geometry (design only, millimetres).
//
// Takes an already-encoded QR module matrix (the caller uses the repo's qrcode-generator, so this
// module stays import-free and runs in the browser, on the server and in tests) and lays it out on
// a round blank. Dark modules are the marked regions; the quiet zone and everything else stay
// unmarked. Scan polarity (marked-dark-on-lighter-metal) depends on the physical material, so the
// result always warns that a physical scan test is required. Never advertise it as scannable
// until one has been done. No machine parameters appear here.
import { FABRICATION_SCHEMA } from "./contract.js?v=fcbfe42dd894f70b";
import { pointPolygonDistance } from "./geometry.js?v=fcbfe42dd894f70b";

export const QR_LASER = Object.freeze({
  quietModules: 4,        // QR specification quiet zone, in modules
  minModuleMm: 0.25,      // provisional floor for a reliably resolved mark; confirm by physical test
  comfortModuleMm: 0.4,   // provisional comfortable module size
  minBlankMm: 10, maxBlankMm: 100,
  edgeReserveMm: 1.5
});

const finite = v => typeof v === "number" && Number.isFinite(v);
function need(v, lo, hi, name) {
  if (!finite(v) || v < lo || v > hi) throw new Error(`${name}: expected ${lo} to ${hi}`);
  return v;
}

function validateMatrix(matrix) {
  if (!Array.isArray(matrix) || matrix.length < 21 || matrix.length > 177) throw new Error("QR matrix must be 21 to 177 modules square");
  const n = matrix.length;
  if (!matrix.every(row => Array.isArray(row) && row.length === n)) throw new Error("QR matrix must be square");
  return n;
}

/** Merge each row's horizontal runs of dark modules into rectangles to keep the region count small. */
export function rowRuns(matrix) {
  const runs = [];
  matrix.forEach((row, r) => {
    let start = -1;
    for (let c = 0; c <= row.length; c++) {
      const dark = c < row.length && row[c];
      if (dark && start < 0) start = c;
      if (!dark && start >= 0) { runs.push({ r, c0: start, c1: c }); start = -1; }
    }
  });
  return runs;
}

/**
 * Build a QR tag. `matrix` is boolean[][] (true = dark). `moduleMm` sets the physical module size;
 * omit it to use the largest size that fits the blank with the quiet zone and edge reserve.
 * `hole` is an optional attachment hole { diameter, edgeOffset, keepOut } at the top edge.
 */
export function makeQrTag({ matrix, blank = 30, moduleMm = null, hole = { diameter: 3, edgeOffset: 2, keepOut: 1 }, title = "QR tag" } = {}) {
  const n = validateMatrix(matrix);
  need(blank, QR_LASER.minBlankMm, QR_LASER.maxBlankMm, "blank diameter");
  
  let holeSpec = null;
  if (hole) {
    need(hole.diameter, 1, blank / 3, "hole diameter"); need(hole.edgeOffset, 0.5, blank / 4, "hole edge offset"); need(hole.keepOut, 0, 10, "hole keep-out");
    holeSpec = { diameter: hole.diameter, keepOut: hole.keepOut, x: 0, y: -(blank / 2 - hole.edgeOffset - hole.diameter / 2) };
  }

  // The quiet zone is blank material around the code. Scanners see whatever is beyond the blank (a
  // table, a hand) as potentially dark, and a through-hole is dark too, so the WHOLE quiet-zone
  // square must stay on the blank, inside the edge reserve and clear of the hole. Size the code to
  // that square, not to the dark modules alone.
  const limit = blank / 2 - QR_LASER.edgeReserveMm;
  const q = QR_LASER.quietModules;
  const fitCircle = (2 * limit) / (Math.SQRT2 * (n + 2 * q));
  const fitHole = holeSpec ? (Math.abs(holeSpec.y) - holeSpec.diameter / 2) / (n / 2 + q) : Infinity;
  const m = moduleMm ?? Math.floor(Math.min(fitCircle, fitHole, 2) * 1000) / 1000;
  need(m, 0.01, 5, "module size");
  const warnings = ["Design geometry only. Polarity and scanning depend on the material; run a physical scan test before use."];
  if (m < QR_LASER.minModuleMm) throw new Error(`Module size ${m.toFixed(3)} mm is below the ${QR_LASER.minModuleMm} mm floor. Shorten the content or use a larger blank.`);
  if (m < QR_LASER.comfortModuleMm) warnings.push(`Module size ${m.toFixed(2)} mm is marginal; ${QR_LASER.comfortModuleMm} mm or more is safer.`);

  const side = n * m;
  const half = side / 2;
  const regions = rowRuns(matrix).map((run, i) => {
    const x0 = -half + run.c0 * m, x1 = -half + run.c1 * m, y0 = -half + run.r * m, y1 = y0 + m;
    return { id: `m${i + 1}`, polygon: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] };
  });

  const quietHalf = (n / 2 + q) * m;
  if (Math.hypot(quietHalf, quietHalf) > limit + 1e-9) throw new Error("QR code and its quiet zone exceed the blank edge reserve");
  if (holeSpec) {
    // Distance from the hole centre to the quiet-zone square, and to every marked region.
    const square = [[-quietHalf, -quietHalf], [quietHalf, -quietHalf], [quietHalf, quietHalf], [-quietHalf, quietHalf]];
    if (pointPolygonDistance([holeSpec.x, holeSpec.y], square) < holeSpec.diameter / 2 - 1e-9) throw new Error("The attachment hole intrudes on the QR quiet zone");
    for (const r of regions) if (pointPolygonDistance([holeSpec.x, holeSpec.y], r.polygon) < holeSpec.diameter / 2 + holeSpec.keepOut - 1e-9) throw new Error("QR code intrudes on the attachment hole keep-out");
  }
  const quiet = QR_LASER.quietModules * m;

  return { title: String(title).slice(0, 100), units: "mm", blank, moduleMm: m, modules: n, quietZoneMm: quiet, hole: holeSpec, regions, warnings };
}

export function tagSvg(tag) {
  const size = tag.blank;
  const parts = [`<circle r="${size / 2}" fill="none" stroke="#888" stroke-width="0.1"/>`];
  if (tag.hole) parts.push(`<circle cx="${tag.hole.x}" cy="${tag.hole.y}" r="${tag.hole.diameter / 2}" fill="none" stroke="#888" stroke-width="0.1"/>`);
  const d = tag.regions.map(r => `M${r.polygon[0][0].toFixed(4)} ${r.polygon[0][1].toFixed(4)}H${r.polygon[1][0].toFixed(4)}V${r.polygon[2][1].toFixed(4)}H${r.polygon[0][0].toFixed(4)}Z`).join("");
  parts.push(`<path id="qr" fill="black" d="${d}"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}mm" height="${size}mm" viewBox="${-size / 2} ${-size / 2} ${size} ${size}"><title>${String(tag.title).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)}</title>${parts.join("")}</svg>`;
}

/** Wrap as a public-safe result: design geometry and an SVG, no machine parameters. */
export function tagResult(tag, { generatorVersion = 1, parameters = {} } = {}) {
  return {
    schema: FABRICATION_SCHEMA, generatorId: "laser-qr-tag", generatorVersion, process: "laser-marking", units: "mm",
    parameters, geometry: { regions: tag.regions },
    artifacts: [{ filename: "qr-tag.svg", mediaType: "image/svg+xml", role: "design" }],
    recipeRefs: [], warnings: tag.warnings
  };
}
