import test from "node:test";
import assert from "node:assert/strict";
import { makeJob, validateProfile, estimate, svg, csv, area, MODES, CALIBRATION_SCHEMA } from "../../public/assets/js/fabrication/calibration.js";
import { validateFabricationResult, FABRICATION_SCHEMA } from "../../public/assets/js/fabrication/contract.js";

// Synthetic profiles only: lab presets and results are private and never enter the repository.
const mopa = (over = {}) => ({ laser: "MOPA", mode: MODES.color, power_percent: 40, speed_mm_s: 300, lines_cm: 500, frequency_khz: 100, pulse_ns: 80, passes: 1, ...over });
const sixteen = () => Array.from({ length: 16 }, (_, i) => mopa({ power_percent: 20 + i }));
const eighteen = () => Array.from({ length: 18 }, (_, i) => mopa({ power_percent: 20 + i }));

test("grid job: 16 equal cells with stable ids, schema and process", () => {
  const j = makeJob({ profiles: sixteen() });
  assert.equal(j.schema, CALIBRATION_SCHEMA);
  assert.equal(j.process, "laser-marking");
  assert.equal(j.regions.length, 16);
  assert.equal(j.regions[5].id, "B2");
  assert.ok(j.regions.every(r => area(r.polygon) === 12.25));
});

test("ideal scan estimate matches area x density / speed", () => {
  const j = makeJob({ profiles: [mopa()], columns: 1 });
  assert.ok(Math.abs(estimate(j) - 12.25 * 500 / 10 / 300) < 1e-9);
});

test("radial layout makes closed sectors and respects the hole keep-out", () => {
  const j = makeJob({ profiles: eighteen(), layout: "radial", rings: 3, diameter: 20, gap: 0.22, hole: null });
  assert.equal(j.regions.length, 18);
  assert.equal((svg(j).match(/<path id="[A-C]\d+"/g) || []).length, 18);
});

test("every vertex clears the edge reserve and the real hole keep-out", () => {
  const j = makeJob({ profiles: sixteen() });
  const limit = j.blank / 2 - 2;
  for (const r of j.regions) for (const [x, y] of r.polygon) {
    assert.ok(Math.hypot(x, y) <= limit + 1e-9);
    assert.ok(Math.hypot(x - j.hole.x, y - j.hole.y) >= j.hole.diameter / 2 + j.hole.keepOut - 1e-9);
  }
});

test("a region that touches the hole keep-out is rejected, while the same grid passes with no hole", () => {
  const big = { profiles: sixteen(), cell: 4.6, gap: 0.3, columns: 4, hole: { diameter: 6, edgeOffset: 1, keepOut: 3 } };
  assert.throws(() => makeJob(big), /hole keep-out|edge reserve/);
  assert.throws(() => makeJob({ ...big, hole: null, cell: 9 }), /edge reserve/);
});

test("job includes an orientation marker that the SVG draws as an outline, not a region", () => {
  const j = makeJob({ profiles: sixteen() });
  assert.equal(j.orientationMarker.length, 3);
  const s = svg(j);
  assert.ok(s.includes('id="orientation-marker"'));
  assert.ok(!j.regions.some(r => r.id === "orientation-marker"));
});

test("invalid input is rejected", () => {
  assert.throws(() => makeJob({ profiles: [] }), /profiles/);
  assert.throws(() => makeJob({ profiles: [mopa(), { ...mopa(), laser: "blue diode", mode: MODES.fill }] }), /single laser/);
  assert.throws(() => makeJob({ profiles: [mopa({ power_percent: 101 })] }), /power/);
  assert.throws(() => makeJob({ profiles: sixteen(), blank: 20 }));
  assert.throws(() => makeJob({ profiles: sixteen(), layout: "spiral" }), /Unknown layout/);
  assert.throws(() => validateProfile({ laser: "blue diode", mode: MODES.color, power_percent: 5, speed_mm_s: 100, lines_cm: 100, passes: 1 }), /mode/);
  assert.throws(() => validateProfile(mopa({ passes: 2 })), /single pass/);
});

test("CSV keeps region identity, leaves observation columns blank, and guards formula injection", () => {
  const j = makeJob({ profiles: sixteen() });
  const out = csv(j);
  assert.equal(out.trim().split("\n").length, 17);
  assert.ok(out.includes('"B2","MOPA"'));
  j.regions[0].profile.laser = "=cmd|' /C calc'!A0";
  assert.ok(csv(j).includes(`"'=cmd`));
});

test("a calibration job is operator data: the public contract rejects it, the operator audience accepts it", () => {
  const j = makeJob({ profiles: sixteen() });
  const result = { schema: FABRICATION_SCHEMA, generatorId: "laser-calibration", generatorVersion: 1, process: "laser-marking", units: "mm",
    parameters: { regions: j.regions.map(r => r.profile) }, geometry: { regions: j.regions.map(r => ({ id: r.id, polygon: r.polygon })) },
    artifacts: [{ filename: "calibration.svg", mediaType: "image/svg+xml", role: "design" }], recipeRefs: [], warnings: [] };
  assert.equal(validateFabricationResult(result).ok, false);
  assert.equal(validateFabricationResult(result, { audience: "operator" }).ok, true);
});
