// Operator CLI: inspect an xTool project (.xcs) or an SVG before opening it in xTool Studio.
//   node scripts/inspect-fabrication.mjs path/to/file.xcs
//   node scripts/inspect-fabrication.mjs path/to/art.svg
// Read-only. Prints a summary, warnings and errors; exits 1 when the file has errors or is rejected.
import { readFileSync } from "node:fs";
import { extname } from "node:path";
import { parseXcsText } from "../public/assets/js/fabrication/xcs.js";
import { inspectSvg } from "../public/assets/js/fabrication/svg-intake.js";

const file = process.argv[2];
if (!file) { console.error("Usage: node scripts/inspect-fabrication.mjs <file.xcs|file.svg>"); process.exit(2); }
const text = readFileSync(file, "utf8");
const kind = extname(file).toLowerCase();
let errors = [], warnings = [];

if (kind === ".xcs") {
  const r = parseXcsText(text);
  errors = r.errors; warnings = r.warnings;
  console.log(`xTool project: ${r.meta.extName ?? "unknown"} (${r.meta.deviceId ?? "no device"}), ${r.regions.length} shape(s), ${r.texts.length} text object(s)`);
  const groups = new Map();
  for (const region of r.regions) {
    const p = region.profile;
    const key = `${p.laser ?? "?"} | ${p.mode} | ${p.power_percent}% | ${p.speed_mm_s} mm/s${p.lines_cm != null ? ` | ${p.lines_cm} lines/cm` : ""}${p.frequency_khz != null ? ` | ${p.frequency_khz} kHz` : ""}${p.pulse_ns != null ? ` | ${p.pulse_ns} ns` : ""}`;
    groups.set(key, (groups.get(key) ?? 0) + 1);
  }
  for (const [key, n] of [...groups].slice(0, 12)) console.log(`  ${String(n).padStart(3)} x ${key}`);
  if (groups.size > 12) console.log(`  ... and ${groups.size - 12} more distinct settings`);
} else if (kind === ".svg") {
  const r = inspectSvg(text);
  errors = r.errors; warnings = r.warnings;
  console.log(`SVG: ${r.ok ? "accepted" : "REJECTED"}${r.widthMm ? `, ${r.widthMm} x ${r.heightMm} mm` : ""}, ${r.counts.paths} path(s), ${r.counts.points} point(s)`);
  for (const c of r.colors) console.log(`  ${String(c.paths).padStart(3)} path(s) filled ${c.fill}`);
} else {
  console.error("Unsupported file type. Use .xcs or .svg.");
  process.exit(2);
}

for (const w of warnings) console.log(`  warning: ${w}`);
for (const e of errors) console.log(`  ERROR: ${e}`);
console.log(errors.length ? `\n${errors.length} error(s). Do not rely on this file.` : "\nNo errors. Still reopen it in xTool Studio and inspect before running.");
process.exit(errors.length ? 1 : 0);
