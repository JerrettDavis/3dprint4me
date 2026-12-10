// Laser-cut finger-jointed box (design only, millimetres).
//
// Lays out the panels of a rectangular box with interlocking finger joints and packs them onto
// sheets. Output is design geometry and SVG cut outlines: never power, speed, passes or other
// machine parameters (see contract.js). Dimensions are INSIDE dimensions, so the contents fit; the
// material thickness is added around them.
//
// Joint model (no panel ever protrudes past its face rectangle; joints are notches):
//   - Vertical edges (front/back vs left/right) span the full box height H in an ODD number n of
//     segments. Front/back own even segments, left/right own odd ones. The bottom and top corner
//     cubes fall in segments 0 and n-1, so front/back own every corner cube.
//   - Base and lid edges: the corner squares are notched out (front/back own them). Between the
//     corners the edge splits into an odd number m of segments that alternate with the wall's.
//   - Front/back bottom and top edges keep full corner stubs; left/right edges run only between
//     the stubs (their ends are already notched by the vertical joint).
// Each box edge therefore has exactly complementary profiles on its two panels, and the tests
// prove it by sweeping the assembled box through a 3D occupancy grid (every shell point owned by
// exactly one panel, the cavity empty).
//
// Kerf: a laser removes material along the line, so a drawn finger comes out narrower and a drawn
// notch wider. Every boundary between a finger and a notch moves by kerf/2 toward the notch, i.e.
// fingers are drawn `kerf` wider and notches `kerf` narrower, and the whole outline (outer faces
// and notch floors) is offset outward by kerf/2, so a part cut with the true kerf has the nominal
// size. A panel's drawn extent is therefore (w + kerf) x (h + kerf).
//
// No imports of anything runtime-specific: runs in the browser, on the server and in tests.
import { FABRICATION_SCHEMA } from "./contract.js?v=a5a14f7a496a5366";

// Sheet envelopes from xTool's published F2 Ultra specs: 220 x 220 mm bed, and 220 x 500 mm with the
// Auto Streamline conveyor (the UV model's bed is 200 x 200 mm, 200 x 500 mm with the conveyor).
// Published figures, not measured on the owner's unit; confirm before trusting the edge of the bed.
// Callers pass the `sheet` they actually load.
export const BOX_LIMITS = Object.freeze({
  minInner: 20, maxInner: 300,
  minThickness: 1, maxThickness: 10,
  minTabMm: 3, maxTabMm: 40, maxKerf: 0.5,
  minSegments: 3,
  sheetDefault: Object.freeze({ width: 220, height: 220 }),
  gapMm: 3, marginMm: 2
});

export const SHEET_PRESETS = Object.freeze({
  bed: Object.freeze({ label: "F2 Ultra bed", width: 220, height: 220 }),
  conveyor: Object.freeze({ label: "F2 Ultra with conveyor", width: 500, height: 220 })
});

const finite = v => typeof v === "number" && Number.isFinite(v);
function need(v, lo, hi, name) {
  if (!finite(v) || v < lo || v > hi) throw new Error(`${name}: expected ${lo} to ${hi}`);
  return v;
}

/** Split `length` into an ODD number of equal segments, each at least `target` wide when possible. */
export function fingerSegments(length, target) {
  let n = Math.max(BOX_LIMITS.minSegments, Math.floor(length / target));
  if (n % 2 === 0) n -= 1;
  if (n < BOX_LIMITS.minSegments) n = BOX_LIMITS.minSegments;
  return { count: n, width: length / n };
}

export const alternating = (count, width, firstInset, t) =>
  Array.from({ length: count }, (_, i) => ({ len: width, d: (i % 2 === 0) === (firstInset === 0) ? 0 : t }));

/** Segments along an edge, bottom-to-top for vertical edges. d = inset into the panel (0 = full). */
function verticalSegs(H, n, ownsEven, t) {
  return alternating(n, H / n, ownsEven ? 0 : t, t);
}
function horizontalSegs(L, t, m, cornerD, firstD) {
  const w = (L - 2 * t) / m;
  return [{ len: t, d: cornerD }, ...alternating(m, w, firstD, t), { len: t, d: cornerD }];
}
const flatSegs = L => [{ len: L, d: 0 }];

/** Apply kerf to boundaries between segments of different inset, then turn lengths into spans. */
function spans(segs, kerf) {
  let s = 0;
  const out = segs.map(seg => { const o = { s0: s, s1: s + seg.len, d: seg.d - kerf / 2 }; s += seg.len; return o; });
  for (let i = 0; i + 1 < out.length; i++) {
    if (out[i].d === out[i + 1].d) continue;
    const shift = out[i].d < out[i + 1].d ? kerf / 2 : -kerf / 2;
    out[i].s1 += shift; out[i + 1].s0 += shift;
  }
  return out;
}

/**
 * Polygon (counter-clockwise from the lower-left) of a w x h panel from its four edge segment
 * lists. Corners are resolved by trimming the first and last span of each edge to the neighbouring
 * edge's inset. Kerf: the whole outline is offset outward by kerf/2 (so a cut that removes kerf/2
 * either side of the line leaves the nominal size), and fingers/notches additionally widen/narrow
 * by kerf/2 per side. The result is translated so it starts at (0, 0): the nominal frame's origin
 * is at (kerf/2, kerf/2) and the extent is (w + kerf) x (h + kerf).
 */
export function panelPolygon(w, h, t, e, kerf) {
  const edges = {
    bottom: { L: w, sp: spans(e.bottom, kerf) },
    right: { L: h, sp: spans(e.right, kerf) },
    top: { L: w, sp: spans(e.top, kerf) },
    left: { L: h, sp: spans(e.left, kerf) }
  };
  const order = ["bottom", "right", "top", "left"];
  const insetFirst = k => edges[k].sp[0].d, insetLast = k => edges[k].sp[edges[k].sp.length - 1].d;
  const map = { bottom: (s, d) => [s, d], right: (s, d) => [w - d, s], top: (s, d) => [w - s, h - d], left: (s, d) => [d, h - s] };
  const pts = [];
  order.forEach((k, i) => {
    const prev = order[(i + 3) % 4], next = order[(i + 1) % 4];
    const sp = edges[k].sp.map(x => ({ ...x }));
    sp[0].s0 = insetLast(prev);
    sp[sp.length - 1].s1 = edges[k].L - insetFirst(next);
    for (const x of sp) if (Math.abs(x.s1 - x.s0) > 1e-9) pts.push(map[k](x.s0, x.d), map[k](x.s1, x.d));
  });
  // Everything sits kerf/2 outside the nominal frame; translate so the outline starts at (0, 0).
  return simplify(pts).map(([x, y]) => [x + kerf / 2, y + kerf / 2]);
}

/** Remove repeated points and collinear midpoints. */
function simplify(pts) {
  const out = [];
  for (const p of pts) { const q = out[out.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-9) out.push(p); }
  if (out.length > 1 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) <= 1e-9) out.pop();
  const res = [];
  for (let i = 0; i < out.length; i++) {
    const a = out[(i + out.length - 1) % out.length], b = out[i], c = out[(i + 1) % out.length];
    const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (Math.abs(cross) > 1e-9) res.push(b);
  }
  return res;
}

export function polygonArea(poly) {
  let a = 0;
  for (let i = 0; i < poly.length; i++) { const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % poly.length]; a += x0 * y1 - x1 * y0; }
  return a / 2;
}
export function bounds(poly) {
  const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

/**
 * Build a finger-jointed box.
 * `inner`: { x, y, z } inside dimensions (width, depth, height). `lid`: "none" (open top) or
 * "joined" (closed, fingered lid). `tabMm` is the target finger width. `kerf` is the measured beam
 * width. `sheet` is { width, height }.
 */
export function makeBox({ inner, thickness = 3, tabMm = 8, kerf = 0.1, lid = "none", sheet = BOX_LIMITS.sheetDefault, title = "Box" } = {}) {
  const { x: iw, y: id, z: ih } = inner ?? {};
  need(iw, BOX_LIMITS.minInner, BOX_LIMITS.maxInner, "inner width");
  need(id, BOX_LIMITS.minInner, BOX_LIMITS.maxInner, "inner depth");
  need(ih, BOX_LIMITS.minInner, BOX_LIMITS.maxInner, "inner height");
  const t = need(thickness, BOX_LIMITS.minThickness, BOX_LIMITS.maxThickness, "thickness");
  need(tabMm, Math.max(BOX_LIMITS.minTabMm, 2 * t), BOX_LIMITS.maxTabMm, "tab width");
  need(kerf, 0, BOX_LIMITS.maxKerf, "kerf");
  if (!["none", "joined"].includes(lid)) throw new Error("lid: expected none or joined");
  need(sheet?.width, 50, 2000, "sheet width"); need(sheet?.height, 50, 2000, "sheet height");

  const W = iw + 2 * t, D = id + 2 * t, H = ih + 2 * t;
  const closed = lid === "joined";
  const v = fingerSegments(H, tabMm);
  const mW = fingerSegments(W - 2 * t, tabMm).count, mD = fingerSegments(D - 2 * t, tabMm).count;

  const vert = ownsEven => verticalSegs(H, v.count, ownsEven, t);
  const wallEdges = (L, m, front) => {
    const hz = () => front ? horizontalSegs(L, t, m, 0, t) : horizontalSegs(L, t, m, 0, 0);
    return {
      bottom: hz(), right: vert(front), left: vert(front).reverse(),
      top: closed ? hz().reverse() : flatSegs(L)
    };
  };
  const capEdges = () => ({
    bottom: horizontalSegs(W, t, mW, t, 0), top: horizontalSegs(W, t, mW, t, 0).reverse(),
    right: horizontalSegs(D, t, mD, t, t), left: horizontalSegs(D, t, mD, t, t).reverse()
  });

  const defs = [
    { id: "front", w: W, h: H, edges: wallEdges(W, mW, true) },
    { id: "back", w: W, h: H, edges: wallEdges(W, mW, true) },
    { id: "left", w: D, h: H, edges: wallEdges(D, mD, false) },
    { id: "right", w: D, h: H, edges: wallEdges(D, mD, false) },
    { id: "base", w: W, h: D, edges: capEdges() },
    ...(closed ? [{ id: "lid", w: W, h: D, edges: capEdges() }] : [])
  ];
  const panels = defs.map(p => ({ id: p.id, w: p.w + kerf, h: p.h + kerf, nominal: { w: p.w, h: p.h }, origin: kerf / 2, polygon: panelPolygon(p.w, p.h, t, p.edges, kerf) }));

  const warnings = ["Design geometry only. Cut a test joint in the real material and measure the kerf before cutting the box."];
  const segW = (W - 2 * t) / mW;
  if (segW < tabMm * 0.75) warnings.push("Fingers came out narrower than requested; make the box larger or reduce the tab width.");
  if (t < 2 && tabMm > 12) warnings.push("Thin material with wide fingers is fragile.");
  if (kerf > 0 && kerf < 0.05) warnings.push("A kerf under 0.05 mm is rarely real; measure it on a test joint.");

  const sheets = layoutSheets(panels, sheet);
  if (sheets.length > 1) warnings.push(`The panels need ${sheets.length} sheets of ${sheet.width} x ${sheet.height} mm.`);
  return { title: String(title).slice(0, 100), units: "mm", inner: { x: iw, y: id, z: ih }, outer: { x: W, y: D, z: H }, thickness: t, tabMm, kerf, lid, sheet: { width: sheet.width, height: sheet.height }, panels, sheets, warnings };
}

/** Shelf-pack panels onto sheets (largest first). Throws when a single panel cannot fit any sheet. */
function layoutSheets(panels, sheet) {
  const { gapMm: gap, marginMm: margin } = BOX_LIMITS;
  const usableW = sheet.width - 2 * margin, usableH = sheet.height - 2 * margin;
  const sorted = [...panels].sort((a, b) => b.h - a.h || b.w - a.w);
  const sheets = [];
  let cur = null;
  const fresh = () => { cur = { index: sheets.length, rows: [], placements: [], used: 0 }; sheets.push(cur); };
  for (const p of sorted) {
    let rotate = false;
    if (p.w > usableW || p.h > usableH) {
      if (p.h <= usableW && p.w <= usableH) rotate = true;
      else throw new Error(`Panel ${p.id} (${p.w.toFixed(1)} x ${p.h.toFixed(1)} mm) does not fit the ${sheet.width} x ${sheet.height} mm sheet`);
    }
    const w = rotate ? p.h : p.w, h = rotate ? p.w : p.h;
    if (!cur) fresh();
    let row = cur.rows[cur.rows.length - 1];
    if (!row || row.x + w > usableW) {
      const y = row ? row.y + row.h + gap : 0;
      if (y + h > usableH) { fresh(); }
      const base = cur.rows[cur.rows.length - 1];
      row = { x: 0, y: cur.rows.length ? base.y + base.h + gap : 0, h };
      cur.rows.push(row);
    }
    cur.placements.push({ id: p.id, x: margin + row.x, y: margin + row.y, w, h, rotated: rotate });
    row.x += w + gap;
    row.h = Math.max(row.h, h);
  }
  return sheets.map(s => ({
    index: s.index,
    panels: s.placements.map(pl => {
      const p = panels.find(q => q.id === pl.id);
      const pts = p.polygon.map(([x, y]) => pl.rotated ? [y, p.w - x] : [x, y]).map(([x, y]) => [x + pl.x, y + pl.y]);
      return { id: pl.id, rotated: pl.rotated, polygon: pts };
    })
  }));
}

const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/** SVG for one sheet: closed cut outlines only (hairline, no fill). */
export function boxSvg(box, sheetIndex = 0, { stroke = 0.1 } = {}) {
  if (!Number.isFinite(stroke) || stroke <= 0 || stroke > 5) throw new Error("stroke: expected a width above 0 and up to 5 mm");
  const s = box.sheets[sheetIndex];
  if (!s) throw new Error("No such sheet");
  const { width, height } = box.sheet;
  const paths = s.panels.map(p => `<path id="${esc(p.id)}" fill="none" stroke="#f00" stroke-width="${stroke}" d="M${p.polygon.map(([x, y]) => `${x.toFixed(3)} ${y.toFixed(3)}`).join("L")}Z"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}mm" height="${height}mm" viewBox="0 0 ${width} ${height}"><title>${esc(box.title)} sheet ${sheetIndex + 1}</title>${paths.join("")}</svg>`;
}

/** Public-safe result: design geometry and SVG filenames, no machine parameters. */
export function boxResult(box, { generatorVersion = 1, parameters = {} } = {}) {
  return {
    schema: FABRICATION_SCHEMA, generatorId: "laser-box", generatorVersion, process: "laser-cutting", units: "mm",
    parameters,
    geometry: { regions: box.sheets.flatMap(s => s.panels.map(p => ({ id: s.index ? `${p.id}-s${s.index + 1}` : p.id, polygon: p.polygon }))) },
    artifacts: box.sheets.map(s => ({ filename: `box-sheet-${s.index + 1}.svg`, mediaType: "image/svg+xml", role: "design" })),
    recipeRefs: [], warnings: box.warnings
  };
}
