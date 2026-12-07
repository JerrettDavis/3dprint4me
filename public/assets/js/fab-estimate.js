// Non-binding estimates for machine4.me services (laser, CNC, PCB). Pure functions with no
// imports so they run in the browser, the server and unit tests alike.
//
// PROVISIONAL RATES: these are placeholders to be replaced with the owner's real machine rates
// and material costs (docs/MACHINE4-EXPANSION.md, open questions). They are not published prices.
export const FAB_RATES = Object.freeze({
  provisional: true,
  minimum: 20,
  laser: {
    setup: 10,
    machineHour: 45,
    // Rough cut/engrave minutes per square inch of work area by operation.
    minutesPerSqIn: { engrave: 0.35, cut: 0.15, mark: 0.2 },
    // Material cost per square inch of stock consumed.
    materialPerSqIn: { wood: 0.05, acrylic: 0.12, leather: 0.1, anodized: 0.18, metal: 0.25, glass: 0.2, customer: 0 },
    machines: { f2ultra: "xTool F2 Ultra", f2uv: "xTool F2 Ultra UV", o1: "xTool O1", auto: "xTool (best fit)" }
  },
  cnc: {
    setup: 25,
    machineHour: 60,
    materialPerCubicIn: { aluminum: 3.5, brass: 6, plastic: 1.2, wood: 0.6, foam: 0.2, customer: 0 },
    complexityHours: { simple: [0.5, 1], fitted: [1, 2.5], complex: [2.5, 6] }
  },
  pcb: {
    setup: 30,
    boardBase: 15,
    perSqIn: 1.5,
    layers: { 1: 1, 2: 1.4 },
    finishAdd: { none: 0, solderMask: 12, silkscreen: 8 },
    designHourly: 65
  },
  quantityDiscount: [
    { min: 25, multiplier: 0.75 },
    { min: 10, multiplier: 0.85 },
    { min: 5, multiplier: 0.92 }
  ]
});

const n = (v, d = 0) => (v == null || String(v).trim() === "" || !Number.isFinite(Number(v)) ? d : Number(v));
const discount = (q, rates) => rates.quantityDiscount.find(t => q >= t.min)?.multiplier ?? 1;
const band = (subtotal, spread, rates, confidence, breakdown) => {
  const floor = rates.minimum;
  const low = Math.max(floor, Math.round(subtotal * (1 - spread)));
  return { low, high: Math.max(low, Math.round(subtotal * (1 + spread))), confidence, breakdown };
};

export function laserEstimate(d = {}, rates = FAB_RATES) {
  const r = rates.laser;
  const q = Math.max(1, Math.round(n(d.quantity, 1)));
  const area = Math.max(0.25, n(d.widthIn, 4) * n(d.heightIn, 4));
  const op = r.minutesPerSqIn[d.operation] != null ? d.operation : "engrave";
  const hours = (area * r.minutesPerSqIn[op]) / 60;
  const material = r.materialPerSqIn[d.material] ?? r.materialPerSqIn.wood;
  const unit = hours * r.machineHour + area * material;
  const subtotal = r.setup + unit * q * discount(q, rates);
  const known = d.widthIn && d.heightIn;
  return band(subtotal, known ? 0.2 : 0.35, rates, known ? "better" : "rough", {
    service: "Laser engraving and cutting",
    operation: op,
    material: d.material || "wood",
    machine: r.machines[d.machine] || r.machines.auto,
    quantity: String(q),
    assumption: known ? `${n(d.widthIn)} x ${n(d.heightIn)} in work area` : "4 x 4 in work area assumed"
  });
}

export function cncEstimate(d = {}, rates = FAB_RATES) {
  const r = rates.cnc;
  const q = Math.max(1, Math.round(n(d.quantity, 1)));
  const [lo, hi] = r.complexityHours[d.complexity] ?? r.complexityHours.fitted;
  const volume = Math.max(0.5, n(d.widthIn, 3) * n(d.heightIn, 3) * n(d.thicknessIn, 0.5));
  const material = (r.materialPerCubicIn[d.material] ?? r.materialPerCubicIn.aluminum) * volume;
  const mult = q * discount(q, rates);
  const base = r.setup + material * mult;
  return band((base + lo * r.machineHour * mult + base + hi * r.machineHour * mult) / 2, (hi - lo) / (hi + lo) + 0.1, rates, "rough", {
    service: "CNC milling",
    material: d.material || "aluminum",
    machine: "Makera Carvera",
    quantity: String(q),
    assumption: `${d.complexity || "fitted"} part, ${volume.toFixed(1)} cu in stock`
  });
}

export function pcbEstimate(d = {}, rates = FAB_RATES) {
  const r = rates.pcb;
  const q = Math.max(1, Math.round(n(d.quantity, 1)));
  const area = Math.max(1, n(d.widthIn, 2) * n(d.heightIn, 2));
  const layers = r.layers[d.layers] ?? r.layers[2];
  const finish = (d.solderMask === "yes" ? r.finishAdd.solderMask : 0) + (d.silkscreen === "yes" ? r.finishAdd.silkscreen : 0);
  const unit = (r.boardBase + area * r.perSqIn) * layers + finish;
  const design = d.needsDesign === "yes" ? r.designHourly * 2 : 0;
  const subtotal = r.setup + unit * q * discount(q, rates) + design;
  return band(subtotal, d.needsDesign === "yes" ? 0.4 : 0.22, rates, "rough", {
    service: "PCB manufacturing",
    layers: String(d.layers || 2),
    machine: "Makera Carvera",
    quantity: String(q),
    assumption: `${area.toFixed(1)} sq in board${design ? ", layout design included" : ""}`
  });
}

export function fabEstimate(d = {}, rates = FAB_RATES) {
  switch (d.service) {
    case "laser": return laserEstimate(d, rates);
    case "cnc": return cncEstimate(d, rates);
    case "pcb": return pcbEstimate(d, rates);
    default: throw new Error(`Unknown machine4.me service "${d.service}"`);
  }
}
