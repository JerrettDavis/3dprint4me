import test from "node:test";
import assert from "node:assert/strict";
import { normalizeProjectRequest, sanitizeFilename, SERVICES, servicesFor, extensionsFor, ALLOWED_EXTENSIONS } from "../../lib/validation.js";
import { selectBrand } from "../../brands/index.mjs";

const m4 = selectBrand("machine4me");
const p3 = selectBrand("3dprint4me");
const base = over => ({
  projectTitle: "Tag", description: "Engrave a tag", consent: true, contact: { name: "A", email: "a@b.co" },
  service: "laser", files: [{ name: "logo.svg", size: 1000 }], specifications: { material: "wood" }, ...over
});

test("the default (3dprint4me) deployment is unchanged: same four services, no fabrication extensions", () => {
  assert.deepEqual([...SERVICES].sort(), ["consult", "design", "print", "repair"]);
  assert.equal(extensionsFor(p3), ALLOWED_EXTENSIONS);
  assert.throws(() => normalizeProjectRequest(base(), p3), /supported service/);
  assert.throws(() => sanitizeFilename("a.dxf", p3), /unsupported file type/);
  const print = normalizeProjectRequest({ ...base({ service: "print", files: [{ name: "a.stl", size: 5 }] }) });
  assert.equal(print.source, "3dprint4.me");
});

test("machine4 accepts laser, cnc and pcb and stamps its own source", () => {
  assert.deepEqual([...servicesFor(m4)].sort(), ["cnc", "consult", "design", "laser", "pcb"]);
  const r = normalizeProjectRequest(base(), m4);
  assert.equal(r.service, "laser");
  assert.equal(r.source, "machine4.me");
  assert.equal(normalizeProjectRequest(base({ service: "cnc", files: [{ name: "plate.step", size: 9 }], specifications: { material: "aluminum" } }), m4).service, "cnc");
  assert.equal(normalizeProjectRequest(base({ service: "pcb", files: [{ name: "board.gbr", size: 9 }], specifications: {} }), m4).service, "pcb", "PCB defaults to FR4 stock");
});

test("machine4 rejects banned materials on the submit path, whatever the form said", () => {
  for (const material of ["pvc", "plastic-abs", "ptfe", "leather-chrome"]) {
    assert.throws(() => normalizeProjectRequest(base({ specifications: { material } }), m4), /./, material);
  }
  assert.throws(() => normalizeProjectRequest(base({ service: "cnc", specifications: { material: "steel" }, files: [{ name: "a.step", size: 1 }] }), m4), /Beyond|cannot/);
});

test("machine4 enforces file formats per process and requires a file or link", () => {
  assert.throws(() => normalizeProjectRequest(base({ service: "pcb", files: [{ name: "board.svg", size: 1 }], specifications: {} }), m4), /not accepted/);
  assert.throws(() => normalizeProjectRequest(base({ files: [] }), m4), /design file/);
  assert.throws(() => normalizeProjectRequest(base({ specifications: {} }), m4), /material/);
});

test("the UV laser is selected by machine, with its own compatibility rules", () => {
  const uv = normalizeProjectRequest(base({ specifications: { material: "glass", machine: "xTool F2 Ultra UV" } }), m4);
  assert.equal(uv.service, "laser");
  // ABS is banned for the standard laser but only operator-restricted under UV.
  assert.throws(() => normalizeProjectRequest(base({ specifications: { material: "plastic-abs", machine: "xTool F2 Ultra" } }), m4), /toxic|burns/);
  assert.equal(normalizeProjectRequest(base({ specifications: { material: "plastic-abs", machine: "xTool F2 Ultra UV" } }), m4).service, "laser");
});

test("fabrication file extensions are not accepted for print requests even on machine4", () => {
  assert.throws(() => normalizeProjectRequest({ ...base({ service: "print", files: [{ name: "a.stl", size: 1 }] }), service: "print" }, m4), /supported service/);
});
