import test from "node:test";
import assert from "node:assert/strict";
import { FABRICATION_SCHEMA, PROCESSES, processOf, validateFabricationResult } from "../../public/assets/js/fabrication/contract.js";
import { GENERATORS } from "../../public/assets/js/customize/registry.js";

const square = [[0, 0], [5, 0], [5, 5], [0, 5]];
const base = over => ({
  schema: FABRICATION_SCHEMA, generatorId: "medallion", generatorVersion: 1, process: "laser-marking", units: "mm",
  parameters: { diameter_mm: 30 }, geometry: { regions: [{ id: "front", polygon: square }] },
  artifacts: [{ filename: "front.svg", mediaType: "image/svg+xml", role: "front" }], recipeRefs: [], warnings: [], ...over
});

test("every existing generator resolves to print-3d and none declares a process (no behavior change)", () => {
  const all = Object.values(GENERATORS);
  assert.ok(all.length > 10);
  for (const g of all) {
    assert.equal(Object.hasOwn(g, "process"), false, `${g.id} must not declare a process yet`);
    assert.equal(processOf(g), "print-3d", g.id);
  }
});

test("processOf rejects unknown processes and accepts all four", () => {
  for (const p of PROCESSES) assert.equal(processOf({ process: p }), p);
  assert.throws(() => processOf({ process: "plasma" }), /Unknown fabrication process/);
});

test("a valid laser, print and cnc result passes", () => {
  assert.deepEqual(validateFabricationResult(base()), { ok: true, errors: [] });
  assert.equal(validateFabricationResult(base({ process: "print-3d", geometry: null, artifacts: [{ filename: "a.3mf", mediaType: "model/3mf", role: "model" }] })).ok, true);
  const cnc = base({ process: "cnc-milling", geometry: { stock: { x: 100, y: 60, z: 6, material: "aluminum" }, features: [{ type: "pocket" }] }, artifacts: [{ filename: "plate.dxf", mediaType: "application/dxf", role: "profile" }] });
  assert.equal(validateFabricationResult(cnc).ok, true);
});

test("schema, units, version, process and id are all enforced", () => {
  for (const bad of [{ schema: "x" }, { units: "in" }, { generatorVersion: 0 }, { process: "plasma" }, { generatorId: "Bad_ID" }]) {
    assert.equal(validateFabricationResult(base(bad)).ok, false, JSON.stringify(bad));
  }
  assert.equal(validateFabricationResult(null).ok, false);
});

test("laser geometry: closed finite polygons, unique ids", () => {
  assert.equal(validateFabricationResult(base({ geometry: { regions: [] } })).ok, false);
  assert.equal(validateFabricationResult(base({ geometry: { regions: [{ id: "a", polygon: [[0, 0], [1, 1]] }] } })).ok, false);
  assert.equal(validateFabricationResult(base({ geometry: { regions: [{ id: "a", polygon: [[0, 0], [1, NaN], [2, 2]] }] } })).ok, false);
  assert.equal(validateFabricationResult(base({ geometry: { regions: [{ id: "a", polygon: square }, { id: "a", polygon: square }] } })).ok, false);
});

test("CNC geometry is intent, never toolpaths or G-code", () => {
  const cnc = g => base({ process: "cnc-milling", geometry: g, artifacts: [{ filename: "p.dxf", mediaType: "application/dxf", role: "profile" }] });
  const stock = { x: 10, y: 10, z: 5, material: "aluminum" };
  assert.equal(validateFabricationResult(cnc({ stock: { ...stock, z: 0 }, features: [] })).ok, false);
  assert.equal(validateFabricationResult(cnc({ stock, features: [] })).ok, true);
  const withGcode = validateFabricationResult(cnc({ stock, features: [{ type: "pocket", toolpath: [[0, 0]] }], gcode: "G1 X0" }));
  assert.equal(withGcode.ok, false);
  assert.ok(withGcode.errors.some(e => /toolpath/.test(e)) && withGcode.errors.some(e => /gcode/.test(e)));
});

test("public results reject machine parameters at any depth; operator results allow them", () => {
  const withRecipe = base({ parameters: { nested: [{ power_percent: 40, speed_mm_s: 300 }] } });
  assert.equal(validateFabricationResult(withRecipe).ok, false);
  assert.equal(validateFabricationResult(withRecipe, { audience: "operator" }).ok, true);
});

test("artifacts: plain file names and process-appropriate media types only", () => {
  const art = a => base({ artifacts: [a] });
  assert.equal(validateFabricationResult(art({ filename: "../x.svg", mediaType: "image/svg+xml", role: "f" })).ok, false);
  assert.equal(validateFabricationResult(art({ filename: "a/b.svg", mediaType: "image/svg+xml", role: "f" })).ok, false);
  assert.equal(validateFabricationResult(art({ filename: "x.nc", mediaType: "text/x-gcode", role: "f" })).ok, false);
  assert.equal(validateFabricationResult(art({ filename: "x.3mf", mediaType: "model/3mf", role: "f" })).ok, false, "3MF is not a laser artifact");
  assert.equal(validateFabricationResult(base({ artifacts: [] })).ok, false);
});
