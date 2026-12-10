import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const DIST = mkdtempSync(join(tmpdir(), "operator-dist-"));
import { summarise as run } from "../../operator/assets/inspect-form.js";
import { parseXcsText } from "../../public/assets/js/fabrication/xcs.js";
import { inspectSvg } from "../../public/assets/js/fabrication/svg-intake.js";
const summarise = (name, text) => run(name, text, { parseXcsText, inspectSvg });
import { makeJob } from "../../public/assets/js/fabrication/calibration.js";

const read = p => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("a hostile or empty SVG is reported as errors, never as accepted", () => {
  const r = summarise("a.svg", '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
  assert.match(r.title, /REJECTED/);
  assert.ok(r.errors.length > 0);
});

test("a clean SVG lists its path colours", () => {
  const r = summarise("a.svg", '<svg xmlns="http://www.w3.org/2000/svg" width="20mm" height="10mm" viewBox="0 0 20 10"><path d="M0 0H10V10H0Z" fill="#ff0000"/></svg>');
  assert.match(r.title, /SVG: accepted/);
  assert.ok(r.lines.some(l => /#ff0000/i.test(l)), r.lines.join("|"));
  assert.deepEqual(r.errors, []);
});

test("a non-project .xcs and an unknown extension give readable errors", () => {
  assert.ok(summarise("x.xcs", "{}").errors.length > 0);
  assert.ok(summarise("x.xcs", "not json").errors.length > 0);
  assert.deepEqual(summarise("x.dxf", "").errors, ["Use a .xcs or .svg file."]);
});

test("the page is local-only: noindex, no inline script/style/handlers, no remote URLs, no network/storage/innerHTML", () => {
  const html = read("operator/inspect.html");
  assert.match(html, /<meta name="robots" content="noindex,nofollow">/);
  assert.ok(!/<script\b(?![^>]*\bsrc=)/i.test(html) && !/<style\b/i.test(html) && !/\son\w+=/i.test(html) && !/\sstyle=/i.test(html));
  assert.ok(!/(src|href)="https?:\/\//.test(html));
  assert.ok(!/\b(fetch|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|innerHTML)\b/.test(read("operator/assets/inspect-page.js") + read("operator/assets/inspect-form.js")));
  const ids = [...read("operator/assets/inspect-page.js").matchAll(/\$\("([a-z-]+)"\)|fill\("([a-z-]+)"/g)].map(m => m[1] ?? m[2]);
  for (const id of ids) assert.ok(html.includes(`id="${id}"`), `missing #${id}`);
});

test("/inspect has a no-network CSP; the service worker and build include the page and the modules it imports", () => {
  const rule = JSON.parse(read("operator/vercel.json")).headers.find(h => h.source === "/inspect(.*)");
  const csp = rule.headers.find(h => h.key === "Content-Security-Policy").value;
  for (const n of ["default-src 'none'", "connect-src 'none'", "form-action 'none'", "frame-ancestors 'none'"]) assert.ok(csp.includes(n), n);
  const sw = read("operator/sw.js");
  assert.ok(Number(sw.match(/operator-shell-v(\d+)/)[1]) >= 41);
  for (const p of ["/inspect", "/assets/inspect-page.js", "/assets/inspect-form.js", "/assets/fabrication/svg-intake.js", "/assets/fabrication/xcs.js"]) assert.ok(sw.includes(`"${p}"`), p);
  execFileSync(process.execPath, ["operator/build.mjs"], { cwd: new URL("../../", import.meta.url), stdio: "pipe", env: { ...process.env, OPERATOR_DIST: DIST } });
  for (const p of ["inspect.html", "assets/inspect-page.js", "assets/fabrication/svg-intake.js"]) assert.ok(existsSync(join(DIST, p)), p);
  const built = readFileSync(join(DIST, "assets/fabrication/svg-intake.js"), "utf8");
  assert.ok(!/from\s+"[^"]*\?v=/.test(built), "no versioned import in the built copy");
});

test("a project written by the calibration generator is read back by the checker", async () => {
  const { writeXcs } = await import("../../public/assets/js/fabrication/xcs.js");
  const job = makeJob({ profiles: [{ laser: "MOPA", mode: "FILL_VECTOR_ENGRAVING", power_percent: 14, speed_mm_s: 600, passes: 1, lines_cm: 250, frequency_khz: 1000, pulse_ns: 80 }], columns: 1, hole: null });
  const dir = process.env.XCS_EXAMPLES_DIR;
  if (!dir) return;
  const tpl = JSON.parse(readFileSync(`${dir}/01_MOPA_density.xcs`, "utf8"));
  const out = JSON.stringify(writeXcs({ title: job.title, centerX: job.centerX, centerY: job.centerY, regions: job.regions }, tpl));
  assert.deepEqual(summarise("o.xcs", out).errors, []);
});

import { collectEdits, EDIT_FIELDS } from "../../operator/assets/inspect-form.js";

test("collectEdits returns only changed fields, skips blanks, and reports non-numbers by name", () => {
  const rows = [{ id: "a", profile: { power_percent: 10, speed_mm_s: 500 }, values: { power_percent: "10", speed_mm_s: "600", passes: "" } },
    { id: "b", profile: { power_percent: 20 }, values: { power_percent: " 25 " } }];
  assert.deepEqual(collectEdits(rows), { edits: { a: { speed_mm_s: 600 }, b: { power_percent: 25 } }, errors: [] });
  const bad = collectEdits([{ id: "c", profile: {}, values: { power_percent: "fast", speed_mm_s: "Infinity" } }]);
  assert.deepEqual(bad.edits, {});
  assert.equal(bad.errors.length, 2);
  assert.match(bad.errors[0], /^c: "fast" is not a number for power_percent/);
  assert.deepEqual(EDIT_FIELDS.filter(f => f.mopaOnly).map(f => f.key), ["frequency_khz", "pulse_ns"]);
});
