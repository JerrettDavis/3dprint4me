import test from "node:test";
import assert from "node:assert/strict";
import { insertProject } from "../../lib/inquiry-workflow/repository.js";

const request = { service: "print", projectTitle: "T", contact: { name: "N", email: "a@b.co" } };
const tx = () => { const calls = []; return { calls, query: (strings, ...values) => { calls.push({ sql: strings.join("?"), values }); return Promise.resolve([]); } }; };

test("flag off: the inquiry hand-off insert does not mention brand (works before migration 021)", async () => {
  const t = tx();
  await insertProject(t, "3DP-1", request, [], { env: {}, brandId: "machine4me" });
  assert.equal(t.calls.length, 1);
  assert.ok(!/brand/i.test(t.calls[0].sql));
});

test("flag on: the deployed brand id is bound as a parameter", async () => {
  const t = tx();
  await insertProject(t, "M4-1", request, [], { env: { SERVICE_REQUESTS_BRAND_COLUMN: "1" }, brandId: "machine4me" });
  assert.match(t.calls[0].sql, /,brand\)/);
  assert.ok(t.calls[0].values.includes("machine4me") && !t.calls[0].sql.includes("machine4me"));
});
