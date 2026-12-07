// CNC plate design geometry (milling intent). All distances are millimetres.
//
// This produces DESIGN geometry only: a profile, holes, stock and feature intent, plus a DXF for
// CAM. It never produces toolpaths, feeds, speeds, tools or G-code. Those come from a reviewed CAM
// step with simulation and operator approval, which is deliberately separate.
//
// No imports: pure functions for the browser, the server and tests. Material policy is checked
// server-side by lib/machine4/compatibility.js; the allowed list here is a client-side convenience.
import { FABRICATION_SCHEMA } from "./contract.js?v=fa4b5e4198662163";

// Provisional envelope from published Carvera work area (360 x 240 x 140). Confirm on the machine.
export const LIMITS = Object.freeze({ maxX: 360, maxY: 240, maxThickness: 25, minThickness: 0.5, minHoleDiameter: 1.5, minWall: 1.5, maxHoles: 200, minCornerRadius: 0 });
export const MATERIALS = Object.freeze(["aluminum", "brass", "acrylic-cast", "wood", "plastic-abs", "plastic-delrin", "polycarbonate", "ptfe"]);
const GENERATOR_ID = "cnc-plate";

const finite = v => typeof v === "number" && Number.isFinite(v);
function need(v, lo, hi, name) {
  if (!finite(v) || v < lo || v > hi) throw new Error(`${name}: expected ${lo} to ${hi}`);
  return v;
}

/** Expand a hole pattern into explicit holes. Patterns: grid and bolt-circle. */
export function expandPattern(p) {
  if (!p) return [];
  if (p.type === "grid") {
    need(p.columns, 1, 20, "pattern columns"); need(p.rows, 1, 20, "pattern rows");
    need(p.pitchX, 1, 360, "pattern pitchX"); need(p.pitchY, 1, 240, "pattern pitchY");
    const holes = [];
    for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.columns; c++)
      holes.push({ x: p.originX + c * p.pitchX, y: p.originY + r * p.pitchY, diameter: p.diameter });
    return holes;
  }
  if (p.type === "bolt-circle") {
    need(p.count, 1, 64, "bolt circle count"); need(p.radius, 1, 180, "bolt circle radius");
    return Array.from({ length: p.count }, (_, i) => {
      const a = (p.startAngleDeg ?? 0) * Math.PI / 180 + 2 * Math.PI * i / p.count;
      return { x: p.centerX + p.radius * Math.cos(a), y: p.centerY + p.radius * Math.sin(a), diameter: p.diameter };
    });
  }
  throw new Error("Unknown hole pattern");
}

/**
 * Describe a rectangular plate with optional rounded corners and holes. The origin is the plate's
 * lower-left corner. Throws on any geometry the machine or the minimum features cannot make.
 */
export function makePlate({ width, height, thickness, material = "aluminum", cornerRadius = 0, holes = [], pattern = null, title = "Plate" } = {}) {
  if (!MATERIALS.includes(material)) throw new Error(`Unsupported material "${String(material).slice(0, 30)}"`);
  need(width, 5, LIMITS.maxX, "width"); need(height, 5, LIMITS.maxY, "height");
  need(thickness, LIMITS.minThickness, LIMITS.maxThickness, "thickness");
  need(cornerRadius, 0, Math.min(width, height) / 2, "corner radius");
  const all = [...holes, ...expandPattern(pattern)];
  if (all.length > LIMITS.maxHoles) throw new Error(`At most ${LIMITS.maxHoles} holes`);

  all.forEach((h, i) => {
    const n = `hole ${i + 1}`;
    need(h.x, 0, width, `${n} x`); need(h.y, 0, height, `${n} y`);
    need(h.diameter, LIMITS.minHoleDiameter, Math.min(width, height) - 2 * LIMITS.minWall, `${n} diameter`);
    const r = h.diameter / 2;
    if (h.x - r < LIMITS.minWall || h.y - r < LIMITS.minWall || width - h.x - r < LIMITS.minWall || height - h.y - r < LIMITS.minWall) throw new Error(`${n} is closer than ${LIMITS.minWall} mm to the edge`);
    if (cornerRadius > 0) { // a hole in a corner zone must stay inside the arc, with a minimum wall
      for (const [cx, cy, sx, sy] of [[cornerRadius, cornerRadius, -1, -1], [width - cornerRadius, cornerRadius, 1, -1], [cornerRadius, height - cornerRadius, -1, 1], [width - cornerRadius, height - cornerRadius, 1, 1]]) {
        const inZone = (h.x - cx) * sx > 0 && (h.y - cy) * sy > 0;
        if (inZone && Math.hypot(h.x - cx, h.y - cy) + r + LIMITS.minWall > cornerRadius + 1e-9) throw new Error(`${n} is too close to a rounded corner`);
      }
    }
  });
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const gap = Math.hypot(all[i].x - all[j].x, all[i].y - all[j].y) - (all[i].diameter + all[j].diameter) / 2;
    if (gap < LIMITS.minWall) throw new Error(`holes ${i + 1} and ${j + 1} leave a wall under ${LIMITS.minWall} mm`);
  }

  return {
    title: String(title).slice(0, 100), units: "mm",
    stock: { x: width, y: height, z: thickness, material },
    outline: { type: "rounded-rectangle", width, height, cornerRadius },
    holes: all.map(h => ({ x: h.x, y: h.y, diameter: h.diameter })),
    // Intent only. Which tool, feeds, depth per pass and strategy are decided in CAM.
    features: [
      { type: "profile", side: "outside", through: true },
      ...all.map((h, i) => ({ type: "hole", index: i, diameter: h.diameter, through: true }))
    ]
  };
}

const n6 = v => Number(v.toFixed(6));

/** ASCII DXF (R12-style entities: LINE, ARC, CIRCLE) of the outline and holes. */
export function toDxf(plate) {
  const { width: w, height: h, cornerRadius: r } = plate.outline;
  const ent = [];
  const line = (x1, y1, x2, y2) => ent.push("0", "LINE", "8", "PROFILE", "10", n6(x1), "20", n6(y1), "30", "0", "11", n6(x2), "21", n6(y2), "31", "0");
  const arc = (cx, cy, a1, a2) => ent.push("0", "ARC", "8", "PROFILE", "10", n6(cx), "20", n6(cy), "30", "0", "40", n6(r), "50", a1, "51", a2);
  line(r, 0, w - r, 0); line(w, r, w, h - r); line(w - r, h, r, h); line(0, h - r, 0, r);
  if (r > 0) { arc(w - r, r, 270, 360); arc(w - r, h - r, 0, 90); arc(r, h - r, 90, 180); arc(r, r, 180, 270); }
  for (const hole of plate.holes) ent.push("0", "CIRCLE", "8", "HOLES", "10", n6(hole.x), "20", n6(hole.y), "30", "0", "40", n6(hole.diameter / 2));
  return ["0", "SECTION", "2", "ENTITIES", ...ent, "0", "ENDSEC", "0", "EOF", ""].join("\n");
}

/** Wrap a plate as a public-safe fabrication result: intent and a DXF artifact, no machine parameters. */
export function plateResult(plate, { generatorVersion = 1, parameters = {} } = {}) {
  return {
    schema: FABRICATION_SCHEMA, generatorId: GENERATOR_ID, generatorVersion, process: "cnc-milling", units: "mm",
    parameters, geometry: { stock: plate.stock, outline: plate.outline, holes: plate.holes, features: plate.features },
    artifacts: [{ filename: `${GENERATOR_ID}.dxf`, mediaType: "application/dxf", role: "profile" }],
    recipeRefs: [], warnings: ["Design geometry only. CAM, simulation and operator review are required before any machining."]
  };
}
