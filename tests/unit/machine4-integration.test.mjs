import test from "node:test";
import assert from "node:assert/strict";
import qrcode from "qrcode-generator";
import { makePlate, plateResult } from "../../public/assets/js/fabrication/cnc-plate.js";
import { makeQrTag, tagResult } from "../../public/assets/js/fabrication/laser-qr-tag.js";
import { validateFabricationResult } from "../../public/assets/js/fabrication/contract.js";
import { calculateEstimate, formatEstimate } from "../../public/assets/js/quote-engine.js";
import { normalizeProjectRequest } from "../../lib/validation.js";
import { selectBrand } from "../../brands/index.mjs";

const m4 = selectBrand("machine4me");
const p3 = selectBrand("3dprint4me");

function qrMatrix(text) {
  const q = qrcode(0, "M");
  q.addData(text);
  q.make();
  const n = q.getModuleCount();
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => q.isDark(r, c)));
}

// Build the request the way a machine4 order form would: from a generator result and its estimate.
function requestFrom(result, { service, material, machine }) {
  const estimate = calculateEstimate({ service, material, machine, widthIn: 1.2, heightIn: 1.2 });
  return {
    projectTitle: "Integration", description: "From a generator", consent: true, contact: { name: "Pat", email: "pat@example.com" },
    service, serviceLabel: result.generatorId, files: result.artifacts.map(a => ({ name: a.filename, size: 2000 })),
    specifications: { material, ...(machine ? { machine } : {}) },
    estimate: { low: estimate.low, high: estimate.high, formatted: formatEstimate(estimate), confidence: estimate.confidence, breakdown: estimate.breakdown }
  };
}

test("QR tag: generator -> public contract -> estimate -> machine4 server validation", () => {
  const result = tagResult(makeQrTag({ matrix: qrMatrix("https://machine4.me/t/abc123"), blank: 30 }));
  assert.deepEqual(validateFabricationResult(result), { ok: true, errors: [] });
  const request = normalizeProjectRequest(requestFrom(result, { service: "laser", material: "anodized-aluminum", machine: "xTool F2 Ultra UV" }), m4);
  assert.equal(request.service, "laser");
  assert.equal(request.source, "machine4.me");
  assert.deepEqual(request.files.map(f => f.name), ["qr-tag.svg"]);
  assert.ok(request.estimate.low > 0 && request.estimate.high >= request.estimate.low);
});

test("CNC plate: generator -> public contract -> estimate -> machine4 server validation", () => {
  const plate = makePlate({ width: 80, height: 50, thickness: 6, material: "aluminum", cornerRadius: 4, holes: [{ x: 10, y: 10, diameter: 4 }, { x: 70, y: 40, diameter: 4 }] });
  const result = plateResult(plate);
  assert.deepEqual(validateFabricationResult(result), { ok: true, errors: [] });
  const request = normalizeProjectRequest(requestFrom(result, { service: "cnc", material: plate.stock.material }), m4);
  assert.equal(request.service, "cnc");
  assert.deepEqual(request.files.map(f => f.name), ["cnc-plate.dxf"]);
});

test("a plate material the generator offers but the server bans for that process is still rejected on submit", () => {
  // The generator allows polycarbonate plates; CNC allows it. A laser request for it must not pass.
  const result = tagResult(makeQrTag({ matrix: qrMatrix("hello world 12345"), blank: 30 }));
  assert.throws(() => normalizeProjectRequest(requestFrom(result, { service: "laser", material: "polycarbonate" }), m4), /./);
});

test("the same machine4 requests are refused by the 3dprint4me deployment", () => {
  const result = tagResult(makeQrTag({ matrix: qrMatrix("https://machine4.me/t/abc123"), blank: 30 }));
  assert.throws(() => normalizeProjectRequest(requestFrom(result, { service: "laser", material: "wood" }), p3), /supported service/);
});
