import test from "node:test";
import assert from "node:assert/strict";
import { fabEstimate, laserEstimate, cncEstimate, pcbEstimate, FAB_RATES } from "../../public/assets/js/fab-estimate.js";

test("rates are flagged provisional until the owner supplies real ones", () => {
  assert.equal(FAB_RATES.provisional, true);
});

for (const service of ["laser", "cnc", "pcb"]) {
  test(`${service}: valid band, minimum applied, no unrelated fields needed`, () => {
    const e = fabEstimate({ service });
    assert.ok(e.low >= FAB_RATES[service].minimum, `${service} respects its own minimum`);
    assert.ok(e.high >= e.low);
    assert.ok(e.breakdown.assumption);
  });
}

test("laser: bigger area and quantity cost more; quantity discount applies per unit", () => {
  const small = laserEstimate({ widthIn: 2, heightIn: 2 });
  const big = laserEstimate({ widthIn: 12, heightIn: 12 });
  assert.ok(big.high > small.high);
  const one = laserEstimate({ widthIn: 6, heightIn: 6, quantity: 1 });
  const ten = laserEstimate({ widthIn: 6, heightIn: 6, quantity: 10 });
  assert.ok(ten.low < one.low * 10);
});

test("laser: known dimensions tighten confidence", () => {
  assert.equal(laserEstimate({ widthIn: 3, heightIn: 3 }).confidence, "better");
  assert.equal(laserEstimate({}).confidence, "rough");
});

test("cnc: complexity and material move the estimate", () => {
  assert.ok(cncEstimate({ complexity: "complex" }).high > cncEstimate({ complexity: "simple" }).high);
  assert.ok(cncEstimate({ material: "brass" }).high > cncEstimate({ material: "foam" }).high);
});

test("pcb: layout design widens the band and adds cost", () => {
  const plain = pcbEstimate({});
  const design = pcbEstimate({ needsDesign: "yes" });
  assert.ok(design.high > plain.high);
  assert.ok(design.high - design.low > plain.high - plain.low);
});

test("garbage input is tolerated; unknown service throws", () => {
  assert.doesNotThrow(() => laserEstimate({ widthIn: "abc", quantity: -3, operation: "zzz", material: "zzz" }));
  assert.throws(() => fabEstimate({ service: "print" }), /Unknown machine4/);
});
