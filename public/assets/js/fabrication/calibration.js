// Laser calibration job geometry (operator tooling). All distances are millimetres.
//
// Ported from the fabrication handoff prototype and tightened: every region vertex is checked
// against the blank edge and a real attachment-hole keep-out, and an orientation marker is part of
// the job so photographed results can be mapped back to cells. Recipes and geometry stay separate:
// a profile is data supplied by the operator, never a published or "qualified" color.
//
// No imports: pure functions for the browser, the server and tests. Lab presets and photos live in
// the private operator store, not here.
import { pointPolygonDistance } from "./geometry.js?v=f9b7e8a239dd2d15";

export const CALIBRATION_SCHEMA = "3dprint4me.fabrication.calibration/v1";
export const MODES = Object.freeze({ fill: "FILL_VECTOR_ENGRAVING", color: "COLOR_FILL_ENGRAVE" });
export const LASERS = Object.freeze(["MOPA", "blue diode"]);
const MAX_PROFILES = 144;
const PLANE_MM = 220; // nominal F2 Ultra work plane

const clone = value => JSON.parse(JSON.stringify(value));
const fmt = n => Number(n.toFixed(7));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]);

function need(value, lo, hi, name) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < lo || value > hi) throw new Error(`${name}: expected ${lo} to ${hi}`);
  return value;
}

/** Validate one laser profile. Returns the profile unchanged or throws. */
export function validateProfile(p) {
  if (!LASERS.includes(p?.laser)) throw new Error("Unsupported laser");
  if (!Object.values(MODES).includes(p.mode) || (p.laser === "blue diode" && p.mode !== MODES.fill)) throw new Error("Unsupported processing mode");
  need(p.power_percent, 0.1, 100, "power");
  need(p.speed_mm_s, 1, 10000, "speed");
  need(p.lines_cm, 10, 5000, "density");
  need(p.passes, 1, 1, "passes (single pass only)");
  if (p.laser === "MOPA") {
    need(p.frequency_khz, 1, 1000, "frequency");
    need(p.pulse_ns, 1, 500, "pulse width");
  }
  return p;
}

export function area(points) {
  return Math.abs(points.reduce((sum, p, i) => {
    const q = points[(i + 1) % points.length];
    return sum + p[0] * q[1] - p[1] * q[0];
  }, 0)) / 2;
}

const arc = (r, a, b) => Array.from({ length: 33 }, (_, j) => [r * Math.cos(a + (b - a) * j / 32), r * Math.sin(a + (b - a) * j / 32)]);

function gridRegions(profiles, { columns, cell, gap }) {
  need(columns, 1, 12, "columns");
  if (!Number.isInteger(columns)) throw new Error("Integer columns required");
  need(cell, 0.5, 20, "cell");
  need(gap, 0.2, 10, "gap");
  const rows = Math.ceil(profiles.length / columns);
  const width = Math.min(columns, profiles.length) * (cell + gap) - gap;
  const height = rows * (cell + gap) - gap;
  const regions = profiles.map((profile, i) => {
    const x = (i % columns) * (cell + gap) - width / 2;
    const y = Math.floor(i / columns) * (cell + gap) - height / 2;
    return { id: `${String.fromCharCode(65 + Math.floor(i / columns))}${(i % columns) + 1}`, profile: clone(profile), polygon: [[x, y], [x + cell, y], [x + cell, y + cell], [x, y + cell]] };
  });
  return { regions, width, height };
}

function radialRegions(profiles, { rings, diameter, gap, limit }) {
  need(rings, 1, 6, "rings");
  if (!Number.isInteger(rings) || profiles.length % rings) throw new Error("Profile count must divide evenly into rings");
  need(diameter, 5, 2 * limit, "wheel diameter");
  need(gap, 0.2, 2, "gap");
  const sectors = profiles.length / rings;
  if (sectors < 3 || sectors > 24) throw new Error("Use 3 to 24 sectors per ring");
  const outer = diameter / 2, inner = outer * 0.23, dr = (outer - inner) / rings, da = 2 * Math.PI / sectors;
  if (dr <= gap || inner * da <= gap) throw new Error("Radial gaps exceed available sector width");
  const regions = profiles.map((profile, i) => {
    const r = Math.floor(i / sectors), s = i % sectors;
    const ri = inner + r * dr + gap / 2, ro = inner + (r + 1) * dr - gap / 2;
    const a = -Math.PI / 2 + s * da, b = a + da;
    const polygon = [...arc(ro, a + gap / (2 * ro), b - gap / (2 * ro)), ...arc(ri, b - gap / (2 * ri), a + gap / (2 * ri))];
    return { id: `${String.fromCharCode(65 + r)}${s + 1}`, profile: clone(profile), polygon };
  });
  return { regions, width: diameter, height: diameter };
}

/**
 * Build a calibration job. The blank is a disc centred at (centerX, centerY). An optional attachment
 * hole sits at the top edge (negative Y in artwork space), and every region vertex must clear both
 * the blank edge reserve and the hole keep-out. Throws on any violation.
 */
export function makeJob({ profiles, layout = "grid", columns = 4, cell = 3.5, gap = 1, diameter = 22, rings = 3, edgeReserve = 2, blank = 30,
  hole = { diameter: 3, edgeOffset: 2, keepOut: 1 }, title = "Laser calibration", centerX = 110, centerY = 110 } = {}) {
  if (!Array.isArray(profiles) || profiles.length < 1 || profiles.length > MAX_PROFILES) throw new Error(`Use 1 to ${MAX_PROFILES} profiles`);
  profiles.forEach(validateProfile);
  if (new Set(profiles.map(p => p.laser)).size !== 1) throw new Error("Use a single laser per test job");
  need(blank, 10, 100, "blank diameter");
  need(edgeReserve, 0, blank / 3, "edge reserve");
  need(centerX, 0, PLANE_MM, "machine center X");
  need(centerY, 0, PLANE_MM, "machine center Y");
  const limit = blank / 2 - edgeReserve;

  let holeSpec = null;
  if (hole) {
    need(hole.diameter, 1, blank / 3, "hole diameter");
    need(hole.edgeOffset, 0.5, blank / 4, "hole edge offset");
    need(hole.keepOut, 0, 10, "hole keep-out");
    holeSpec = { diameter: hole.diameter, keepOut: hole.keepOut, x: 0, y: -(blank / 2 - hole.edgeOffset - hole.diameter / 2) };
  }

  const built = layout === "grid" ? gridRegions(profiles, { columns, cell, gap })
    : layout === "radial" ? radialRegions(profiles, { rings, diameter, gap, limit })
      : (() => { throw new Error("Unknown layout"); })();
  const { regions, width, height } = built;

  for (const r of regions) {
    for (const [x, y] of r.polygon) if (Math.hypot(x, y) > limit + 1e-9) throw new Error(`Region ${r.id} exceeds the blank edge reserve`);
    // Distance to the filled polygon, not just its vertices: a wide edge can pass under the hole.
    if (holeSpec && pointPolygonDistance([holeSpec.x, holeSpec.y], r.polygon) < holeSpec.diameter / 2 + holeSpec.keepOut - 1e-9) throw new Error(`Region ${r.id} intrudes on the attachment hole keep-out`);
  }
  if (centerX - blank / 2 < 0 || centerY - blank / 2 < 0 || centerX + blank / 2 > PLANE_MM || centerY + blank / 2 > PLANE_MM) throw new Error("Blank exceeds nominal F2 Ultra plane");

  // Orientation marker: a small notch triangle just inside the rim opposite the hole (bottom), unmarked
  // by any laser profile. It is reference artwork, so the SVG draws it as an outline, not a region.
  const my = blank / 2 - Math.max(0.8, edgeReserve / 2);
  const orientationMarker = [[0, my], [-0.7, my - 1.2], [0.7, my - 1.2]];

  return { schema: CALIBRATION_SCHEMA, title: String(title).slice(0, 100), units: "mm", process: "laser-marking", layout, blank, centerX, centerY, width, height, hole: holeSpec, orientationMarker, regions };
}

/** Ideal scan seconds only. Real chargeable time must come from measured runs. */
export function estimate(job) {
  return job.regions.reduce((sum, r) => sum + area(r.polygon) * r.profile.lines_cm / 10 / r.profile.speed_mm_s * r.profile.passes, 0);
}

const pathData = points => points.map((p, i) => `${i ? "L" : "M"}${fmt(p[0])} ${fmt(p[1])}`).join(" ") + " Z";

export function svg(job) {
  const size = job.blank;
  const parts = [`<circle r="${fmt(size / 2)}" fill="none" stroke="#888" stroke-width="0.1"/>`];
  if (job.hole) parts.push(`<circle cx="${fmt(job.hole.x)}" cy="${fmt(job.hole.y)}" r="${fmt(job.hole.diameter / 2)}" fill="none" stroke="#888" stroke-width="0.1"/>`);
  parts.push(`<path id="orientation-marker" d="${pathData(job.orientationMarker)}" fill="none" stroke="#888" stroke-width="0.1"/>`);
  for (const r of job.regions) parts.push(`<path id="${esc(r.id)}" fill="black" d="${pathData(r.polygon)}"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}mm" height="${size}mm" viewBox="${-size / 2} ${-size / 2} ${size} ${size}"><title>${esc(job.title)}</title>${parts.join("")}</svg>`;
}

export const manifest = job => JSON.stringify(job, null, 2);

const csvQuote = v => `"${String(v ?? "").replaceAll('"', '""')}"`;
// Spreadsheet formula injection guard for operator-entered text.
const safeCell = v => (typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v);

export function csv(job) {
  const keys = ["cell", "laser", "mode", "power_percent", "speed_mm_s", "lines_cm", "frequency_khz", "pulse_ns", "passes", "area_mm2", "ideal_scan_seconds", "observed_color", "actual_seconds", "notes"];
  const rows = job.regions.map(r => {
    const ideal = area(r.polygon) * r.profile.lines_cm / 10 / r.profile.speed_mm_s * r.profile.passes;
    const row = { ...r.profile, cell: r.id, area_mm2: fmt(area(r.polygon)), ideal_scan_seconds: fmt(ideal), observed_color: "", actual_seconds: "", notes: "" };
    return keys.map(k => csvQuote(safeCell(row[k]))).join(",");
  });
  return [keys.join(","), ...rows].join("\n") + "\n";
}
