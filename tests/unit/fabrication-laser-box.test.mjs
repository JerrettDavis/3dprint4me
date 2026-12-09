import test from "node:test";
import assert from "node:assert/strict";
import { makeBox, boxSvg, boxResult, fingerSegments, polygonArea, bounds, BOX_LIMITS } from "../../public/assets/js/fabrication/laser-box.js";
import { validateFabricationResult } from "../../public/assets/js/fabrication/contract.js";
import { pointInPolygon, pointSegmentDistance } from "../../public/assets/js/fabrication/geometry.js";

const INNER = { x: 80, y: 60, z: 40 };

// Assemble the box in 3D and count how many panels own each sample point.
function sweep(box, step = 0.61) {
  const t = box.thickness, { x: W, y: D, z: H } = box.outer;
  const by = Object.fromEntries(box.panels.map(p => [p.id, p.polygon]));
  const owners = (x, y, z) => {
    let n = 0;
    if (by.front && y < t && pointInPolygon([x, z], by.front)) n++;
    if (by.back && y > D - t && pointInPolygon([x, z], by.back)) n++;
    if (by.left && x < t && pointInPolygon([y, z], by.left)) n++;
    if (by.right && x > W - t && pointInPolygon([y, z], by.right)) n++;
    if (by.base && z < t && pointInPolygon([x, y], by.base)) n++;
    if (by.lid && z > H - t && pointInPolygon([x, y], by.lid)) n++;
    return n;
  };
  const closed = box.lid === "joined";
  const bad = [];
  let shell = 0;
  for (let x = 0.137; x < W; x += step) for (let y = 0.211; y < D; y += step) for (let z = 0.173; z < H; z += step) {
    const cavity = x > t && x < W - t && y > t && y < D - t && z > t && (!closed || z < H - t);
    const n = owners(x, y, z);
    if (!cavity) shell++;
    if (n !== (cavity ? 0 : 1)) bad.push([x, y, z, n]);
  }
  return { bad, shell };
}

test("fingerSegments always returns an odd count of at least three", () => {
  for (const len of [20, 37, 50, 86, 120, 303]) {
    const s = fingerSegments(len, 8);
    assert.ok(s.count >= 3 && s.count % 2 === 1, `len ${len}`);
    assert.ok(Math.abs(s.count * s.width - len) < 1e-9);
  }
});

test("closed box: assembled in 3D every shell point is owned by exactly one panel and the cavity is empty", () => {
  const box = makeBox({ inner: INNER, thickness: 3, tabMm: 8, kerf: 0, lid: "joined" });
  const { bad, shell } = sweep(box);
  assert.ok(shell > 10000);
  assert.deepEqual(bad.slice(0, 5), [], `${bad.length} bad points`);
});

test("open-top box: shell exactly once, no panel above the wall, cavity empty", () => {
  const box = makeBox({ inner: INNER, thickness: 3, tabMm: 8, kerf: 0, lid: "none" });
  const { bad } = sweep(box);
  assert.deepEqual(bad.slice(0, 5), []);
  assert.equal(box.panels.length, 5);
});

test("joints stay consistent across several sizes, thicknesses and tab widths", () => {
  for (const [inner, t, tab] of [[{ x: 30, y: 30, z: 20 }, 2, 6], [{ x: 100, y: 45, z: 70 }, 4, 12], [{ x: 61, y: 77, z: 33 }, 3, 9]]) {
    for (const lid of ["none", "joined"]) {
      const { bad } = sweep(makeBox({ inner, thickness: t, tabMm: tab, kerf: 0, lid }), 0.83);
      assert.deepEqual(bad.slice(0, 3), [], `${JSON.stringify(inner)} t${t} ${lid}`);
    }
  }
});

test("panel outer bounds equal the outer box faces, polygons are counter-clockwise and rectilinear", () => {
  const kerf = 0.1, box = makeBox({ inner: INNER, thickness: 3, lid: "joined", kerf });
  const want = Object.fromEntries(Object.entries({ front: [86, 46], back: [86, 46], left: [66, 46], right: [66, 46], base: [86, 66], lid: [86, 66] }).map(([k, [a, b]]) => [k, [a + kerf, b + kerf]]));
  for (const p of box.panels) {
    const b = bounds(p.polygon);
    assert.ok(Math.abs(b.minX) < 1e-9 && Math.abs(b.minY) < 1e-9, p.id);
    assert.ok(Math.abs(b.maxX - want[p.id][0]) < 1e-9 && Math.abs(b.maxY - want[p.id][1]) < 1e-9, p.id);
    assert.ok(polygonArea(p.polygon) > 0, `${p.id} ccw`);
    for (let i = 0; i < p.polygon.length; i++) {
      const a = p.polygon[i], c = p.polygon[(i + 1) % p.polygon.length];
      assert.ok(Math.abs(a[0] - c[0]) < 1e-9 || Math.abs(a[1] - c[1]) < 1e-9, `${p.id} edge ${i} axis-aligned`);
    }
  }
});

// Material runs of a polygon along a horizontal line.
function runsAt(poly, y) {
  const xs = [];
  for (let i = 0; i < poly.length; i++) {
    const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % poly.length];
    if (Math.abs(x0 - x1) < 1e-9 && Math.min(y0, y1) < y && y < Math.max(y0, y1)) xs.push(x0);
  }
  xs.sort((a, b) => a - b);
  const runs = [];
  for (let i = 0; i + 1 < xs.length; i += 2) runs.push([xs[i], xs[i + 1]]);
  return runs;
}

test("kerf compensation: the whole outline grows by kerf/2 per side; drawn fingers are wider and notches narrower by exactly the kerf", () => {
  const t = 3;
  const a = makeBox({ inner: INNER, thickness: t, tabMm: 8, kerf: 0, lid: "joined" }), b = makeBox({ inner: INNER, thickness: t, tabMm: 8, kerf: 0.2, lid: "joined" });
  const fa = a.panels.find(p => p.id === "front"), fb = b.panels.find(p => p.id === "front");
  assert.ok(Math.abs(fb.polygon.reduce((m, p) => Math.max(m, p[0]), 0) - fa.polygon.reduce((m, p) => Math.max(m, p[0]), 0) - 0.2) < 1e-9, "outer width grows by kerf");
  // Along a line through the notch depth of the front's bottom edge, fingers (material runs) are wider by kerf than at kerf 0.
  const widths = box => runsAt(box.panels.find(p => p.id === "front").polygon, box.kerf / 2 + t / 2).map(([x0, x1]) => x1 - x0);
  const wa = widths(a), wb = widths(b);
  assert.equal(wa.length, wb.length);
  for (let i = 1; i < wa.length - 1; i++) assert.ok(Math.abs(wb[i] - wa[i] - 0.2) < 1e-9, `finger ${i}`);
});

// Physical model: the beam removes kerf/2 either side of every drawn line, so material is the
// drawn outline eroded by kerf/2. With the true kerf the assembled box must have exactly one owner
// at every shell point, and the cavity must be empty.
function physicalSweep(box, step = 0.97) {
  const t = box.thickness, k = box.kerf, { x: W, y: D, z: H } = box.outer;
  const dist = (pt, poly) => poly.reduce((m, p, i) => Math.min(m, pointSegmentDistance(pt, p, poly[(i + 1) % poly.length])), Infinity);
  const mat = (panel, u, v) => {
    const pt = [u + panel.origin, v + panel.origin];
    return pointInPolygon(pt, panel.polygon) && dist(pt, panel.polygon) > k / 2;
  };
  const by = Object.fromEntries(box.panels.map(p => [p.id, p]));
  const closed = box.lid === "joined";
  const bad = [];
  for (let x = 0.137; x < W; x += step) for (let y = 0.211; y < D; y += step) for (let z = 0.173; z < H; z += step) {
    let n = 0;
    if (y < t && mat(by.front, x, z)) n++;
    if (y > D - t && mat(by.back, x, z)) n++;
    if (x < t && mat(by.left, y, z)) n++;
    if (x > W - t && mat(by.right, y, z)) n++;
    if (z < t && mat(by.base, x, y)) n++;
    if (closed && z > H - t && mat(by.lid, x, y)) n++;
    const cavity = x > t && x < W - t && y > t && y < D - t && z > t && (!closed || z < H - t);
    if (n !== (cavity ? 0 : 1)) bad.push([x, y, z, n]);
  }
  return bad;
}

test("beam model: with the true kerf the cut panels assemble to the nominal box (one owner per shell point, empty cavity)", () => {
  for (const kerf of [0.1, 0.2, 0.3]) for (const lid of ["none", "joined"]) {
    const bad = physicalSweep(makeBox({ inner: { x: 50, y: 40, z: 30 }, thickness: 3, tabMm: 8, kerf, lid }));
    assert.deepEqual(bad.slice(0, 4), [], `kerf ${kerf} ${lid}: ${bad.length} bad points`);
  }
});

test("every panel fits the sheet with no overlaps and a gap between neighbours", () => {
  const box = makeBox({ inner: INNER, lid: "joined", sheet: { width: 400, height: 220 } });
  for (const s of box.sheets) {
    const rects = s.panels.map(p => ({ id: p.id, ...bounds(p.polygon) }));
    for (const r of rects) {
      assert.ok(r.minX >= 0 && r.minY >= 0 && r.maxX <= 400 && r.maxY <= 220, r.id);
    }
    for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i], b = rects[j];
      const apart = a.maxX + BOX_LIMITS.gapMm - 1e-9 <= b.minX || b.maxX + BOX_LIMITS.gapMm - 1e-9 <= a.minX || a.maxY + BOX_LIMITS.gapMm - 1e-9 <= b.minY || b.maxY + BOX_LIMITS.gapMm - 1e-9 <= a.minY;
      assert.ok(apart, `${a.id} vs ${b.id}`);
    }
  }
  assert.equal(box.sheets.flatMap(s => s.panels).length, 6);
});

test("a small sheet splits panels across sheets and warns; a panel that cannot fit throws", () => {
  const box = makeBox({ inner: INNER, lid: "joined", sheet: { width: 120, height: 100 } });
  assert.ok(box.sheets.length > 1);
  assert.ok(box.warnings.some(w => /sheets/.test(w)));
  assert.equal(box.sheets.flatMap(s => s.panels).length, 6);
  assert.throws(() => makeBox({ inner: { x: 200, y: 200, z: 100 }, sheet: { width: 150, height: 150 } }), /does not fit/);
});

test("rejects out-of-range and non-finite inputs", () => {
  assert.throws(() => makeBox({ inner: { x: 5, y: 50, z: 50 } }), /inner width/);
  assert.throws(() => makeBox({ inner: { x: NaN, y: 50, z: 50 } }), /inner width/);
  assert.throws(() => makeBox({ inner: INNER, thickness: 0.2 }), /thickness/);
  assert.throws(() => makeBox({ inner: INNER, thickness: 5, tabMm: 6 }), /tab width/);
  assert.throws(() => makeBox({ inner: INNER, kerf: 1 }), /kerf/);
  assert.throws(() => makeBox({ inner: INNER, lid: "hinged" }), /lid/);
  assert.throws(() => makeBox({}), /inner/);
});

test("SVG is cut outlines only, escapes the title, and has no machine parameters", () => {
  const box = makeBox({ inner: INNER, lid: "joined", title: '<b onload="x">Box' });
  const svg = boxSvg(box, 0);
  assert.ok(!svg.includes("<b "));
  assert.match(svg, /^<svg /);
  assert.equal((svg.match(/<path /g) ?? []).length, box.sheets[0].panels.length);
  assert.throws(() => boxSvg(box, 5), /sheet/);
});

test("the result passes the public laser-cutting contract and carries no machine parameters", () => {
  const box = makeBox({ inner: INNER, lid: "joined" });
  const result = boxResult(box, { parameters: { inner: INNER, thickness: 3, tabMm: 8, kerf: 0.1, lid: "joined" } });
  const v = validateFabricationResult(result);
  assert.deepEqual(v.errors, []);
  assert.equal(result.process, "laser-cutting");
  assert.ok(!/power|speed|feed|gcode|passes/i.test(JSON.stringify(result)));
});

function segmentsCross(a, b, c, d) {
  const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
}

test("with kerf applied every panel outline is still a simple polygon (no self-intersection)", () => {
  for (const kerf of [0, 0.05, 0.15, 0.3, 0.5]) for (const lid of ["none", "joined"]) {
    const box = makeBox({ inner: INNER, thickness: 3, tabMm: 8, kerf, lid });
    for (const p of box.panels) {
      const n = p.polygon.length;
      for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue;
        assert.ok(!segmentsCross(p.polygon[i], p.polygon[(i + 1) % n], p.polygon[j], p.polygon[(j + 1) % n]), `${p.id} kerf ${kerf}`);
      }
    }
  }
});

test("generated SVGs pass the operator-facing svg-intake with no errors, in mm, with the right shape count", async () => {
  const { inspectSvg, svgToRegions } = await import("../../public/assets/js/fabrication/svg-intake.js");
  const { makeKerfCoupon, couponSvg, kerfSeries } = await import("../../public/assets/js/fabrication/laser-kerf-coupon.js");
  const box = makeBox({ inner: INNER, lid: "joined" });
  const r = inspectSvg(boxSvg(box, 0));
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.equal(r.unitsAssumed, false);
  assert.deepEqual([r.widthMm, r.heightMm], [box.sheet.width, box.sheet.height]);
  const regions = svgToRegions(r);
  assert.equal(regions.length, box.sheets[0].panels.length);
  // The parsed geometry round-trips to the generated outline within SVG's 3-decimal rounding.
  for (const reg of regions) {
    const src = box.sheets[0].panels.find(p => p.id === reg.id);
    assert.equal(reg.polygon.length, src.polygon.length, reg.id);
    reg.polygon.forEach((pt, i) => { assert.ok(Math.abs(pt[0] - src.polygon[i][0]) < 1e-3 && Math.abs(pt[1] - src.polygon[i][1]) < 1e-3); });
  }
  const c = makeKerfCoupon({ series: kerfSeries({ count: 4 }) });
  const rc = inspectSvg(couponSvg(c));
  assert.equal(rc.ok, true, JSON.stringify(rc.errors));
  assert.equal(svgToRegions(rc).length, 8);
});

test("boxSvg stroke width is configurable for previews and validated", () => {
  const box = makeBox({ inner: INNER });
  assert.match(boxSvg(box, 0), /stroke-width="0.1"/);
  assert.match(boxSvg(box, 0, { stroke: 0.8 }), /stroke-width="0.8"/);
  assert.throws(() => boxSvg(box, 0, { stroke: 0 }), /stroke/);
  assert.throws(() => boxSvg(box, 0, { stroke: NaN }), /stroke/);
});

test("sheet presets follow the published F2 Ultra sizes and the default is the bare bed", async () => {
  const { SHEET_PRESETS } = await import("../../public/assets/js/fabrication/laser-box.js");
  assert.deepEqual([SHEET_PRESETS.bed.width, SHEET_PRESETS.bed.height], [220, 220]);
  assert.deepEqual([SHEET_PRESETS.conveyor.width, SHEET_PRESETS.conveyor.height], [500, 220]);
  assert.deepEqual({ ...BOX_LIMITS.sheetDefault }, { width: 220, height: 220 });
  // A box that overflows the bare bed fits the conveyor sheet without splitting.
  const inner = { x: 120, y: 80, z: 60 };
  assert.ok(makeBox({ inner, lid: "joined", sheet: SHEET_PRESETS.bed }).sheets.length > 1);
  assert.equal(makeBox({ inner, lid: "joined", sheet: SHEET_PRESETS.conveyor }).sheets.length, 1);
});
