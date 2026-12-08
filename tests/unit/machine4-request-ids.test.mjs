import test from "node:test";
import assert from "node:assert/strict";
import { validateRequestId } from "../../lib/validation.js";
import { newProjectRequestId } from "../../lib/project-request/identity.js";
import { selectBrand } from "../../brands/index.mjs";
import { BRAND } from "../../public/assets/js/brand.js";

const p3 = selectBrand("3dprint4me"), m4 = selectBrand("machine4me");
const tail = "20261208-ABCDEF0123456789ABCD";

test("each brand has its own id prefix and the generated brand file matches the default brand", () => {
  assert.equal(p3.idPrefix, "3DP");
  assert.equal(m4.idPrefix, "M4");
  assert.equal(BRAND.idPrefix, p3.idPrefix);
});

test("3dprint4me ids are exactly what they were: 3DP-YYYYMMDD-20 hex, and they validate", () => {
  const id = newProjectRequestId();
  assert.match(id, /^3DP-\d{8}-[0-9A-F]{20}$/);
  assert.equal(validateRequestId(id), id);
});

test("the default deployment accepts 3DP- and LOCAL- and rejects machine4 ids", () => {
  assert.equal(validateRequestId(`3DP-${tail}`), `3DP-${tail}`);
  assert.equal(validateRequestId(`local-${tail}`), `LOCAL-${tail}`);
  assert.throws(() => validateRequestId(`M4-${tail}`), /invalid/);
});

test("a machine4 deployment accepts M4- and LOCAL- and rejects 3DP- ids", () => {
  assert.equal(validateRequestId(`m4-${tail}`, m4), `M4-${tail}`);
  assert.equal(validateRequestId(`LOCAL-${tail}`, m4), `LOCAL-${tail}`);
  assert.throws(() => validateRequestId(`3DP-${tail}`, m4), /invalid/);
});

test("malformed ids are still rejected for both brands", () => {
  for (const brand of [p3, m4]) for (const bad of ["", "M4-", "3DP-short", `${brand.idPrefix}-lower_case!`, `${brand.idPrefix}-${"A".repeat(80)}`, `X-${tail}`, `${brand.idPrefix}${tail}`]) {
    assert.throws(() => validateRequestId(bad, brand), /invalid/, `${brand.id}: ${bad}`);
  }
});
