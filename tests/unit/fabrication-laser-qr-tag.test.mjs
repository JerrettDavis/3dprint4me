import test from "node:test";
import assert from "node:assert/strict";
import qrcode from "qrcode-generator";
import jsQR from "jsqr";
import { makeQrTag, tagSvg, tagResult, QR_LASER } from "../../public/assets/js/fabrication/laser-qr-tag.js";
import { validateFabricationResult } from "../../public/assets/js/fabrication/contract.js";

function matrixFor(text, level = "M") {
  const qr = qrcode(0, level);
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => qr.isDark(r, c)));
}

// Rasterize the REAL blank, worst case for a scanner: everything outside the disc and the attachment
// hole is dark, marked modules are dark, and the rest of the blank is light. Decode with jsQR.
function decodeTag(tag, pxPerModule = 16) {
  const scale = pxPerModule / tag.moduleMm;
  const size = Math.ceil(tag.blank * scale) + 8;
  const half = size / 2;
  const data = new Uint8ClampedArray(size * size * 4);
  const marks = tag.regions.map(r => ({ x0: r.polygon[0][0], y0: r.polygon[0][1], x1: r.polygon[2][0], y1: r.polygon[2][1] }));
  for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
    const x = (px - half + 0.5) / scale, y = (py - half + 0.5) / scale;
    let dark = Math.hypot(x, y) > tag.blank / 2;
    if (!dark && tag.hole && Math.hypot(x - tag.hole.x, y - tag.hole.y) < tag.hole.diameter / 2) dark = true;
    if (!dark) dark = marks.some(m => x >= m.x0 && x < m.x1 && y >= m.y0 && y < m.y1);
    const i = (py * size + px) * 4, v = dark ? 0 : 255;
    data[i] = data[i + 1] = data[i + 2] = v; data[i + 3] = 255;
  }
  return jsQR(data, size, size, { inversionAttempts: "dontInvert" });
}

const URL_TEXT = "https://3dprint4.me/t/abc123";

test("the laid-out blank, with a dark surround and a dark hole, decodes back to the exact payload", () => {
  const tag = makeQrTag({ matrix: matrixFor(URL_TEXT), blank: 30 });
  assert.equal(decodeTag(tag)?.data, URL_TEXT);
});

test("decodes at several blank sizes and hole settings", () => {
  for (const [blank, hole] of [[25, null], [30, undefined], [40, { diameter: 4, edgeOffset: 2, keepOut: 1.5 }], [50, null]]) {
    const tag = makeQrTag({ matrix: matrixFor(URL_TEXT), blank, ...(hole === undefined ? {} : { hole }) });
    assert.equal(decodeTag(tag)?.data, URL_TEXT, `blank ${blank}`);
  }
});

test("every marked vertex clears the edge reserve and hole keep-out", () => {
  const tag = makeQrTag({ matrix: matrixFor(URL_TEXT), blank: 40, hole: { diameter: 4, edgeOffset: 2, keepOut: 1.5 } });
  const limit = tag.blank / 2 - QR_LASER.edgeReserveMm;
  for (const r of tag.regions) for (const [x, y] of r.polygon) {
    assert.ok(Math.hypot(x, y) <= limit + 1e-9);
    assert.ok(Math.hypot(x - tag.hole.x, y - tag.hole.y) >= tag.hole.diameter / 2 + tag.hole.keepOut - 1e-9);
  }
});

test("runs are merged: far fewer regions than dark modules, same marked area", () => {
  const matrix = matrixFor(URL_TEXT);
  const dark = matrix.flat().filter(Boolean).length;
  const tag = makeQrTag({ matrix, blank: 30, hole: null });
  assert.ok(tag.regions.length < dark);
  const area = tag.regions.reduce((s, r) => s + (r.polygon[1][0] - r.polygon[0][0]) * (r.polygon[2][1] - r.polygon[0][1]), 0);
  assert.ok(Math.abs(area - dark * tag.moduleMm ** 2) < 1e-6);
});

test("too-small modules are rejected; marginal ones warn", () => {
  const long = matrixFor("x".repeat(220));
  assert.throws(() => makeQrTag({ matrix: long, blank: 20, hole: null }), /floor|exceeds/);
  const tag = makeQrTag({ matrix: matrixFor(URL_TEXT), blank: 30, hole: null, moduleMm: 0.3 });
  assert.ok(tag.warnings.some(w => /marginal/.test(w)));
});

test("a code that cannot fit the blank is rejected", () => {
  assert.throws(() => makeQrTag({ matrix: matrixFor(URL_TEXT), blank: 30, hole: null, moduleMm: 1 }), /edge reserve/);
});

test("malformed matrices are rejected", () => {
  assert.throws(() => makeQrTag({ matrix: [[true]] }), /21 to 177/);
  assert.throws(() => makeQrTag({ matrix: Array.from({ length: 21 }, () => [true]) }), /square/);
  assert.throws(() => makeQrTag({ matrix: null }), /21 to 177/);
});

test("the result passes the public contract and always demands a physical scan test", () => {
  const tag = makeQrTag({ matrix: matrixFor(URL_TEXT), blank: 30 });
  const result = tagResult(tag);
  assert.deepEqual(validateFabricationResult(result), { ok: true, errors: [] });
  assert.ok(result.warnings.some(w => /physical scan test/.test(w)));
  const svg = tagSvg({ ...tag, title: '<b onload="x">' });
  assert.ok(!svg.includes("<b "));
  assert.ok(svg.includes('id="qr"'));
});
