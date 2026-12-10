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
    "xTool F2 Ultra", "xTool F2 Ultra UV", "xTool O1 Omni Printer", "Makera Carvera"
  ]);
});

test("unknown brand throws; default is 3dprint4me", () => {
  assert.throws(() => selectBrand("nope"), /Unknown BRAND/);
  assert.equal(selectBrand().id, "3dprint4me");
});

test("the xTool O1 is a UV/DTF inkjet printer, not a laser, and the owned edition is Dual-Head UV (owner-confirmed 2026-12-10)", () => {
  const o1 = selectBrand("machine4me").machines.find((m) => m.id === "xtool-o1");
  assert.equal(o1.kind, "uv-printer");
  assert.deepEqual(o1.services, [], "no laser service is attributed to it");
  assert.match(o1.specs.type, /Not a laser/);
  assert.equal(o1.specs.editionOwned, "dual-head-uv");
  assert.ok(o1.specs.editions[o1.specs.editionOwned], "the owned edition is one of the listed editions");
  assert.deepEqual(o1.specs.printBedMm.large, [330, 420]);
  assert.deepEqual(Object.keys(o1.specs.editions).sort(), ["dual-head-uv", "single-uv", "uv-dt-fabric"]);
  assert.equal(o1.specs.editions["single-uv"].printHeads, 1);
  assert.match(o1.verification, /xtool.com/);
});

test("machines never claim a service the brand does not offer, and a machine with no service says what it is planned for", () => {
  for (const m of selectBrand("machine4me").machines) if (m.services.length === 0) assert.ok(m.plannedService, m.id);
});
