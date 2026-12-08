// POST /api/estimate: a non-binding laser / CNC / PCB estimate for machine4.me.
//
// Stateless: no database, no storage, no secrets, no outbound requests. It revalidates everything the
// browser says (material ban list, accepted file types) and never echoes raw input back.
//
// OFF by default. The rates in fab-estimate.js are placeholders until the owner supplies real ones, so
// the endpoint answers 503 unless M4_ESTIMATES_ENABLED=1 is set on the project.
import { validateFabRequest } from "./_shared/lib/machine4/compatibility.js";
import { fabEstimate } from "./_shared/public/assets/js/fab-estimate.js";
import { applyPricingPolicy } from "./_shared/lib/machine4/pricing-policy.js";

const MAX_BODY_BYTES = 8 * 1024;
const SERVICES = new Set(["laser", "cnc", "pcb"]);
const num = (v, lo, hi) => (Number.isFinite(Number(v)) && v !== "" && v !== null ? Math.min(hi, Math.max(lo, Number(v))) : undefined);
const text = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function send(res, status, body, headers = {}) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) return req.body;
  let total = 0;
  const chunks = [];
  for await (const chunk of req) {
    total += chunk.length;
    if (total > MAX_BODY_BYTES) { const e = new Error("too large"); e.status = 413; throw e; }
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"); } catch { const e = new Error("bad json"); e.status = 400; throw e; }
}

export default async function handler(req, res) {
  try {
    if (process.env.M4_ESTIMATES_ENABLED !== "1") return send(res, 503, { error: "Online estimates are not available yet. Please request a quote by email." });
    if (req.method !== "POST") return send(res, 405, { error: "Method not allowed." }, { Allow: "POST" });
    const type = String(req.headers?.["content-type"] || "").split(";", 1)[0].trim().toLowerCase();
    if (type !== "application/json") return send(res, 415, { error: "Send application/json." });
    if (Number(req.headers?.["content-length"]) > MAX_BODY_BYTES) return send(res, 413, { error: "Request is too large." });

    const input = await readBody(req);
    const service = text(input.service, 12);
    if (!SERVICES.has(service)) return send(res, 400, { error: "Choose laser, cnc or pcb." });
    const material = text(input.material, 40) || (service === "pcb" ? "fr4-copper" : "");
    if (!material) return send(res, 400, { error: "Choose a material, or customer-supplied." });
    const machine = text(input.machine, 40);
    const kind = service === "laser" && /uv/i.test(machine) ? "uv-laser" : service;
    const fileNames = Array.isArray(input.fileNames) ? input.fileNames.slice(0, 8).map(f => text(f, 120)).filter(Boolean) : [];

    const check = validateFabRequest({ process: kind, material, fileNames });
    if (!check.ok) return send(res, 422, { error: check.errors[0], errors: check.errors.slice(0, 8) });

    const estimate = fabEstimate({
      service, material, machine,
      operation: text(input.operation, 12) || undefined,
      complexity: text(input.complexity, 12) || undefined,
      layers: num(input.layers, 1, 2),
      needsDesign: input.needsDesign === "yes" ? "yes" : undefined,
      solderMask: input.solderMask === "yes" ? "yes" : undefined,
      silkscreen: input.silkscreen === "yes" ? "yes" : undefined,
      quantity: num(input.quantity, 1, 500),
      widthIn: num(input.widthIn, 0.1, 60), heightIn: num(input.heightIn, 0.1, 60), thicknessIn: num(input.thicknessIn, 0.05, 6)
    });
    // The private economic floor and minimum charge are applied here, on the server. Only the resulting
    // range goes back: operating costs, margin and the cost basis never leave this function.
    const priced = applyPricingPolicy(estimate);
    return send(res, 200, { nonBinding: true, needsOperator: check.needsOperator, estimate: priced.public });
  } catch (error) {
    if (error?.status) return send(res, error.status, { error: error.status === 413 ? "Request is too large." : "The request body must be valid JSON." });
    console.error("estimate failed");
    return send(res, 500, { error: "The service could not complete this request." });
  }
}
