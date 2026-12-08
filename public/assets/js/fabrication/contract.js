// Process-discriminated fabrication result contract (version 1).
//
// A generator result says WHAT to make (geometry, artifacts) and never HOW a machine runs it. Laser
// designs are not machine jobs and CNC geometry is not a CAM toolpath, so executable machine
// parameters are rejected from public results. Existing print generators declare no `process` and
// resolve to "print-3d", so nothing about the current 3MF pipeline changes.
//
// No imports: this module runs in the browser, on the server and in tests.
export const FABRICATION_SCHEMA = "3dprint4me.fabrication/v1";
export const PROCESSES = Object.freeze(["print-3d", "laser-marking", "laser-cutting", "cnc-milling"]);
export const DEFAULT_PROCESS = "print-3d";

// Keys that make a result executable. Public results must never carry them, at any depth.
const EXECUTABLE_KEYS = Object.freeze(["gcode", "g_code", "nc", "toolpath", "toolpaths", "postprocessor", "feed", "feedrate", "feed_mm_min", "spindle", "rpm", "power_percent", "speed_mm_s", "lines_cm", "frequency_khz", "pulse_ns", "passes"]);

const MEDIA = Object.freeze({
  "print-3d": ["model/3mf", "image/png", "image/webp", "image/jpeg"],
  "laser-marking": ["image/svg+xml", "text/csv", "application/json"],
  "laser-cutting": ["image/svg+xml", "application/dxf", "image/vnd.dxf", "application/json"],
  "cnc-milling": ["application/dxf", "image/vnd.dxf", "model/step", "application/step", "application/json"]
});

/** The process a generator definition makes. Legacy definitions have none and are 3D prints. */
export function processOf(generator) {
  const process = generator?.process ?? DEFAULT_PROCESS;
  if (!PROCESSES.includes(process)) throw new Error(`Unknown fabrication process "${String(process).slice(0, 40)}"`);
  return process;
}

const isNum = v => typeof v === "number" && Number.isFinite(v);

function findExecutableKeys(value, path = "", out = []) {
  if (Array.isArray(value)) value.forEach((v, i) => findExecutableKeys(v, `${path}[${i}]`, out));
  else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      if (EXECUTABLE_KEYS.includes(k.toLowerCase())) out.push(`${path}.${k}`.replace(/^\./, ""));
      findExecutableKeys(v, `${path}.${k}`, out);
    }
  }
  return out;
}

function polygonErrors(polygon, label) {
  if (!Array.isArray(polygon) || polygon.length < 3) return [`${label}: a polygon needs at least 3 points.`];
  if (!polygon.every(p => Array.isArray(p) && p.length === 2 && isNum(p[0]) && isNum(p[1]))) return [`${label}: points must be finite [x, y] pairs in mm.`];
  return [];
}

function geometryErrors(process, geometry) {
  if (process === "print-3d") return [];
  if (!geometry || typeof geometry !== "object") return ["geometry is required for this process."];
  const errors = [];
  if (process === "laser-marking" || process === "laser-cutting") {
    if (!Array.isArray(geometry.regions) || geometry.regions.length === 0) errors.push("laser geometry needs at least one region.");
    else {
      const ids = new Set();
      geometry.regions.forEach((r, i) => {
        if (typeof r?.id !== "string" || !r.id) errors.push(`region ${i}: id is required.`);
        else if (ids.has(r.id)) errors.push(`region ${r.id}: duplicate id.`);
        else ids.add(r.id);
        errors.push(...polygonErrors(r?.polygon, `region ${r?.id ?? i}`));
      });
    }
  }
  if (process === "cnc-milling") {
    const s = geometry.stock;
    if (!s || !isNum(s.x) || !isNum(s.y) || !isNum(s.z) || s.x <= 0 || s.y <= 0 || s.z <= 0) errors.push("cnc geometry needs stock with positive x, y and z in mm.");
    if (typeof s?.material !== "string" || !s.material) errors.push("cnc stock needs a material id.");
    if (!Array.isArray(geometry.features)) errors.push("cnc geometry needs a features array (intent, not toolpaths).");
  }
  return errors;
}

/**
 * Validate a fabrication result. `audience` is "public" (customer-visible, no machine parameters) or
 * "operator" (private recipes and calibration allowed). Returns { ok, errors }.
 */
export function validateFabricationResult(result, { audience = "public" } = {}) {
  const errors = [];
  if (!result || typeof result !== "object") return { ok: false, errors: ["result must be an object."] };
  if (result.schema !== FABRICATION_SCHEMA) errors.push(`schema must be "${FABRICATION_SCHEMA}".`);
  if (typeof result.generatorId !== "string" || !/^[a-z0-9][a-z0-9-]*$/.test(result.generatorId)) errors.push("generatorId must be a kebab-case id.");
  if (!Number.isInteger(result.generatorVersion) || result.generatorVersion < 1) errors.push("generatorVersion must be a positive integer.");
  if (!PROCESSES.includes(result.process)) errors.push(`process must be one of ${PROCESSES.join(", ")}.`);
  if (result.units !== "mm") errors.push('units must be "mm".');
  if (!Array.isArray(result.warnings) || !result.warnings.every(w => typeof w === "string")) errors.push("warnings must be an array of strings.");
  if (!Array.isArray(result.recipeRefs) || !result.recipeRefs.every(r => typeof r?.id === "string" && typeof r?.revision === "string")) errors.push("recipeRefs must be an array of { id, revision }.");
  if (!Array.isArray(result.artifacts) || result.artifacts.length === 0) errors.push("at least one artifact is required.");
  else {
    const allowed = MEDIA[result.process] ?? [];
    result.artifacts.forEach((a, i) => {
      if (typeof a?.filename !== "string" || !a.filename || /[\\/]|\.\./.test(a.filename)) errors.push(`artifact ${i}: filename must be a plain file name.`);
      if (typeof a?.role !== "string" || !a.role) errors.push(`artifact ${i}: role is required.`);
      if (!allowed.includes(a?.mediaType)) errors.push(`artifact ${i}: media type ${String(a?.mediaType).slice(0, 40)} is not allowed for ${result.process}.`);
    });
  }
  if (PROCESSES.includes(result.process)) errors.push(...geometryErrors(result.process, result.geometry));
  if (audience === "public") for (const p of findExecutableKeys({ parameters: result.parameters, geometry: result.geometry })) errors.push(`${p}: executable machine parameters are not allowed in a public result.`);
  return { ok: errors.length === 0, errors };
}
