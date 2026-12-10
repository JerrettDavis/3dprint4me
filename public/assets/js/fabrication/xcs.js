// xTool Studio project (.xcs) reader, validator and experimental writer for the F2 Ultra.
//
// OPERATOR TOOLING. An .xcs file is JSON. This module parses one into plain geometry and laser
// profiles, checks its internal associations, and can write regions into a known-good template the
// operator supplies. It never ships a template: vendor project files and lab recipes stay private,
// and a written file must be reopened in xTool Studio and inspected before anyone relies on it.
//
// Findings from real F2 Ultra projects (2026-12-07) that this reader is built around:
//  - The laser source of a region is display.processingLightSource ("red" = MOPA fibre, "blue" =
//    diode). The plane-level LASER_PLANE.lightSourceMode is NOT reliable: colour-fill projects
//    have plane "blue" with every region "red".
//  - COLOR_FILL_ENGRAVE regions carry density 5000 and notResize, not a user-chosen line density.
//  - Display scale is not always uniform (x and y can differ), and text objects can be present.
//
// No imports. Distances are millimetres.
export const XCS_DEVICE = "GS004-CLASS-4";
export const XCS_EXT = "F2 Ultra";
export const MODES = Object.freeze({ fill: "FILL_VECTOR_ENGRAVING", color: "COLOR_FILL_ENGRAVE", vector: "VECTOR_ENGRAVING" });
const SOURCE_TO_LASER = Object.freeze({ red: "MOPA", blue: "blue diode" });
const LASER_TO_SOURCE = Object.freeze({ MOPA: "red", "blue diode": "blue" });

const isNum = v => typeof v === "number" && Number.isFinite(v);
const clone = v => JSON.parse(JSON.stringify(v));

/** Flatten an SVG path into closed or open point lists in path units. Supports M L H V C Q Z (abs and rel). */
export function parsePathData(d) {
  const tokens = String(d ?? "").match(/[MmLlHhVvCcQqZzSsTtAa]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi) ?? [];
  const subpaths = [];
  const unsupported = new Set();
  let current = null, cx = 0, cy = 0, sx = 0, sy = 0, cmd = "", i = 0;
  const num = () => Number(tokens[i++]);
  const hasNum = () => i < tokens.length && !/^[A-Za-z]$/.test(tokens[i]);
  const push = (x, y) => { cx = x; cy = y; current.points.push([x, y]); };
  while (i < tokens.length) {
    if (/^[A-Za-z]$/.test(tokens[i])) cmd = tokens[i++];
    const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
    if (C === "Z") { if (current) { current.closed = true; cx = sx; cy = sy; } continue; }
    if (C === "M") { const x = num(), y = num(); current = { points: [], closed: false }; subpaths.push(current); sx = rel ? cx + x : x; sy = rel ? cy + y : y; push(sx, sy); cmd = rel ? "l" : "L"; continue; }
    if (!current) { unsupported.add("missing M"); break; }
    if (C === "L") { while (hasNum()) { const x = num(), y = num(); push(rel ? cx + x : x, rel ? cy + y : y); } continue; }
    if (C === "H") { while (hasNum()) { const x = num(); push(rel ? cx + x : x, cy); } continue; }
    if (C === "V") { while (hasNum()) { const y = num(); push(cx, rel ? cy + y : y); } continue; }
    if (C === "C") {
      while (hasNum()) {
        const a = [num(), num(), num(), num(), num(), num()], ox = cx, oy = cy;
        const p = rel ? [ox + a[0], oy + a[1], ox + a[2], oy + a[3], ox + a[4], oy + a[5]] : a;
        for (let k = 1; k <= 12; k++) { const t = k / 12, u = 1 - t; push(u ** 3 * ox + 3 * u * u * t * p[0] + 3 * u * t * t * p[2] + t ** 3 * p[4], u ** 3 * oy + 3 * u * u * t * p[1] + 3 * u * t * t * p[3] + t ** 3 * p[5]); }
      }
      continue;
    }
    if (C === "Q") {
      while (hasNum()) {
        const a = [num(), num(), num(), num()], ox = cx, oy = cy;
        const p = rel ? [ox + a[0], oy + a[1], ox + a[2], oy + a[3]] : a;
        for (let k = 1; k <= 12; k++) { const t = k / 12, u = 1 - t; push(u * u * ox + 2 * u * t * p[0] + t * t * p[2], u * u * oy + 2 * u * t * p[1] + t * t * p[3]); }
      }
      continue;
    }
    unsupported.add(C);
    break;
  }
  return { subpaths, unsupported: [...unsupported] };
}

function boundsOf(points) {
  const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
}

/** Translate one region's processing record into the calibration profile shape. */
function profileOf(record) {
  const mode = record.data?.[record.processingType];
  const s = mode?.parameter?.customize ?? {};
  const laser = SOURCE_TO_LASER[s.processingLightSource] ?? null;
  const profile = { laser, mode: record.processingType, power_percent: s.power, speed_mm_s: s.speed, passes: s.repeat };
  if (isNum(s.density)) profile.lines_cm = s.density;
  if (laser === "MOPA") { if (isNum(s.mopaFrequency)) profile.frequency_khz = s.mopaFrequency; if (isNum(s.pulseWidth)) profile.pulse_ns = s.pulseWidth; }
  return profile;
}

/**
 * Parse an .xcs project (already JSON.parsed). Returns { meta, regions, texts, warnings, errors }.
 * Regions are PATH objects with their processing profile; geometry is in millimetres and absolute.
 * `errors` means the file is not safe to rely on; `warnings` are things the operator should look at.
 */
export function parseXcs(project) {
  const warnings = [], errors = [];
  const out = { meta: {}, regions: [], texts: [], warnings, errors };
  if (!project || typeof project !== "object") { errors.push("Not an object."); return out; }
  out.meta = { extName: project.extName ?? null, deviceId: project.device?.id ?? null, version: project.version ?? null, canvasCount: Array.isArray(project.canvas) ? project.canvas.length : 0 };
  if (project.extName !== XCS_EXT || project.device?.id !== XCS_DEVICE) errors.push(`Expected an ${XCS_EXT} project (${XCS_DEVICE}); got ${project.extName ?? "unknown"} / ${project.device?.id ?? "unknown"}.`);
  if (!Array.isArray(project.canvas) || project.canvas.length === 0) { errors.push("No canvas."); return out; }
  if (project.canvas.length > 1) warnings.push(`${project.canvas.length} canvases: only the first is read.`);
  const canvas = project.canvas[0];
  const entry = project.device?.data?.value?.find(([id]) => id === canvas.id);
  if (!entry) { errors.push("The canvas has no device entry (its id is not in device.data.value)."); return out; }
  const device = entry[1];
  const records = new Map((device.displays?.value ?? []).map(([id, rec]) => [id, rec]));
  const displayIds = new Set();
  const plane = device.data?.LASER_PLANE?.lightSourceMode;
  const sources = new Set();

  for (const d of canvas.displays ?? []) {
    if (displayIds.has(d.id)) errors.push(`Duplicate display id ${d.id}.`);
    displayIds.add(d.id);
    const rec = records.get(d.id);
    if (!rec) { warnings.push(`${d.type} "${d.name ?? d.id}" has no processing record.`); continue; }
    if (d.type === "TEXT") { out.texts.push({ id: d.id, text: String(d.text ?? d.customData?.text ?? "").slice(0, 200), x: d.x, y: d.y, processingType: rec.processingType }); continue; }
    if (d.type !== "PATH") { warnings.push(`Unsupported object type ${d.type}.`); continue; }
    if ((d.angle ?? 0) !== 0 || (d.skew?.x ?? 0) !== 0 || (d.skew?.y ?? 0) !== 0) warnings.push(`"${d.name ?? d.id}" is rotated or skewed; its polygon ignores that.`);
    const { subpaths, unsupported } = parsePathData(d.dPath);
    if (unsupported.length) warnings.push(`"${d.name ?? d.id}" uses unsupported path commands (${unsupported.join(", ")}).`);
    const sc = d.scale ?? { x: 1, y: 1 };
    const polys = subpaths.filter(sp => sp.points.length >= 3).map(sp => sp.points.map(([px, py]) => [d.x + px * sc.x, d.y + py * sc.y]));
    if (!polys.length) { warnings.push(`"${d.name ?? d.id}" has no usable polygon.`); continue; }
    const bb = boundsOf(polys.flat());
    if (isNum(d.width) && isNum(d.height) && (Math.abs(bb.w - d.width) > 0.05 || Math.abs(bb.h - d.height) > 0.05)) warnings.push(`"${d.name ?? d.id}": parsed size ${bb.w.toFixed(2)}x${bb.h.toFixed(2)} mm differs from its stored ${d.width.toFixed(2)}x${d.height.toFixed(2)} mm.`);
    const profile = profileOf(rec);
    if (!profile.laser) warnings.push(`"${d.name ?? d.id}" has an unrecognised laser source.`);
    else sources.add(LASER_TO_SOURCE[profile.laser]);
    if (rec.processIgnore) warnings.push(`"${d.name ?? d.id}" is set to be ignored in processing.`);
    out.regions.push({ id: d.id, name: d.name ?? null, closed: d.isClosePath === true, polygons: polys, polygon: polys[0], bounds: bb, profile });
  }
  for (const id of records.keys()) if (!displayIds.has(id)) errors.push(`Processing record ${id} has no matching canvas object.`);
  if (plane && sources.size === 1 && !sources.has(plane)) warnings.push(`Plane light source is "${plane}" but every region uses "${[...sources][0]}"; the per-region setting is what runs.`);
  if (sources.size > 1) warnings.push("Regions use more than one laser source.");
  return out;
}

/** Parse the JSON text of an .xcs file. Never throws; returns { errors } for bad input. */
export function parseXcsText(text) {
  if (typeof text !== "string" || text.length === 0) return { meta: {}, regions: [], texts: [], warnings: [], errors: ["Empty file."] };
  if (text.length > 60 * 1024 * 1024) return { meta: {}, regions: [], texts: [], warnings: [], errors: ["File is larger than 60 MB."] };
  try { return parseXcs(JSON.parse(text)); } catch { return { meta: {}, regions: [], texts: [], warnings: [], errors: ["Not valid JSON."] }; }
}

const pathD = (points, dx, dy, sx, sy) => points.map((p, i) => `${i ? "L" : "M"}${Number(((p[0] - dx) / sx).toFixed(7))} ${Number(((p[1] - dy) / sy).toFixed(7))}`).join(" ") + " Z";

/**
 * EXPERIMENTAL. Write a calibration-style job into a known-good template (the operator's own F2 Ultra
 * project, parsed JSON). `job` is { title, centerX, centerY, regions: [{ id, polygon, profile }] } in
 * millimetres, as produced by fabrication/calibration.js. The template must hold one closed PATH with
 * both fill parameter schemas. Reopen the result in xTool Studio and inspect every object.
 */
export function writeXcs(job, template, uuid = () => globalThis.crypto.randomUUID()) {
  if (template?.extName !== XCS_EXT || template?.device?.id !== XCS_DEVICE) throw new Error("Select a known-good F2 Ultra dual-laser XCS template");
  if (!job?.regions?.length) throw new Error("The job has no regions");
  const lasers = new Set(job.regions.map(r => r.profile.laser));
  if (lasers.size !== 1) throw new Error("Use a single laser per project");
  const p = clone(template), c = p.canvas?.[0];
  const dev = p.device?.data?.value?.find(([id]) => id === c?.id)?.[1];
  const shape = c?.displays?.find(d => d.type === "PATH" && d.isClosePath && d.scale?.x > 0);
  const records = dev?.displays?.value ?? [];
  const wantModes = [...new Set(job.regions.map(r => r.profile.mode))];
  const base = {};
  for (const mode of wantModes) base[mode] = records.find(([id, v]) => id === shape?.id && v.data?.[mode])?.[1] ?? records.find(([, v]) => v.data?.[mode])?.[1];
  if (!shape || wantModes.some(m => !base[m]) || !dev?.data?.LASER_PLANE) throw new Error("Template must contain a closed PATH and a parameter schema for every processing mode used");
  const cid = uuid();
  p.canvas = [c]; p.canvasId = c.id = cid; c.title = String(job.title ?? "Laser job").slice(0, 100); c.groupData = {}; c.displays = [];
  p.device.data.value = [[cid, dev]]; dev.displays.value = [];
  dev.data.LASER_PLANE.lightSourceMode = LASER_TO_SOURCE[[...lasers][0]];
  dev.data.LASER_PLANE.material = 0; dev.data.LASER_PLANE.thickness = null; dev.data.LASER_PLANE.xcsUsed = [];
  delete p.cover; p.modify = Date.now();
  const s = 25.4 / 96;
  job.regions.forEach((r, i) => {
    const q = r.profile, id = uuid();
    const xs = r.polygon.map(pt => pt[0]), ys = r.polygon.map(pt => pt[1]);
    const x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
    const X = job.centerX + x, Y = job.centerY + y;
    const a = clone(shape), b = clone(base[q.mode]);
    const label = q.lines_cm != null && q.mode !== MODES.color ? `${r.id} | ${q.power_percent}% | ${q.speed_mm_s} mm/s | ${q.lines_cm} LPC` : `${r.id} | ${q.power_percent}% | ${q.speed_mm_s} mm/s`;
    Object.assign(a, { id, sourceId: uuid(), groupTag: "", name: label, x: X, y: Y, offsetX: X, offsetY: Y, graphicX: X, graphicY: Y, width: w, height: h, zOrder: i + 1, angle: 0, scale: { x: s, y: s }, skew: { x: 0, y: 0 }, pivot: { x: 0, y: 0 }, localSkew: { x: 0, y: 0 }, dPath: pathD(r.polygon, x, y, s, s), points: [], isCompoundPath: false, lockState: false, visible: true, visibleState: true });
    b.processingType = q.mode; b.processIgnore = false;
    const mode = b.data[q.mode]; mode.materialType = "customize";
    const set = mode.parameter.customize;
    Object.assign(set, { processingLightSource: LASER_TO_SOURCE[q.laser], power: q.power_percent, speed: q.speed_mm_s, repeat: q.passes ?? 1, bitmapScanMode: "zMode" });
    if (q.lines_cm != null) set.density = q.lines_cm;
    if (q.laser === "MOPA") Object.assign(set, { mopaFrequency: q.frequency_khz, pulseWidth: q.pulse_ns });
    if (q.mode === MODES.fill) Object.assign(set, { crossAngle: false, scanAngle: 0, enableDelayPerLine: false });
    c.displays.push(a); dev.displays.value.push([id, b]);
  });
  return p;
}

// Settings the editor may change, with the limits it enforces. Frequency and pulse width are MOPA-only; a blue diode region ignores them.
export const EDIT_LIMITS = Object.freeze({
  power_percent: { min: 1, max: 100 },
  speed_mm_s: { min: 1, max: 6000 },
  passes: { min: 1, max: 100, integer: true },
  lines_cm: { min: 1, max: 5000 },
  frequency_khz: { min: 1, max: 4000 },
  pulse_ns: { min: 1, max: 1000 }
});
const EDIT_KEY = Object.freeze({ power_percent: "power", speed_mm_s: "speed", passes: "repeat", lines_cm: "density", frequency_khz: "mopaFrequency", pulse_ns: "pulseWidth" });

/**
 * Change laser settings on existing regions of an .xcs project (already JSON.parsed) and return a new project. Geometry, text, ordering and
 * every other field are left exactly as they were; the input is not mutated. `edits` maps a region id (as returned by parseXcs) to a partial
 * profile such as { power_percent: 15, speed_mm_s: 600 }. Throws on an unknown region, an unknown or out-of-range setting, a MOPA-only
 * setting on a diode region, a density change on a colour-fill region (it is fixed by the mode), or a project parseXcs reports errors for.
 * Reopen the result in xTool Studio and inspect every object before running it.
 */
export function editXcs(project, edits) {
  const parsed = parseXcs(project);
  if (parsed.errors.length) throw new Error(`Cannot edit this project: ${parsed.errors[0]}`);
  if (!edits || typeof edits !== "object" || Array.isArray(edits) || Object.keys(edits).length === 0) throw new Error("No edits given.");
  const byId = new Map(parsed.regions.map(r => [r.id, r]));
  const out = clone(project);
  const canvas = out.canvas[0];
  const device = out.device.data.value.find(([id]) => id === canvas.id)[1];
  const records = new Map(device.displays.value);
  for (const [id, change] of Object.entries(edits)) {
    const region = byId.get(id);
    if (!region) throw new Error(`Unknown region ${id}.`);
    if (!change || typeof change !== "object" || Object.keys(change).length === 0) throw new Error(`No settings given for ${id}.`);
    const record = records.get(id);
    const set = record.data?.[record.processingType]?.parameter?.customize;
    if (!set) throw new Error(`Region ${id} has no editable settings.`);
    for (const [key, value] of Object.entries(change)) {
      const limit = EDIT_LIMITS[key];
      if (!limit) throw new Error(`Unknown setting "${key}".`);
      if (!isNum(value) || value < limit.min || value > limit.max || (limit.integer && !Number.isInteger(value))) throw new Error(`${key} for ${id} must be ${limit.integer ? "a whole number " : "a number "}from ${limit.min} to ${limit.max}.`);
      if ((key === "frequency_khz" || key === "pulse_ns") && region.profile.laser !== "MOPA") throw new Error(`${key} applies only to MOPA regions; ${id} is ${region.profile.laser ?? "unknown"}.`);
      if (key === "lines_cm" && region.profile.mode === MODES.color) throw new Error(`Line density is fixed for colour fill (region ${id}).`);
      if (key === "lines_cm" && !isNum(set.density)) throw new Error(`Region ${id} has no line density to change.`);
      set[EDIT_KEY[key]] = value;
    }
  }
  out.modify = Date.now();
  return out;
}
