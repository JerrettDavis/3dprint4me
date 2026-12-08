import test from "node:test";
import assert from "node:assert/strict";
import { loadBrands, selectBrand } from "../../brands/index.mjs";

test("brands are self-consistent and cross-linked", () => {
  const brands = loadBrands();
  assert.deepEqual(Object.keys(brands).sort(), ["3dprint4me", "machine4me"]);
  for (const b of Object.values(brands)) {
    assert.match(b.domain, /^[a-z0-9-]+\.me$/);
    assert.equal(b.email, `hello@${b.domain}`);
    assert.ok(brands[b.sibling], `${b.id} sibling exists`);
    assert.equal(brands[b.sibling].sibling, b.id);
    const machineIds = b.machines.map((m) => m.id);
    assert.equal(new Set(machineIds).size, machineIds.length);
    for (const m of b.machines) for (const s of m.services) assert.ok(b.services.includes(s), `${m.id} service ${s}`);
  }
});

test("machine4me lists the four purchased machines", () => {
  assert.deepEqual(selectBrand("machine4me").machines.map((m) => m.name), [
    "xTool F2 Ultra", "xTool F2 Ultra UV", "xTool O1", "Makera Carvera"
  ]);
});

test("unknown brand throws; default is 3dprint4me", () => {
  assert.throws(() => selectBrand("nope"), /Unknown BRAND/);
  assert.equal(selectBrand().id, "3dprint4me");
});

test("unverified machines carry no invented specs", () => {
  const o1 = selectBrand("machine4me").machines.find((m) => m.id === "xtool-o1");
  assert.equal(o1.kind, "unverified");
  assert.deepEqual(o1.specs, {});
  assert.match(o1.verification, /UNVERIFIED/);
});
