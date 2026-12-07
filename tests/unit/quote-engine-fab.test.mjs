import test from "node:test";
import assert from "node:assert/strict";
import { calculateEstimate, formatEstimate, buildRequestSummary } from "../../public/assets/js/quote-engine.js";

test("laser, CNC and PCB services route to the fabrication estimator", () => {
  for (const service of ["laser", "cnc", "pcb"]) {
    const e = calculateEstimate({ service });
    assert.ok(e.low > 0 && e.high >= e.low, service);
    assert.match(formatEstimate(e), /^\$\d+(–\$\d+)?$/);
  }
  assert.match(calculateEstimate({ service: "pcb" }).breakdown.service, /PCB/);
});

test("3dprint4.me services are unaffected", () => {
  assert.equal(calculateEstimate({ service: "print" }).breakdown.service, "Print my model");
  assert.equal(calculateEstimate({ service: "consult", consultType: "hour" }).low, 65);
  assert.equal(calculateEstimate({}).breakdown.service, "Print my model", "unknown service still falls back to print");
});

test("request summary source comes from the brand, which is 3dprint4.me here", () => {
  const data = { service: "print", name: "A", email: "a@b.co", description: "x", terms: true };
  assert.equal(buildRequestSummary(data, calculateEstimate(data)).source, "3dprint4.me");
});
