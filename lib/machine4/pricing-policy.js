// Private machine4 economics and the dual-floor price policy, modelled on 3dprint4.me's
// lib/print-estimation/pricing-policy.js.
//
//   internal cost  = material + machine hours x passive $/h + tooling + touch labor + design labor
//   economic floor = internal cost / (1 - required minimum margin)
//   candidate      = max(market price, economic floor, minimum charge)
//
// SERVER-ONLY. Operating costs and margin must never ship to the browser; customers only ever see
// the resulting low/high range. Every number marked ASSUMPTION is the owner's to confirm.
//
// Purchase prices are list prices read on 2026-12-08: xTool F2 Ultra (dual 60 W MOPA + 40 W diode)
// $5,299 at xtool.com, Makera Carvera $5,799 at makera.com. The F2 Ultra UV price is not yet sourced.
export const PRICING_MODEL_VERSION = "2026-12-08.1";

function deepFreeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
}

export const DEFAULT_COST_MODEL = deepFreeze({
  version: PRICING_MODEL_VERSION,
  currency: "USD",
  provisional: true,
  electricityUsdPerKwh: 0.15, // same as 3dprint4.me
  machines: {
    laser: { costBasisUsd: 5299, serviceLifeYears: 5, annualMaintenanceRate: 0.08, runtimeHoursPerWeek: 20, weeksPerYear: 52, productiveUtilization: 0.6, averagePowerKw: 0.5, failureReworkRate: 0.05, toolingUsdPerHour: 0 },
    "uv-laser": { costBasisUsd: 5299, serviceLifeYears: 5, annualMaintenanceRate: 0.08, runtimeHoursPerWeek: 10, weeksPerYear: 52, productiveUtilization: 0.6, averagePowerKw: 0.4, failureReworkRate: 0.05, toolingUsdPerHour: 0 }, // ASSUMPTION: UV price unsourced, using the F2 Ultra price
    cnc: { costBasisUsd: 5799, serviceLifeYears: 5, annualMaintenanceRate: 0.1, runtimeHoursPerWeek: 15, weeksPerYear: 52, productiveUtilization: 0.6, averagePowerKw: 0.4, failureReworkRate: 0.1, toolingUsdPerHour: 3 },
    pcb: { costBasisUsd: 5799, serviceLifeYears: 5, annualMaintenanceRate: 0.1, runtimeHoursPerWeek: 10, weeksPerYear: 52, productiveUtilization: 0.6, averagePowerKw: 0.4, failureReworkRate: 0.1, toolingUsdPerHour: 4 }
  },
  labor: {
    baseWageUsdPerHour: 10, // same as 3dprint4.me
    burdenRate: 0.25,
    touchHoursPerJob: { laser: 0.25, "uv-laser": 0.25, cnc: 0.75, pcb: 0.5 }, // setup, framing, test pass, handling
    designCostUsdPerHour: 30 // ASSUMPTION: what skilled design labor costs us. The public design PRICE is $65/h; the floor must use cost, not price
  },
  pricing: {
    requiredMinimumMargin: 0.5,
    minimumJobChargeUsd: { laser: 30, "uv-laser": 30, cnc: 40, pcb: 30 }
  }
});

const finite = (v, name, min = 0) => {
  const x = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  if (typeof x !== "number" || !Number.isFinite(x) || x < min) throw new RangeError(`${name} must be a finite number of at least ${min}.`);
  return x;
};

/** Passive machine cost per successful hour: depreciation + maintenance + power, over billable hours. */
export function passiveRatePerHour(process, model = DEFAULT_COST_MODEL) {
  const m = model.machines[process];
  if (!m) throw new RangeError(`Unknown machine4 process "${process}".`);
  const annual = m.costBasisUsd / m.serviceLifeYears + m.costBasisUsd * m.annualMaintenanceRate;
  const hours = m.runtimeHoursPerWeek * m.weeksPerYear * m.productiveUtilization;
  const perHour = annual / hours + m.averagePowerKw * model.electricityUsdPerKwh;
  return perHour / (1 - m.failureReworkRate) + m.toolingUsdPerHour;
}

export const loadedWagePerHour = (model = DEFAULT_COST_MODEL) => model.labor.baseWageUsdPerHour * (1 + model.labor.burdenRate);

/** Internal cost of a job from its physical basis (see `basis` returned by fab-estimate.js). */
export function internalCost(basis, model = DEFAULT_COST_MODEL) {
  const process = basis?.process;
  if (!(process in model.machines)) throw new RangeError(`Unknown machine4 process "${process}".`);
  const hours = finite(basis.machineHours, "machineHours");
  const material = finite(basis.materialUsd, "materialUsd");
  const design = finite(basis.designHours ?? 0, "designHours");
  const machine = hours * passiveRatePerHour(process, model);
  const touch = model.labor.touchHoursPerJob[process] * loadedWagePerHour(model);
  const designLabor = design * model.labor.designCostUsdPerHour;
  return { material, machine, touch, designLabor, total: material + machine + touch + designLabor };
}

export function economicFloor(basis, model = DEFAULT_COST_MODEL) {
  const cost = internalCost(basis, model);
  return { ...cost, floor: cost.total / (1 - model.pricing.requiredMinimumMargin) };
}

/**
 * Apply the policy to a market estimate from fab-estimate.js: neither end of the range may sit below
 * the economic floor or the minimum charge. Returns the public estimate (no cost detail) and a private
 * audit record for the operator.
 */
export function applyPricingPolicy(estimate, model = DEFAULT_COST_MODEL) {
  const { basis } = estimate;
  const e = economicFloor(basis, model);
  const minimum = model.pricing.minimumJobChargeUsd[basis.process];
  const lowest = Math.max(minimum, Math.ceil(e.floor));
  const low = Math.max(estimate.low, lowest);
  // Keep a real range: if the floor lifted the low end past the market high, widen the top by 15%.
  const raised = low > estimate.low;
  const high = raised ? Math.max(estimate.high, Math.ceil(low * 1.15)) : Math.max(estimate.high, low);
  return {
    public: { low, high, confidence: estimate.confidence, breakdown: estimate.breakdown },
    private: { modelVersion: model.version, internalCostUsd: Number(e.total.toFixed(2)), economicFloorUsd: Number(e.floor.toFixed(2)), minimumChargeUsd: minimum, marketLow: estimate.low, marketHigh: estimate.high, floorApplied: raised, passiveRatePerHour: Number(passiveRatePerHour(basis.process, model).toFixed(2)) }
  };
}
