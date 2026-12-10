// Pure summary logic for the project check page; the parsers are injected so this runs in Node tests and in the browser.
/** Pure summary of a file's text, used by the page and unit-tested. Returns { title, lines, warnings, errors }. */
export function summarise(name, text, { parseXcsText, inspectSvg }) {
  const ext = name.toLowerCase().split(".").pop();
  if (ext === "xcs") {
    const r = parseXcsText(text);
    const groups = new Map();
    for (const region of r.regions) {
      const p = region.profile;
      const key = `${p.laser ?? "?"} | ${p.mode} | ${p.power_percent}% | ${p.speed_mm_s} mm/s${p.lines_cm != null ? ` | ${p.lines_cm} lines/cm` : ""}${p.frequency_khz != null ? ` | ${p.frequency_khz} kHz` : ""}${p.pulse_ns != null ? ` | ${p.pulse_ns} ns` : ""}`;
      groups.set(key, (groups.get(key) ?? 0) + 1);
    }
    return { title: `xTool project: ${r.meta.extName ?? "unknown"} (${r.meta.deviceId ?? "no device"}), ${r.regions.length} shape(s), ${r.texts.length} text object(s)`,
      lines: [...groups].slice(0, 12).map(([k, n]) => `${n} × ${k}`).concat(groups.size > 12 ? [`and ${groups.size - 12} more distinct settings`] : []), warnings: r.warnings, errors: r.errors };
  }
  if (ext === "svg") {
    const r = inspectSvg(text);
    return { title: `SVG: ${r.ok ? "accepted" : "REJECTED"}${r.widthMm ? `, ${r.widthMm} × ${r.heightMm} mm` : ""}, ${r.counts.paths} path(s), ${r.counts.points} point(s)`,
      lines: r.colors.map(c => `${c.paths} path(s) filled ${c.fill}`), warnings: r.warnings, errors: r.errors };
  }
  return { title: "Unsupported file type", lines: [], warnings: [], errors: ["Use a .xcs or .svg file."] };
}


export const EDIT_FIELDS = Object.freeze([
  { key: "power_percent", label: "Power %", mopaOnly: false },
  { key: "speed_mm_s", label: "Speed mm/s", mopaOnly: false },
  { key: "passes", label: "Passes", mopaOnly: false },
  { key: "frequency_khz", label: "Frequency kHz", mopaOnly: true },
  { key: "pulse_ns", label: "Pulse ns", mopaOnly: true }
]);
export const MAX_EDIT_ROWS = 200;

/**
 * Turn the table's raw input strings into an edits object for editXcs: only fields that differ from the file's current profile.
 * `rows` is [{ id, profile, values: { power_percent: "15", ... } }]. A blank or unchanged value is skipped; text that is not a number
 * is returned as an error so the page can say which field is wrong instead of sending NaN on.
 */
export function collectEdits(rows) {
  const edits = {}, errors = [];
  for (const row of rows) {
    for (const [key, raw] of Object.entries(row.values)) {
      const text = String(raw ?? "").trim();
      if (text === "") continue;
      const n = Number(text);
      if (!Number.isFinite(n)) { errors.push(`${row.id}: "${text}" is not a number for ${key}.`); continue; }
      if (n === row.profile[key]) continue;
      (edits[row.id] ??= {})[key] = n;
    }
  }
  return { edits, errors };
}
