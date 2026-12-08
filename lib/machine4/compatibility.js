// Server-side revalidation of machine4.me requests against the data in public/assets/js/fabrication/data/. Browser input is never
// trusted: a banned material or unsupported file type is rejected here regardless of the form.
// Static imports, never fs reads: the Vercel function bundle and the native Docker image include
// public/assets/js but not machine4/, so reading from disk crashed the API at startup.
import MATERIALS from "../../public/assets/js/fabrication/data/materials.js";
import FORMATS from "../../public/assets/js/fabrication/data/formats.js";

export const PROCESSES = Object.freeze([...MATERIALS.processes]);

/**
 * Check a material against a process.
 * Returns { allowed, level, needsOperator, reason }. Unknown materials need operator review.
 */
export function checkMaterial(process, materialId) {
  if (!PROCESSES.includes(process)) return { allowed: false, level: "banned", needsOperator: false, reason: "Unknown process." };
  const material = MATERIALS.materials.find((m) => m.id === materialId);
  if (!material) return { allowed: true, level: "restricted", needsOperator: true, reason: "Unknown material. An operator must identify it first." };
  const level = material[process];
  if (level === "banned") return { allowed: false, level, needsOperator: false, reason: material.reason || `${material.label} cannot be used for this process.` };
  return { allowed: true, level, needsOperator: level === "restricted", reason: level === "restricted" ? (material.reason || "Operator approval required.") : "" };
}

/** Check an uploaded file name against the formats a process accepts. */
export function checkFileName(process, fileName) {
  const accepted = FORMATS[process]?.accept;
  if (!accepted) return { allowed: false, reason: "Unknown process." };
  const ext = String(fileName).toLowerCase().split(".").pop();
  return accepted.includes(ext) ? { allowed: true, reason: "" } : { allowed: false, reason: `".${ext}" files are not accepted. Accepted: ${accepted.join(", ")}.` };
}

/** Validate a whole request. Returns { ok, errors[], needsOperator }. */
export function validateFabRequest({ process, material, fileNames = [] } = {}) {
  const errors = [];
  const m = checkMaterial(process, material);
  if (!m.allowed) errors.push(m.reason);
  for (const f of fileNames) {
    const r = checkFileName(process, f);
    if (!r.allowed) errors.push(`${f}: ${r.reason}`);
  }
  return { ok: errors.length === 0, errors, needsOperator: m.needsOperator };
}
