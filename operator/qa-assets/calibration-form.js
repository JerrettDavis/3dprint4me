// Pure helpers for the laser calibration page: turn the range inputs into laser profiles.
// No DOM and no network, so unit tests can import this file directly.
export const MAX_CELLS = 144;
export const COLOUR_FILL_DENSITY = 5000;

/** Parse "600, 800 1000" into [600, 800, 1000]. Throws a readable error on anything that is not a finite number. */
export function parseList(text, label) {
  const parts = String(text ?? "").split(/[\s,;]+/).filter(Boolean);
  if (parts.length === 0) throw new Error(`${label}: enter at least one value.`);
  return parts.map(part => {
    const value = Number(part);
    if (!Number.isFinite(value)) throw new Error(`${label}: "${part.slice(0, 20)}" is not a number.`);
    return value;
  });
}

/** Inclusive numeric range with a step, rounded to avoid 0.30000000000000004 style noise. */
export function range(from, to, step, label) {
  for (const [v, n] of [[from, "from"], [to, "to"], [step, "step"]]) if (!Number.isFinite(v)) throw new Error(`${label}: "${n}" must be a number.`);
  if (step <= 0) throw new Error(`${label}: the step must be above zero.`);
  if (to < from) throw new Error(`${label}: "to" must not be below "from".`);
  const count = Math.floor((to - from) / step + 1e-9) + 1;
  if (count > MAX_CELLS) throw new Error(`${label}: that range alone has ${count} values; the most a job can hold is ${MAX_CELLS}.`);
  return Array.from({ length: count }, (_, i) => Number((from + i * step).toFixed(6)));
}

/**
 * Cartesian product of the ranges as calibration profiles, one per cell. MOPA profiles carry frequency and
 * pulse width; blue diode profiles do not. Colour-fill mode always uses the fixed density seen in real projects.
 */
export function buildProfiles({ laser, mode, powers, speeds, densities, freqs, pulses }) {
  const isMopa = laser === "MOPA";
  const colour = mode === "COLOR_FILL_ENGRAVE";
  // Colour fill has no operator-chosen density: every real F2 Ultra colour project uses a fixed 5000 lines/cm.
  const dens = colour ? [COLOUR_FILL_DENSITY] : densities;
  const fs = isMopa ? freqs : [undefined];
  const ps = isMopa ? pulses : [undefined];
  const total = powers.length * speeds.length * dens.length * fs.length * ps.length;
  if (total > MAX_CELLS) throw new Error(`These ranges make ${total} cells; a job holds at most ${MAX_CELLS}. Narrow a range.`);
  const out = [];
  for (const power of powers) for (const speed of speeds) for (const d of dens) for (const f of fs) for (const p of ps) {
    const profile = { laser, mode, power_percent: power, speed_mm_s: speed, passes: 1 };
    if (d !== undefined) profile.lines_cm = d;
    if (isMopa) { profile.frequency_khz = f; profile.pulse_ns = p; }
    out.push(profile);
  }
  return out;
}

/** How many cells the current inputs would make, or an error message (never throws). */
export function countCells(inputs) {
  try {
    const colour = inputs.mode === "COLOR_FILL_ENGRAVE";
    const isMopa = inputs.laser === "MOPA";
    const n = range(inputs.powerFrom, inputs.powerTo, inputs.powerStep, "Power").length
      * parseList(inputs.speeds, "Speeds").length
      * (colour ? 1 : parseList(inputs.densities, "Line densities").length)
      * (isMopa ? parseList(inputs.freqs, "Frequencies").length * parseList(inputs.pulses, "Pulse widths").length : 1);
    return n > MAX_CELLS ? { error: `${n} cells is more than the ${MAX_CELLS} a job can hold.` } : { count: n };
  } catch (error) {
    return { error: error.message };
  }
}
