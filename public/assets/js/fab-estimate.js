// Non-binding estimates for machine4.me services (laser, CNC, PCB). Pure functions with no
// imports so they run in the browser, the server and unit tests alike.
//
// This file is the customer-visible MARKET price, like the 3dprint4.me rate card. The private
// economic floor (what the job costs us) lives in lib/machine4/pricing-policy.js and is applied on
// the server, so operating costs and margin never ship to the browser.
//
// STILL PROVISIONAL: the market rates below come from public benchmarks (see `sources`), not from
// this shop's own costs or decisions. The owner reviews them before any price is shown to a customer.
export const FAB_RATES = Object.freeze({
  provisional: true,
  sources: Object.freeze({
    laser: "Small and custom laser shops charge about $25-$50/h, service work $40-$100/h (OMTech, Maker's Chest, 1Laser, 2026); setup $10-$30 per custom job; minimum order $25-$30.",
    cnc: "US 3-axis rates are about $40-$80/h for job shops and $70-$110/h for prototype and R&D shops (Rialto, HDProto, Jiga, Fabcon, 2026); setup and programming are 30-50% of prototype cost.",
    pcb: "No market source collected yet: these numbers are placeholders."
  }),
  laser: {
    setup: 20,
    machineHour: 60,
    minimum: 30,
    // Rough cut/engrave minutes per square inch of work area by operation.
    minutesPerSqIn: { engrave: 0.35, cut: 0.15, mark: 0.2 },
    // Material cost per square inch of stock consumed.
    materialPerSqIn: { wood: 0.05, acrylic: 0.12, leather: 0.1, anodized: 0.18, metal: 0.25, glass: 0.2, customer: 0 },
    // The xTool O1 is a UV/DTF inkjet printer, not a laser, so it is not an option here.
    machines: { f2ultra: "xTool F2 Ultra", f2uv: "xTool F2 Ultra UV", auto: "xTool (best fit)" }
  },
  cnc: {
    setup: 40,
    machineHour: 75,
    minimum: 40,
    materialPerCubicIn: { aluminum: 3.5, brass: 6, plastic: 1.2, wood: 0.6, foam: 0.2, customer: 0 },
    complexityHours: { simple: [0.5, 1], fitted: [1, 2.5], complex: [2.5, 6] }
  },
  pcb: {
    setup: 30,
    minimum: 30,
    boardBase: 15,
    perSqIn: 1.5,
    layers: { 1: 1, 2: 1.4 },
    finishAdd: { none: 0, solderMask: 12, silkscreen: 8 },
    designHourly: 65,
    machineHour: 75,
    // Milling a board takes roughly this long per square inch (placeholder).
    hoursPerSqIn: 0.15
  },
  quantityDiscount: [
    { min: 25, multiplier: 0.75 },
    { min: 10, multiplier: 0.85 },
    { min: 5, multiplier: 0.92 }
  ]
});

const n = (v, d = 0) => (v == null || String(v).trim() === "" || !Number.isFinite(Number(v)) ? d : Number(v));
const discount = (q, rates) => rates.quantityDiscount.find(t => q >= t.min)?.multiplier ?? 1;
// `basis` is what the job physically needs (machine hours, material, units). The server uses it to
// compute the private economic floor; the customer only sees low, high, confidence and breakdown.
const band = (subtotal, spread, minimum, confidence, breakdown, basis) => {
  const low = Math.max(minimum, Math.round(subtotal * (1 - spread)));
  return { low, high: Math.max(low, Math.round(subtotal * (1 + spread))), confidence, breakdown, basis, minimum };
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
  return band(subtotal, known ? 0.2 : 0.35, r.minimum, known ? "better" : "rough", {
    service: "Laser engraving and cutting",
    operation: op,
    material: d.material || "wood",
    machine: r.machines[d.machine] || r.machines.auto,
    quantity: String(q),
    assumption: known ? `${n(d.widthIn)} x ${n(d.heightIn)} in work area` : "4 x 4 in work area assumed"
  }, { process: /uv/i.test(String(d.machine)) ? "uv-laser" : "laser", machineHours: hours * q, materialUsd: area * material * q, units: q });
}

export function cncEstimate(d = {}, rates = FAB_RATES) {
  const r = rates.cnc;
  const q = Math.max(1, Math.round(n(d.quantity, 1)));
  const [lo, hi] = r.complexityHours[d.complexity] ?? r.complexityHours.fitted;
  const volume = Math.max(0.5, n(d.widthIn, 3) * n(d.heightIn, 3) * n(d.thicknessIn, 0.5));
  const material = (r.materialPerCubicIn[d.material] ?? r.materialPerCubicIn.aluminum) * volume;
  const mult = q * discount(q, rates);
  const base = r.setup + material * mult;
  return band((base + lo * r.machineHour * mult + base + hi * r.machineHour * mult) / 2, (hi - lo) / (hi + lo) + 0.1, r.minimum, "rough", {
    service: "CNC milling",
    material: d.material || "aluminum",
    machine: "Makera Carvera",
    quantity: String(q),
    assumption: `${d.complexity || "fitted"} part, ${volume.toFixed(1)} cu in stock`
  }, { process: "cnc", machineHours: ((lo + hi) / 2) * q, materialUsd: material * q, units: q });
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
  return band(subtotal, d.needsDesign === "yes" ? 0.4 : 0.22, r.minimum, "rough", {
    service: "PCB manufacturing",
    layers: String(d.layers || 2),
    machine: "Makera Carvera",
    quantity: String(q),
    assumption: `${area.toFixed(1)} sq in board${design ? ", layout design included" : ""}`
  }, { process: "pcb", machineHours: area * r.hoursPerSqIn * layers * q, materialUsd: (r.boardBase + area * r.perSqIn) * 0.4 * q, units: q, designHours: d.needsDesign === "yes" ? 2 : 0 });
}

export function fabEstimate(d = {}, rates = FAB_RATES) {
  switch (d.service) {
    case "laser": return laserEstimate(d, rates);
    case "cnc": return cncEstimate(d, rates);
    case "pcb": return pcbEstimate(d, rates);
    default: throw new Error(`Unknown machine4.me service "${d.service}"`);
  }
}
