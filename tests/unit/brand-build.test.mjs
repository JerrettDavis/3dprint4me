import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderBrand, OUTPUT } from "../../scripts/build-brand.mjs";
import { selectBrand } from "../../brands/index.mjs";
import { SITE_CONFIG } from "../../public/assets/js/config.js";

test("committed brand.js is exactly what the generator emits for the default brand", () => {
  assert.equal(readFileSync(OUTPUT, "utf8"), renderBrand(selectBrand("3dprint4me")));
});

test("3dprint4.me storefront identity is unchanged by the brand layer", () => {
  assert.equal(SITE_CONFIG.brand, "3dprint4.me");
  assert.equal(SITE_CONFIG.owner, "Jerrett Davis");
  assert.equal(SITE_CONFIG.city, "Tulsa, Oklahoma");
  assert.equal(SITE_CONFIG.email, "hello@3dprint4.me");
});

test("machine4me renders its own identity and exposes nothing but the browser-safe fields", () => {
  const out = renderBrand(selectBrand("machine4me"));
  assert.match(out, /"brand": "machine4\.me"/);
  assert.match(out, /hello@machine4\.me/);
  assert.ok(!/machines|vercelProject|sibling|parent/.test(out));
  assert.match(out, /"laser": "Laser engraving or cutting"/);
});

test("3dprint4.me service labels are byte-for-byte what they were before the brand layer", async () => {
  const { SERVICE_LABELS } = await import("../../public/assets/js/config.js");
  assert.deepEqual({ ...SERVICE_LABELS }, {
    print: "Print my model",
    design: "Design something for me",
    repair: "Repair or tune my printer",
    consult: "Consulting or printer design"
  });
});

test("every brand labels exactly the services it offers", () => {
  for (const id of ["3dprint4me", "machine4me"]) {
    const b = selectBrand(id);
    assert.deepEqual(Object.keys(b.serviceLabels).sort(), [...b.services].sort(), id);
  }
});
