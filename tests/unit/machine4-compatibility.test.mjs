import test from "node:test";
import assert from "node:assert/strict";
import { checkMaterial, checkFileName, validateFabRequest } from "../../lib/machine4/compatibility.js";

test("banned materials are rejected with a reason, regardless of other fields", () => {
  for (const material of ["pvc", "plastic-abs", "ptfe", "leather-chrome"]) {
    const r = validateFabRequest({ process: "laser", material, fileNames: ["a.svg"] });
    assert.equal(r.ok, false, material);
    assert.ok(r.errors[0].length > 10);
  }
});

test("ok material and accepted file pass without operator review", () => {
  const r = validateFabRequest({ process: "laser", material: "wood", fileNames: ["logo.SVG"] });
  assert.deepEqual(r, { ok: true, errors: [], needsOperator: false });
});

test("restricted and unknown materials pass but flag operator review", () => {
  assert.equal(validateFabRequest({ process: "cnc", material: "customer-supplied" }).needsOperator, true);
  const unknown = checkMaterial("laser", "mystery-plastic");
  assert.equal(unknown.allowed, true);
  assert.equal(unknown.needsOperator, true);
});

test("unknown process is rejected", () => {
  assert.equal(validateFabRequest({ process: "plasma", material: "wood" }).ok, false);
});

test("file types are enforced per process", () => {
  assert.equal(checkFileName("pcb", "board.gbr").allowed, true);
  assert.equal(checkFileName("pcb", "board.svg").allowed, false);
  assert.equal(checkFileName("cnc", "part.step").allowed, true);
  assert.equal(checkFileName("laser", "malware.exe").allowed, false);
  assert.equal(checkFileName("laser", "noextension").allowed, false);
});

test("PCB stock only works for the PCB process", () => {
  assert.equal(checkMaterial("pcb", "fr4-copper").allowed, true);
  assert.equal(checkMaterial("laser", "fr4-copper").allowed, false);
});
