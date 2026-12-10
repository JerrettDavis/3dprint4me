import test from "node:test";
import assert from "node:assert/strict";
import { makeKerfCoupon, kerfSeries, couponSvg, couponResult, COUPON_LIMITS } from "../../public/assets/js/fabrication/laser-kerf-coupon.js";
import { validateFabricationResult } from "../../public/assets/js/fabrication/contract.js";
import { bounds } from "../../public/assets/js/fabrication/laser-box.js";

const { pieceWidth: W, fingers: N, gapMm: GAP, maxKerf: PAD } = COUPON_LIMITS;
const BX = W + PAD + GAP; // x offset of piece B
const SEG = W / N;

// Widths of the material runs of a polygon along the horizontal line y (even-odd over vertical edges).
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

test("kerfSeries rounds, validates and caps the range", () => {
  assert.deepEqual(kerfSeries({ start: 0, step: 0.05, count: 4 }), [0, 0.05, 0.1, 0.15]);
  assert.throws(() => kerfSeries({ count: 1 }), /pair count/);
  assert.throws(() => kerfSeries({ start: 0.4, step: 0.1, count: 4 }), /exceeds/);
  assert.throws(() => kerfSeries({ step: 0 }), /step/);
});

test("at kerf 0 a pair interlocks exactly: A's fingers fill B's notches with no gap or overlap", () => {
  const t = 3, c = makeKerfCoupon({ thickness: t, series: [0, 0.1] });
  const { a, b } = c.pairs[0];
  const rowBottom = Math.min(...a.map(p => p[1]));
  const lineY = rowBottom + t / 2; // inside the joint depth
  const ra = runsAt(a, lineY);
  const rb = runsAt(b.map(([x, y]) => [x - BX, y]), lineY);
  // Merge both pieces' runs: together they must tile [0, W] exactly.
  const all = [...ra, ...rb].sort((p, q) => p[0] - q[0]);
  let at = 0;
  for (const [x0, x1] of all) { assert.ok(Math.abs(x0 - at) < 1e-9, `gap or overlap at ${at} -> ${x0}`); at = x1; }
  assert.ok(Math.abs(at - W) < 1e-9);
  assert.equal(ra.length, 3);
  assert.equal(rb.length, 2);
});

test("a drawn finger is the nominal width plus kerf and a drawn notch is nominal minus kerf", () => {
  const t = 3;
  for (const k of [0.1, 0.25]) {
    const c = makeKerfCoupon({ thickness: t, series: [k, k + 0.05] });
    const { a, b } = c.pairs[0];
    const lineY = Math.min(...a.map(p => p[1])) + t / 2;
    const fingers = runsAt(a, lineY).map(([x0, x1]) => x1 - x0);
    const bRuns = runsAt(b.map(([x, y]) => [x - BX, y]), lineY);
    // B's runs at joint depth are its own fingers; the notch is the gap between them (or the end stubs).
    const notches = [];
    for (let i = 0; i + 1 < bRuns.length; i++) notches.push(bRuns[i + 1][0] - bRuns[i][1]);
    // Interior fingers on A are widened by kerf on both sides; the end fingers only on their inner side.
    assert.ok(Math.abs(fingers[1] - (SEG + k)) < 1e-9, `A interior finger ${fingers[1]} at kerf ${k}`);
    assert.ok(notches.every(n => Math.abs(n - (SEG - k)) < 1e-9), `B notches ${notches} at kerf ${k}`);
  }
});

test("pairs stack in a column without overlapping and stay inside the stated size", () => {
  const c = makeKerfCoupon({ series: kerfSeries({ count: 8 }) });
  for (const r of c.pairs.flatMap(p => [bounds(p.a), bounds(p.b)])) assert.ok(r.minX >= -1e-9 && r.minY >= -1e-9 && r.maxX <= c.width + 1e-9 && r.maxY <= c.height + 1e-9);
  for (let i = 0; i < c.pairs.length - 1; i++) assert.ok(bounds(c.pairs[i].a).maxY < bounds(c.pairs[i + 1].a).minY);
});

test("rejects bad series and thickness", () => {
  assert.throws(() => makeKerfCoupon({ thickness: 0 }), /thickness/);
  assert.throws(() => makeKerfCoupon({ series: [0.1] }), /series/);
  assert.throws(() => makeKerfCoupon({ series: [0.1, 0.1] }), /distinct/);
  assert.throws(() => makeKerfCoupon({ series: [0.1, 0.9] }), /kerf/);
});

test("SVG labels each pair, escapes the title, and the result passes the public contract", () => {
  const c = makeKerfCoupon({ series: [0, 0.1, 0.2], title: "<script>x" });
  const svg = couponSvg(c);
  assert.ok(!svg.includes("<script>"));
  assert.match(svg, /1: 0\.000 mm/);
  assert.match(svg, /3: 0\.200 mm/);
  const r = couponResult(c, { parameters: { thickness: 3, series: [0, 0.1, 0.2] } });
  assert.deepEqual(validateFabricationResult(r).errors, []);
  assert.ok(!/power|speed|feed|gcode|passes/i.test(JSON.stringify(r)));
});
