import test from "node:test";
import assert from "node:assert/strict";
import { pointSegmentDistance, pointInPolygon, pointPolygonDistance, roundedRectSignedDistance } from "../../public/assets/js/fabrication/geometry.js";
import { makeQrTag } from "../../public/assets/js/fabrication/laser-qr-tag.js";
import { makeJob, MODES } from "../../public/assets/js/fabrication/calibration.js";

test("point to segment distance covers the interior and both endpoints", () => {
  assert.equal(pointSegmentDistance([5, 3], [0, 0], [10, 0]), 3);
  assert.equal(pointSegmentDistance([-3, 4], [0, 0], [10, 0]), 5);
  assert.equal(pointSegmentDistance([13, 4], [0, 0], [10, 0]), 5);
  assert.equal(pointSegmentDistance([1, 1], [2, 2], [2, 2]), Math.SQRT2);
});

test("polygon distance is zero inside and edge distance outside, even when every corner is far", () => {
  const wide = [[-10, 0], [10, 0], [10, 1], [-10, 1]];
  assert.equal(pointInPolygon([0, 0.5], wide), true);
  assert.equal(pointPolygonDistance([0, 0.5], wide), 0);
  assert.equal(pointPolygonDistance([0, -2], wide), 2, "edge passes 2 mm from the point, corners are ~10 mm away");
});

test("rounded rectangle signed distance", () => {
  assert.ok(roundedRectSignedDistance([50, 30], 100, 60, 5) < 0);
  assert.ok(roundedRectSignedDistance([-1, 30], 100, 60, 5) > 0);
  assert.ok(Math.abs(roundedRectSignedDistance([0, 30], 100, 60, 5)) < 1e-9);
  // the very corner of the bounding box is outside the rounded corner by r*(sqrt2-1)
  assert.ok(Math.abs(roundedRectSignedDistance([0, 0], 100, 60, 5) - 5 * (Math.SQRT2 - 1)) < 1e-9);
});

// A dark module run is a full-width rectangle in row 0 of a QR code. It is the shape that defeats a vertex-only check.
function matrixWithTopRun(n) {
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, () => r === 0));
}

test("QR: a row whose edge passes under the hole is rejected even though its corners clear the keep-out", () => {
  const matrix = matrixWithTopRun(29);
  // Force a module size that puts row 0 across the hole's x position.
  assert.throws(() => makeQrTag({ matrix, blank: 30, moduleMm: 0.5, hole: { diameter: 3, edgeOffset: 2, keepOut: 6 } }), /hole keep-out/);
});

test("calibration: a wide region whose edge crosses the hole keep-out is rejected", () => {
  const profile = { laser: "MOPA", mode: MODES.color, power_percent: 40, speed_mm_s: 300, lines_cm: 500, frequency_khz: 100, pulse_ns: 80, passes: 1 };
  // A single 14 mm cell: its corners are ~7.2 mm from the hole (clear of the 4 mm limit) but its top edge is only 1.5 mm away.
  assert.throws(() => makeJob({ profiles: [profile], columns: 1, cell: 14, gap: 1, blank: 40, edgeReserve: 2, hole: { diameter: 3, edgeOffset: 10, keepOut: 2.5 } }), /hole keep-out/);
});
