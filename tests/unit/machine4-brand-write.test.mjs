import test from "node:test";
import assert from "node:assert/strict";
import { createRequestRecord, brandColumnEnabled } from "../../lib/neon.js";

const request = { service: "laser", projectTitle: "T", contact: { name: "N", email: "a@b.co" } };
const capture = () => { const calls = []; const run = (strings, ...values) => { calls.push({ sql: strings.join("?"), values }); return Promise.resolve([]); }; return { calls, run }; };

test("the brand column is written only when the operator flag is on", () => {
  assert.equal(brandColumnEnabled({}), false);
  assert.equal(brandColumnEnabled({ SERVICE_REQUESTS_BRAND_COLUMN: "true" }), false);
  assert.equal(brandColumnEnabled({ SERVICE_REQUESTS_BRAND_COLUMN: "1" }), true);
});

test("flag off: the insert does not mention brand, so it works before migration 021", async () => {
  const { calls, run } = capture();
  await createRequestRecord("M4-20261209-aaaaaaaaaaaaaaaaaaaa", request, { run, env: {}, brandId: "machine4me" });
  assert.equal(calls.length, 1);
  assert.ok(!/brand/i.test(calls[0].sql));
});

test("flag on: the deployed brand id is bound as a parameter, not interpolated", async () => {
  const { calls, run } = capture();
  await createRequestRecord("M4-20261209-aaaaaaaaaaaaaaaaaaaa", request, { run, env: { SERVICE_REQUESTS_BRAND_COLUMN: "1" }, brandId: "machine4me" });
  assert.match(calls[0].sql, /, brand\)/);
  assert.ok(calls[0].values.includes("machine4me") && !calls[0].sql.includes("machine4me"));
});
