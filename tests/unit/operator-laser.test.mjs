import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const DIST = mkdtempSync(join(tmpdir(), "operator-dist-"));
import { boxArgs, couponArgs, rotaryArgs } from "../../operator/assets/laser-form.js";
import { makeBox } from "../../public/assets/js/fabrication/laser-box.js";
import { makeKerfCoupon, kerfSeries } from "../../public/assets/js/fabrication/laser-kerf-coupon.js";

const read = p => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const good = { x: "80", y: "60", z: "40", thickness: "3", tab: "8", kerf: "0.1", lid: "joined", sheetW: "400", sheetH: "220", title: "T" };

test("form values become generator arguments and the generators accept them", () => {
  const args = boxArgs(good);
  assert.deepEqual(args.inner, { x: 80, y: 60, z: 40 });
  assert.equal(makeBox(args).panels.length, 6);
  const c = couponArgs({ thickness: "3", start: "0", step: "0.05", count: "6" }, kerfSeries);
  assert.equal(makeKerfCoupon(c).pairs.length, 6);
});

test("blank and non-numeric fields are rejected by name before they can become NaN", () => {
  assert.throws(() => boxArgs({ ...good, x: "" }), /Inside width: enter a number/);
  assert.throws(() => boxArgs({ ...good, kerf: "abc" }), /Kerf: enter a number/);
  assert.throws(() => boxArgs({ ...good, sheetH: "Infinity" }), /Sheet height/);
  assert.throws(() => couponArgs({ thickness: "3", start: "0", step: "", count: "6" }, kerfSeries), /Step/);
});

test("the page is local-only: noindex, no inline script/style/handlers, no remote URLs, no network/storage/innerHTML", () => {
  const html = read("operator/laser.html");
  assert.match(html, /<meta name="robots" content="noindex,nofollow">/);
  assert.ok(!/<script\b(?![^>]*\bsrc=)/i.test(html) && !/<style\b/i.test(html) && !/\son\w+=/i.test(html) && !/\sstyle=/i.test(html));
  assert.ok(!/(src|href)="https?:\/\//.test(html));
  const js = read("operator/assets/laser-page.js") + read("operator/assets/laser-form.js");
  assert.ok(!/\b(fetch|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|innerHTML)\b/.test(js));
  for (const id of new Set([...read("operator/assets/laser-page.js").matchAll(/\$\("([a-z-]+)"\)/g)].map(m => m[1]))) assert.ok(html.includes(`id="${id}"`), `missing #${id}`);
  for (const id of ["box-x", "box-y", "box-z", "box-t", "box-tab", "box-kerf", "box-lid", "box-title", "cp-t", "cp-start", "cp-step", "cp-count", "rt-mode", "rt-d", "rt-h", "rt-motif", "rt-w"]) assert.ok(html.includes(`id="${id}"`), `missing #${id}`);
});

test("/laser has a no-network CSP; the service worker and build include the page and the modules it imports", () => {
  const rule = JSON.parse(read("operator/vercel.json")).headers.find(h => h.source === "/laser(.*)");
  const csp = rule.headers.find(h => h.key === "Content-Security-Policy").value;
  for (const n of ["default-src 'none'", "connect-src 'none'", "form-action 'none'", "frame-ancestors 'none'", "script-src 'self'"]) assert.ok(csp.includes(n), n);
  assert.ok(!/unsafe-inline|unsafe-eval|https?:/.test(csp));
  const sw = read("operator/sw.js");
  for (const p of ["/laser", "/laser.html", "/assets/laser.css", "/assets/laser-page.js", "/assets/laser-form.js", "/assets/fabrication/laser-box.js", "/assets/fabrication/laser-kerf-coupon.js", "/assets/fabrication/laser-rotary.js", "/assets/fabrication/laser-qr-tag.js", "/assets/fabrication/contract.js"]) assert.ok(sw.includes(`"${p}"`), p);
  execFileSync(process.execPath, ["operator/build.mjs"], { cwd: new URL("../../", import.meta.url), stdio: "pipe", env: { ...process.env, OPERATOR_DIST: DIST } });
  for (const p of ["laser.html", "assets/laser-page.js", "assets/laser.css", "assets/fabrication/laser-box.js", "assets/fabrication/laser-kerf-coupon.js", "assets/fabrication/laser-rotary.js", "assets/fabrication/laser-qr-tag.js"]) assert.ok(existsSync(join(DIST, p)), p);
  for (const f of ["laser-box.js", "laser-kerf-coupon.js", "laser-rotary.js", "laser-qr-tag.js"]) assert.ok(!/from\s+"[^"]*\?v=/.test(readFileSync(join(DIST, "assets/fabrication", f), "utf8")), `${f}: no versioned import in the built copy`);
  // Every absolute import the page graph makes must resolve to a shipped file.
  for (const file of ["assets/laser-page.js", "assets/fabrication/laser-box.js", "assets/fabrication/laser-kerf-coupon.js", "assets/fabrication/laser-rotary.js", "assets/fabrication/laser-qr-tag.js"]) {
    for (const m of readFileSync(join(DIST, file), "utf8").matchAll(/from\s+"(\/assets\/[^"]+|\.\/[^"]+)"/g)) {
      const rel = m[1].startsWith("/") ? m[1].slice(1) : `assets/fabrication/${m[1].slice(2)}`; // relative imports resolve beside the importing file
      assert.ok(existsSync(join(DIST, rel)), `${file} imports missing ${m[1]}`);
    }
  }
});

test("rotary form values become generator arguments; blanks are rejected by name", async () => {
  const { makeRotaryBand } = await import("../../public/assets/js/fabrication/laser-rotary.js");
  assert.ok(makeRotaryBand(rotaryArgs({ mode: "roller", d: "80", h: "10", motif: "bars", w: "6" })).count > 10);
  assert.throws(() => rotaryArgs({ mode: "roller", d: "", h: "10", motif: "bars", w: "6" }), /Cylinder diameter: enter a number/);
  assert.throws(() => rotaryArgs({ mode: "roller", d: "80", h: "x", motif: "bars", w: "6" }), /Band height/);
});
