import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildShared, SHARED, REPO_ROOT } from "../../sites/machine4me/build-shared.mjs";

// Build the shared modules the way the Vercel build step does, then load the real handler.
buildShared();
const { default: handler } = await import("../../sites/machine4me/api/estimate.js");

function call({ method = "POST", body, headers = { "content-type": "application/json" }, raw } = {}) {
  return new Promise(resolve => {
    const res = { statusCode: 0, headers: {}, setHeader(k, v) { this.headers[k.toLowerCase()] = v; }, end(payload) { resolve({ status: this.statusCode, headers: this.headers, json: payload ? JSON.parse(payload) : null }); } };
    const req = { method, headers, body, async *[Symbol.asyncIterator]() { if (raw !== undefined) yield Buffer.from(raw); } };
    handler(req, res);
  });
}
const withFlag = async fn => { process.env.M4_ESTIMATES_ENABLED = "1"; try { return await fn(); } finally { delete process.env.M4_ESTIMATES_ENABLED; } };
const ok = { service: "laser", material: "wood", fileNames: ["logo.svg"], widthIn: 3, heightIn: 3 };

test("off by default: placeholder rates are never served unless the flag is set", async () => {
  const r = await call({ body: ok });
  assert.equal(r.status, 503);
  assert.ok(!("estimate" in r.json));
});

test("returns a non-binding estimate for each service when enabled", () => withFlag(async () => {
  for (const body of [ok, { service: "cnc", material: "aluminum", fileNames: ["a.step"] }, { service: "pcb", fileNames: ["b.gbr"] }]) {
    const r = await call({ body });
    assert.equal(r.status, 200, JSON.stringify(r.json));
    assert.equal(r.json.nonBinding, true);
    assert.ok(r.json.estimate.low > 0 && r.json.estimate.high >= r.json.estimate.low);
  }
}));

test("banned materials and unaccepted files are rejected server-side", () => withFlag(async () => {
  for (const material of ["pvc", "plastic-abs", "ptfe", "leather-chrome"]) assert.equal((await call({ body: { ...ok, material } })).status, 422, material);
  assert.equal((await call({ body: { ...ok, fileNames: ["x.exe"] } })).status, 422);
  assert.equal((await call({ body: { service: "pcb", fileNames: ["b.svg"] } })).status, 422);
  // ABS is banned for the standard laser but only operator-restricted under the UV laser.
  assert.equal((await call({ body: { ...ok, material: "plastic-abs", machine: "xTool F2 Ultra UV" } })).status, 200);
}));

test("restricted and customer-supplied materials flag operator review", () => withFlag(async () => {
  const r = await call({ body: { ...ok, material: "customer-supplied" } });
  assert.equal(r.status, 200);
  assert.equal(r.json.needsOperator, true);
}));

test("method, content type, size, JSON and service are enforced", () => withFlag(async () => {
  assert.equal((await call({ method: "GET" })).status, 405);
  assert.equal((await call({ body: ok, headers: { "content-type": "text/plain" } })).status, 415);
  assert.equal((await call({ raw: "{nope" })).status, 400);
  assert.equal((await call({ raw: JSON.stringify({ x: "a".repeat(9000) }) })).status, 413);
  assert.equal((await call({ body: { ...ok, service: "print" } })).status, 400);
  assert.equal((await call({ body: { service: "laser" } })).status, 400, "laser needs a material");
}));

test("garbage numbers are clamped, not trusted, and raw input is never echoed", () => withFlag(async () => {
  const r = await call({ body: { ...ok, quantity: 1e9, widthIn: -5, heightIn: "NaN", operation: "<script>" } });
  assert.equal(r.status, 200);
  assert.ok(!JSON.stringify(r.json).includes("<script>"));
  assert.ok(r.json.estimate.high < 1e6);
}));

test("the build step copies exactly the shared modules, with their imports intact", () => {
  const dir = mkdtempSync(join(tmpdir(), "m4-shared-"));
  try {
    assert.equal(buildShared({ target: dir }), SHARED.length);
    for (const rel of SHARED) assert.ok(existsSync(join(dir, rel)), rel);
    assert.equal(readFileSync(join(dir, SHARED[0]), "utf8"), readFileSync(join(REPO_ROOT, SHARED[0]), "utf8"));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("the function config keeps functions few and short", () => {
  const cfg = JSON.parse(readFileSync(new URL("../../sites/machine4me/vercel.json", import.meta.url), "utf8"));
  assert.equal(cfg.buildCommand, "npm run build");
  assert.ok(cfg.functions["api/*.js"].maxDuration <= 10);
});

test("the endpoint applies the private price floor and never leaks operating costs", () => withFlag(async () => {
  const r = await call({ body: { service: "cnc", material: "brass", fileNames: ["p.step"], widthIn: 5, heightIn: 4, thicknessIn: 0.5, complexity: "complex", quantity: 5 } });
  assert.equal(r.status, 200);
  assert.ok(r.json.estimate.low >= 925, "low end is lifted to the economic floor ($924.62)");
  const out = JSON.stringify(r.json);
  for (const secret of ["internalCost", "economicFloor", "margin", "passiveRate", "basis", "machineHours", "materialUsd", "floorApplied"]) assert.ok(!out.includes(secret), secret);
  const tiny = await call({ body: { service: "laser", material: "wood", fileNames: ["a.svg"], widthIn: 3, heightIn: 3 } });
  assert.equal(tiny.json.estimate.low, 30, "minimum charge");
}));
