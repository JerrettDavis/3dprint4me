import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_COST_MODEL, passiveRatePerHour, loadedWagePerHour, internalCost, economicFloor, applyPricingPolicy } from "../../lib/machine4/pricing-policy.js";
import { fabEstimate, FAB_RATES } from "../../public/assets/js/fab-estimate.js";

test("passive machine rate follows the documented formula (laser)", () => {
  const m = DEFAULT_COST_MODEL.machines.laser;
  const annual = m.costBasisUsd / m.serviceLifeYears + m.costBasisUsd * m.annualMaintenanceRate;
  const hours = m.runtimeHoursPerWeek * m.weeksPerYear * m.productiveUtilization;
  const expected = (annual / hours + m.averagePowerKw * DEFAULT_COST_MODEL.electricityUsdPerKwh) / (1 - m.failureReworkRate) + m.toolingUsdPerHour;
  assert.ok(Math.abs(passiveRatePerHour("laser") - expected) < 1e-9);
  assert.ok(passiveRatePerHour("cnc") > passiveRatePerHour("laser"), "tooling wear makes CNC cost more per hour");
  assert.throws(() => passiveRatePerHour("plasma"), /Unknown machine4 process/);
});

test("loaded wage matches 3dprint4.me ($10 + 25% burden)", () => assert.equal(loadedWagePerHour(), 12.5));

test("economic floor = internal cost / (1 - margin)", () => {
  const e = economicFloor({ process: "laser", machineHours: 2, materialUsd: 10 });
  assert.ok(Math.abs(e.floor - e.total / 0.5) < 1e-9);
  assert.equal(e.touch, 0.25 * 12.5);
});

test("design labor is costed at our cost, not the public price (no double-counted margin)", () => {
  assert.equal(DEFAULT_COST_MODEL.labor.designCostUsdPerHour < FAB_RATES.pcb.designHourly, true);
  const c = internalCost({ process: "pcb", machineHours: 0, materialUsd: 0, designHours: 2 });
  assert.equal(c.designLabor, 2 * DEFAULT_COST_MODEL.labor.designCostUsdPerHour);
});

test("minimum charge wins for tiny jobs and the floor wins when a job would lose money", () => {
  const tiny = applyPricingPolicy(fabEstimate({ service: "laser", material: "wood", widthIn: 3, heightIn: 3 }));
  assert.equal(tiny.public.low, 30);
  assert.equal(tiny.public.high, 30);
  assert.equal(tiny.private.floorApplied, false);
  const heavy = fabEstimate({ service: "cnc", material: "brass", widthIn: 5, heightIn: 4, thicknessIn: 0.5, complexity: "complex", quantity: 5 });
  const r = applyPricingPolicy(heavy);
  assert.ok(r.public.low >= r.private.economicFloorUsd - 1);
  assert.equal(r.private.floorApplied, r.public.low > heavy.low);
});

test("no job is ever priced below its floor, across a grid of inputs", () => {
  for (const service of ["laser", "cnc", "pcb"]) for (const quantity of [1, 5, 50]) for (const size of [1, 4, 12]) for (const complexity of ["simple", "fitted", "complex"]) {
    const material = service === "cnc" ? "brass" : service === "laser" ? "metal" : undefined;
    const r = applyPricingPolicy(fabEstimate({ service, material, quantity, widthIn: size, heightIn: size, thicknessIn: 0.5, complexity, needsDesign: size === 12 ? "yes" : "no" }));
    assert.ok(r.public.low >= Math.floor(r.private.economicFloorUsd), `${service} q${quantity} ${size}in ${complexity}`);
    assert.ok(r.public.high >= r.public.low);
  }
});

test("the public result never carries operating costs, margin or the cost basis", () => {
  const r = applyPricingPolicy(fabEstimate({ service: "cnc", material: "aluminum" }));
  const out = JSON.stringify(r.public);
  for (const secret of ["internalCost", "economicFloor", "margin", "passiveRate", "basis", "machineHours", "materialUsd"]) assert.ok(!out.includes(secret), secret);
});

test("estimates describe the O1 correctly: it is not a laser option", () => {
  assert.ok(!Object.values(FAB_RATES.laser.machines).some(v => /O1/.test(v)));
});

test("market rates stay inside the cited public benchmarks", () => {
  assert.ok(FAB_RATES.laser.machineHour >= 25 && FAB_RATES.laser.machineHour <= 100);
  assert.ok(FAB_RATES.laser.setup >= 10 && FAB_RATES.laser.setup <= 30);
  assert.ok(FAB_RATES.laser.minimum >= 25 && FAB_RATES.laser.minimum <= 80);
  assert.ok(FAB_RATES.cnc.machineHour >= 40 && FAB_RATES.cnc.machineHour <= 110);
  assert.equal(FAB_RATES.provisional, true, "owner has not yet confirmed prices");
});
