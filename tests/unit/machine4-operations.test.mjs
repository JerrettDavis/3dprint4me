import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadBrands } from "../../brands/index.mjs";
import MATERIALS from "../../public/assets/js/fabrication/data/materials.js";
import FORMATS from "../../public/assets/js/fabrication/data/formats.js";

const data = (f) => JSON.parse(readFileSync(new URL(`../../machine4/data/${f}`, import.meta.url), "utf8"));
const m = MATERIALS;
const get = (id) => m.materials.find((x) => x.id === id);

test("every material rates every process with a known level", () => {
  for (const x of m.materials) for (const p of m.processes) assert.match(x[p], /^(ok|restricted|banned)$/, `${x.id}/${p}`);
});

test("hard bans: chlorine plastics, PTFE, ABS and polycarbonate never go under a laser", () => {
  for (const id of ["pvc", "ptfe", "plastic-abs", "polycarbonate", "plastic-delrin", "fiberglass", "leather-chrome"]) {
    assert.equal(get(id).laser, "banned", id);
    assert.ok(get(id).reason, `${id} documents why`);
  }
});

test("customer-supplied material always needs operator approval", () => {
  for (const p of m.processes) assert.equal(get("customer-supplied")[p], "restricted");
});

test("PCB stock is PCB-only", () => {
  assert.equal(get("fr4-copper").pcb, "ok");
  for (const p of ["laser", "uv-laser", "cnc"]) assert.equal(get("fr4-copper")[p], "banned");
});

test("accepted formats cover each process", () => {
  const f = FORMATS;
  for (const p of m.processes) assert.ok(f[p].accept.length > 0, p);
  assert.ok(f.laser.accept.includes("svg") && f.cnc.accept.includes("step") && f.pcb.accept.includes("gbr"));
});

test("workflow is closed and terminal states have no exits", () => {
  const w = data("workflow.json");
  for (const [from, tos] of Object.entries(w.transitions)) {
    assert.ok(w.states.includes(from));
    for (const t of tos) assert.ok(w.states.includes(t), `${from}->${t}`);
  }
  for (const s of ["delivered", "declined", "cancelled"]) assert.deepEqual(w.transitions[s], []);
});

test("maintenance entries reference real machines", () => {
  const ids = new Set(loadBrands().machine4me.machines.map((x) => x.id));
  for (const k of Object.keys(data("maintenance.json"))) if (k !== "note" && k !== "all-lasers") assert.ok(ids.has(k), k);
});
