import test from "node:test";
import assert from "node:assert/strict";
import { makePlate, expandPattern, toDxf, plateResult, LIMITS, MATERIALS } from "../../public/assets/js/fabrication/cnc-plate.js";
import { validateFabricationResult } from "../../public/assets/js/fabrication/contract.js";
import { checkMaterial } from "../../lib/machine4/compatibility.js";

const plate = over => makePlate({ width: 100, height: 60, thickness: 6, material: "aluminum", cornerRadius: 5, holes: [{ x: 15, y: 15, diameter: 5 }], ...over });

test("a plate describes stock, outline, holes and intent-only features", () => {
  const p = plate();
  assert.deepEqual(p.stock, { x: 100, y: 60, z: 6, material: "aluminum" });
  assert.equal(p.holes.length, 1);
  assert.deepEqual(p.features.map(f => f.type), ["profile", "hole"]);
  const json = JSON.stringify(p);
  for (const banned of ["toolpath", "gcode", "feed", "spindle", "rpm"]) assert.ok(!json.includes(banned), banned);
});

test("every material the generator offers is allowed for CNC by the server policy", () => {
  for (const m of MATERIALS) assert.equal(checkMaterial("cnc", m).allowed, true, m);
  assert.throws(() => plate({ material: "steel" }), /Unsupported material/);
});

test("size and thickness limits come from the machine envelope", () => {
  assert.throws(() => plate({ width: LIMITS.maxX + 1 }), /width/);
  assert.throws(() => plate({ height: LIMITS.maxY + 1 }), /height/);
  assert.throws(() => plate({ thickness: 0.1 }), /thickness/);
  assert.throws(() => plate({ cornerRadius: 40 }), /corner radius/);
});

test("minimum feature rules: hole size, edge wall, hole-to-hole wall", () => {
  assert.throws(() => plate({ holes: [{ x: 15, y: 15, diameter: 1 }] }), /diameter/);
  assert.throws(() => plate({ holes: [{ x: 3, y: 30, diameter: 4 }] }), /edge/);
  assert.throws(() => plate({ holes: [{ x: 20, y: 30, diameter: 5 }, { x: 24, y: 30, diameter: 5 }] }), /wall/);
  assert.doesNotThrow(() => plate({ holes: [{ x: 20, y: 30, diameter: 5 }, { x: 28, y: 30, diameter: 5 }] }));
});

test("holes stay out of rounded corners", () => {
  assert.throws(() => plate({ cornerRadius: 12, holes: [{ x: 4, y: 4, diameter: 2 }] }), /corner|edge/);
  assert.doesNotThrow(() => plate({ cornerRadius: 12, holes: [{ x: 14, y: 14, diameter: 4 }] }));
});

test("grid and bolt-circle patterns expand to explicit holes", () => {
  const grid = expandPattern({ type: "grid", columns: 3, rows: 2, pitchX: 20, pitchY: 15, originX: 20, originY: 15, diameter: 4 });
  assert.equal(grid.length, 6);
  assert.deepEqual(grid[4], { x: 40, y: 30, diameter: 4 });
  const bolts = expandPattern({ type: "bolt-circle", count: 6, radius: 20, centerX: 50, centerY: 30, diameter: 4 });
  assert.equal(bolts.length, 6);
  for (const b of bolts) assert.ok(Math.abs(Math.hypot(b.x - 50, b.y - 30) - 20) < 1e-9);
  assert.throws(() => expandPattern({ type: "spiral" }), /Unknown hole pattern/);
  assert.equal(plate({ holes: [], pattern: { type: "bolt-circle", count: 6, radius: 20, centerX: 50, centerY: 30, diameter: 4 } }).holes.length, 6);
});

test("too-dense patterns are rejected", () => {
  assert.throws(() => plate({ holes: [], pattern: { type: "grid", columns: 20, rows: 20, pitchX: 4, pitchY: 4, originX: 5, originY: 5, diameter: 3 } }));
});

test("DXF contains the outline lines, corner arcs and one circle per hole, and ends cleanly", () => {
  const dxf = toDxf(plate({ holes: [{ x: 20, y: 30, diameter: 5 }, { x: 40, y: 30, diameter: 5 }] }));
  const count = t => dxf.split("\n").filter(l => l === t).length;
  assert.equal(count("LINE"), 4);
  assert.equal(count("ARC"), 4);
  assert.equal(count("CIRCLE"), 2);
  assert.ok(dxf.endsWith("EOF\n"));
  assert.equal(toDxf(plate({ cornerRadius: 0, holes: [] })).split("\n").filter(l => l === "ARC").length, 0);
});

test("the result passes the public contract and carries a CAM-required warning", () => {
  const r = plateResult(plate());
  assert.deepEqual(validateFabricationResult(r), { ok: true, errors: [] });
  assert.equal(r.process, "cnc-milling");
  assert.match(r.warnings[0], /CAM/);
});

test("rounded corners: the wall is measured to the arc, including holes just outside the corner zone", () => {
  // Corner radius 12. A hole at (14,14) clears the arc by more than the 1.5 mm wall; a 2 mm hole at (4.5,4.5)
  // sits in the corner zone and is too close to the arc even though it is 3.5 mm from both straight edges.
  assert.doesNotThrow(() => plate({ cornerRadius: 12, holes: [{ x: 14, y: 14, diameter: 4 }] }));
  assert.throws(() => plate({ cornerRadius: 12, holes: [{ x: 4.5, y: 4.5, diameter: 2 }] }), /rounded outline/);
  // Exactly on the straight-edge limit is allowed; just inside it is not.
  assert.doesNotThrow(() => plate({ cornerRadius: 12, holes: [{ x: 3.5, y: 30, diameter: 4 }] }));
  assert.throws(() => plate({ cornerRadius: 12, holes: [{ x: 3.4, y: 30, diameter: 4 }] }), /edge/);
});
