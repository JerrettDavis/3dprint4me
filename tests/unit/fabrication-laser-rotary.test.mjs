import test from "node:test";
import assert from "node:assert/strict";
import qrcode from "qrcode-generator";
import jsQR from "jsqr";
import { makeRotaryBand, makeRotaryQr, rotarySvg, rotaryResult, RA3_MODES, ROTARY } from "../../public/assets/js/fabrication/laser-rotary.js";
import { validateFabricationResult } from "../../public/assets/js/fabrication/contract.js";
import { inspectSvg, svgToRegions } from "../../public/assets/js/fabrication/svg-intake.js";
import { pointInPolygon } from "../../public/assets/js/fabrication/geometry.js";

function matrixFor(text, level = "L") {
  const qr = qrcode(0, level);
  qr.addData(text); qr.make();
  const n = qr.getModuleCount();
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => qr.isDark(r, c)));
}

// A camera looking straight at the cylinder. A pixel at lateral offset x from the axis sees the
// surface at angle asin(x / R), i.e. arc position s = R * asin(x / R) from the centre line, which
// maps to artwork x = circumference / 2 + s. Outside the silhouette is dark (worst case). Marked
// artwork is dark, bare metal is light.
function decodeCylinder(d, pxPerMm = 24) {
  const R = d.diameter / 2;
  const w = Math.ceil(d.diameter * pxPerMm) + 16, h = Math.ceil(d.height * pxPerMm) + 16;
  const data = new Uint8ClampedArray(w * h * 4);
  const rects = d.regions.map(r => ({ x0: r.polygon[0][0], y0: r.polygon[0][1], x1: r.polygon[2][0], y1: r.polygon[2][1] }));
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    const x = (px - w / 2 + 0.5) / pxPerMm, y = (py - 8 + 0.5) / pxPerMm;
    let dark = Math.abs(x) >= R || y < 0 || y >= d.height;
    if (!dark) {
      const u = d.circumference / 2 + R * Math.asin(x / R);
      dark = rects.some(m => u >= m.x0 && u < m.x1 && y >= m.y0 && y < m.y1);
    }
    const i = (py * w + px) * 4, v = dark ? 0 : 255;
    data[i] = data[i + 1] = data[i + 2] = v; data[i + 3] = 255;
  }
  return jsQR(data, w, h, { inversionAttempts: "dontInvert" });
}

const TEXT = "https://3dprint4.me/t/abc123";

test("a QR on a cylinder decodes through a foreshortened camera view when it stays within the warn angle", () => {
  const m = matrixFor(TEXT);
  for (const [diameter, moduleMm] of [[90, 0.5], [76, 0.45], [120, 0.7]]) {
    const d = makeRotaryQr({ matrix: m, diameter, mode: "chuck", moduleMm });
    assert.ok(d.spanDegrees <= 2 * ROTARY.warnHalfAngleDeg, `${diameter}: ${d.spanDegrees}`);
    assert.equal(decodeCylinder(d)?.data, TEXT, `diameter ${diameter}`);
  }
});

test("the span angle is computed from the quiet-zone square and refused past the limit", () => {
  const m = matrixFor(TEXT);
  const d = makeRotaryQr({ matrix: m, diameter: 90, mode: "chuck", moduleMm: 0.5 });
  const span = (m.length + 8) * 0.5;
  assert.ok(Math.abs(d.spanDegrees - (span / 45) * 180 / Math.PI) < 1e-9);
  assert.throws(() => makeRotaryQr({ matrix: m, diameter: 15, mode: "roller", moduleMm: 0.5 }), /degrees/);
  // A code that wraps a quarter of the way is allowed but warned about.
  const wide = makeRotaryQr({ matrix: m, diameter: 30, mode: "roller", moduleMm: 0.5 });
  assert.ok(wide.warnings.some(w => /foreshortened/.test(w)));
});

test("the artwork is centred on the circumference with the code vertically centred", () => {
  const d = makeRotaryQr({ matrix: matrixFor(TEXT), diameter: 90, mode: "chuck" });
  const xs = d.regions.flatMap(r => r.polygon.map(p => p[0])), ys = d.regions.flatMap(r => r.polygon.map(p => p[1]));
  assert.ok(Math.abs((Math.min(...xs) + Math.max(...xs)) / 2 - d.circumference / 2) < 1e-9);
  assert.ok(Math.abs((Math.min(...ys) + Math.max(...ys)) / 2 - d.height / 2) < 1e-9);
  assert.ok(Math.min(...xs) > ROTARY.seamMarginMm && Math.max(...xs) < d.circumference - ROTARY.seamMarginMm);
});

test("band: the motif count snaps to an integer so the pitch closes the circumference exactly", () => {
  for (const diameter of [20, 55, 80, 95.5, 130]) for (const motifMm of [3, 6.7, 12]) {
    const b = makeRotaryBand({ diameter, mode: "roller", motifMm });
    assert.ok(Number.isInteger(b.count) && b.count >= 1);
    assert.ok(Math.abs(b.count * b.pitch - Math.PI * diameter) < 1e-9);
    assert.equal(b.regions.length, b.count);
  }
});

test("band: nothing touches the seam or a neighbour, and every motif repeats the same shape", () => {
  for (const motif of ["bars", "diamonds"]) {
    const b = makeRotaryBand({ diameter: 80, motif, motifMm: 6 });
    const xs = b.regions.flatMap(r => r.polygon.map(p => p[0]));
    assert.ok(Math.min(...xs) > 0 && Math.max(...xs) < b.circumference);
    for (let i = 0; i < b.regions.length - 1; i++) {
      const aMax = Math.max(...b.regions[i].polygon.map(p => p[0])), bMin = Math.min(...b.regions[i + 1].polygon.map(p => p[0]));
      assert.ok(bMin - aMax > 0.1 * b.pitch - 1e-9);
    }
    // Same shape translated by exactly one pitch: the seam closes.
    const [r0, r1] = [b.regions[0].polygon, b.regions[1].polygon];
    r0.forEach(([x, y], i) => { assert.ok(Math.abs(r1[i][0] - x - b.pitch) < 1e-9 && Math.abs(r1[i][1] - y) < 1e-9); });
  }
});

test("band diamonds are real polygons that stay inside the band", () => {
  const b = makeRotaryBand({ diameter: 70, motif: "diamonds", heightMm: 8 });
  for (const r of b.regions) {
    assert.equal(r.polygon.length, 4);
    assert.ok(pointInPolygon([(r.polygon[0][0] + r.polygon[2][0]) / 2, 4], r.polygon));
    assert.ok(r.polygon.every(([x, y]) => y >= 0 && y <= 8 && x >= 0 && x <= b.circumference));
  }
});

test("diameters outside the RA3 mode range, and unknown modes, are rejected with the mode named", () => {
  assert.throws(() => makeRotaryBand({ diameter: 140, mode: "chuck" }), /Jaw chuck/);
  assert.throws(() => makeRotaryBand({ diameter: 2, mode: "roller" }), /Roller/);
  assert.throws(() => makeRotaryBand({ diameter: 80, mode: "ring" }), /Ring/);
  assert.throws(() => makeRotaryBand({ diameter: 80, mode: "sphere" }), /mode/);
  assert.throws(() => makeRotaryBand({ diameter: NaN }), /diameter/);
  assert.deepEqual([RA3_MODES.chuck.max, RA3_MODES.roller.min, RA3_MODES.roller.max, RA3_MODES.ring.min, RA3_MODES.ring.max], [130, 3, 198, 11, 70]);
});

test("other inputs are validated", () => {
  assert.throws(() => makeRotaryBand({ diameter: 80, heightMm: 1 }), /band height/);
  assert.throws(() => makeRotaryBand({ diameter: 80, motifMm: 1 }), /motif width/);
  assert.throws(() => makeRotaryBand({ diameter: 80, motif: "stars" }), /motif/);
  assert.throws(() => makeRotaryQr({ matrix: [[true]], diameter: 80 }), /matrix/);
  assert.throws(() => makeRotaryQr({ matrix: matrixFor(TEXT), diameter: 80, moduleMm: 0.1 }), /module size/);
  assert.throws(() => makeRotaryQr({ matrix: matrixFor(TEXT), diameter: 80, heightMm: 5 }), /artwork height/);
});

test("the SVG is the unrolled circumference wide, escapes the title and round-trips through svg-intake", () => {
  const b = makeRotaryBand({ diameter: 80, motif: "diamonds", title: '<img src=x><script>' });
  const svg = rotarySvg(b);
  assert.ok(!svg.includes("<img") && !svg.includes("<script>"));
  const info = inspectSvg(svg);
  assert.equal(info.ok, true, JSON.stringify(info.errors));
  assert.ok(Math.abs(info.widthMm - Math.PI * 80) < 1e-3 && info.heightMm === 10);
  const q = makeRotaryQr({ matrix: matrixFor(TEXT), diameter: 90, mode: "chuck" });
  const qi = inspectSvg(rotarySvg(q));
  assert.equal(qi.ok, true, JSON.stringify(qi.errors));
  assert.ok(svgToRegions(qi).length >= 1);
});

test("results pass the public laser-marking contract with no machine parameters", () => {
  for (const d of [makeRotaryBand({ diameter: 80 }), makeRotaryQr({ matrix: matrixFor(TEXT), diameter: 90, mode: "chuck" })]) {
    const r = rotaryResult(d);
    assert.deepEqual(validateFabricationResult(r).errors, []);
    assert.ok(!/power|speed|feed|gcode|passes|rpm/i.test(JSON.stringify(r)));
    assert.equal(r.process, "laser-marking");
  }
});
