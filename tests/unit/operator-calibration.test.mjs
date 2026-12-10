import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const DIST = mkdtempSync(join(tmpdir(), "operator-dist-"));
import { parseList, range, buildProfiles, countCells, MAX_CELLS, COLOUR_FILL_DENSITY } from "../../operator/assets/calibration-form.js";
import { makeJob } from "../../public/assets/js/fabrication/calibration.js";

const read = p => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const base = { laser: "MOPA", mode: "FILL_VECTOR_ENGRAVING", powers: [14, 16], speeds: [600, 800], densities: [250], freqs: [1000], pulses: [80] };

test("parseList accepts commas, spaces and semicolons and rejects junk with a readable message", () => {
  assert.deepEqual(parseList("600, 800 1000;1200", "Speeds"), [600, 800, 1000, 1200]);
  assert.throws(() => parseList("", "Speeds"), /Speeds: enter at least one value/);
  assert.throws(() => parseList("600, fast", "Speeds"), /"fast" is not a number/);
  assert.throws(() => parseList("1e999", "Speeds"), /not a number/);
});

test("range is inclusive, avoids float noise, and refuses nonsense", () => {
  assert.deepEqual(range(14, 18, 2, "P"), [14, 16, 18]);
  assert.deepEqual(range(0.1, 0.5, 0.1, "P"), [0.1, 0.2, 0.3, 0.4, 0.5]);
  assert.deepEqual(range(5, 5, 1, "P"), [5]);
  assert.throws(() => range(10, 5, 1, "P"), /not be below/);
  assert.throws(() => range(1, 5, 0, "P"), /above zero/);
  assert.throws(() => range(NaN, 5, 1, "P"), /must be a number/);
  assert.throws(() => range(0, 1000, 1, "P"), /most a job can hold/);
});

test("the product of the ranges becomes one profile per cell, MOPA with frequency and pulse, diode without", () => {
  const mopa = buildProfiles(base);
  assert.equal(mopa.length, 4);
  assert.deepEqual(mopa[0], { laser: "MOPA", mode: "FILL_VECTOR_ENGRAVING", power_percent: 14, speed_mm_s: 600, passes: 1, lines_cm: 250, frequency_khz: 1000, pulse_ns: 80 });
  const diode = buildProfiles({ ...base, laser: "blue diode" });
  assert.equal(diode.length, 4);
  assert.ok(diode.every(p => p.frequency_khz === undefined && p.pulse_ns === undefined));
});

test("colour fill uses the fixed density from real projects and ignores the density list", () => {
  const p = buildProfiles({ ...base, mode: "COLOR_FILL_ENGRAVE", densities: [250, 500, 1000] });
  assert.equal(p.length, 4, "the density list does not multiply cells");
  assert.ok(p.every(x => x.lines_cm === COLOUR_FILL_DENSITY && COLOUR_FILL_DENSITY === 5000));
});

test("every generated profile set builds a valid job, and too many cells are refused before any geometry", () => {
  for (const mode of ["FILL_VECTOR_ENGRAVING", "COLOR_FILL_ENGRAVE"]) {
    const job = makeJob({ profiles: buildProfiles({ ...base, mode }), columns: 2, hole: null });
    assert.equal(job.regions.length, 4);
  }
  assert.throws(() => buildProfiles({ ...base, powers: range(1, 20, 1, "P"), speeds: [1, 2, 3, 4, 5, 6, 7, 8] }), new RegExp(`at most ${MAX_CELLS}`));
});

test("countCells reports a count or an error and never throws", () => {
  const f = { laser: "MOPA", mode: "FILL_VECTOR_ENGRAVING", powerFrom: 14, powerTo: 18, powerStep: 2, speeds: "600, 800", densities: "250", freqs: "1000", pulses: "80" };
  assert.deepEqual(countCells(f), { count: 6 });
  assert.match(countCells({ ...f, speeds: "x" }).error, /not a number/);
  assert.match(countCells({ ...f, powerStep: 0 }).error, /above zero/);
  assert.match(countCells({ ...f, powerFrom: 1, powerTo: 100, powerStep: 1, speeds: "1,2,3" }).error, /cells is more than/);
  assert.deepEqual(countCells({ ...f, laser: "blue diode" }), { count: 6 });
  assert.deepEqual(countCells({ ...f, mode: "COLOR_FILL_ENGRAVE" }), { count: 6 });
});

test("the page is local-only: noindex, no inline script or style or handlers, no remote URLs, no storage, no network calls", () => {
  const html = read("operator/calibration.html");
  assert.match(html, /<meta name="robots" content="noindex,nofollow">/);
  assert.ok(!/<script\b(?![^>]*\bsrc=)/i.test(html) && !/<style\b/i.test(html) && !/\son\w+=/i.test(html) && !/\sstyle=/i.test(html));
  assert.ok(!/(src|href)="https?:\/\//.test(html));
  const js = read("operator/assets/calibration-page.js") + read("operator/assets/calibration-form.js");
  assert.ok(!/\b(fetch|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|innerHTML)\b/.test(js), "no network, no storage, no innerHTML");
});

test("every element id the page script reads exists in the page", () => {
  const html = read("operator/calibration.html");
  const ids = new Set([...read("operator/assets/calibration-page.js").matchAll(/\$\("([a-z0-9-]+)"\)|num\("([a-z0-9-]+)"\)/g)].map(m => m[1] ?? m[2]));
  assert.ok(ids.size > 25);
  for (const id of ids) assert.ok(html.includes(`id="${id}"`), `missing #${id}`);
});

test("the /calibration route has its own strict CSP with no network access, and no unsafe directives", () => {
  const cfg = JSON.parse(read("operator/vercel.json"));
  const rule = cfg.headers.find(h => h.source === "/calibration(.*)");
  assert.ok(rule, "a /calibration header rule exists");
  const csp = rule.headers.find(h => h.key === "Content-Security-Policy").value;
  for (const needle of ["default-src 'none'", "script-src 'self'", "connect-src 'none'", "form-action 'none'", "frame-ancestors 'none'"]) assert.ok(csp.includes(needle), needle);
  assert.ok(!/unsafe-inline|unsafe-eval|https?:/.test(csp));
  assert.equal(rule.headers.find(h => h.key === "Cache-Control").value, "no-store");
});

test("the service worker precaches the page and every asset it needs, and its cache was bumped", () => {
  const sw = read("operator/sw.js");
  assert.ok(Number(sw.match(/operator-shell-v(\d+)/)[1]) >= 39, "cache version bumped so installs refresh");
  for (const p of ["/calibration", "/assets/calibration.css", "/assets/calibration-page.js", "/assets/calibration-form.js", "/assets/fabrication/calibration.js", "/assets/fabrication/geometry.js", "/assets/fabrication/contract.js", "/assets/fabrication/xcs.js"]) {
    assert.ok(sw.includes(`"${p}"`), `${p} is precached`);
    const file = p.startsWith("/assets/fabrication/") ? `public/assets/js/fabrication/${p.split("/").pop()}` : p === "/calibration" ? "operator/calibration.html" : `operator${p}`;
    assert.ok(existsSync(new URL(`../../${file}`, import.meta.url)), `${p} exists at ${file}`);
  }
});

test("the build copies the page and exactly the shared modules it imports", () => {
  execFileSync(process.execPath, ["operator/build.mjs"], { cwd: new URL("../../", import.meta.url), stdio: "pipe", env: { ...process.env, OPERATOR_DIST: DIST } });
  const out = p => existsSync(join(DIST, p));
  for (const p of ["calibration.html", "assets/calibration-page.js", "assets/calibration-form.js", "assets/calibration.css", "assets/fabrication/calibration.js", "assets/fabrication/geometry.js", "assets/fabrication/contract.js", "assets/fabrication/xcs.js"]) assert.ok(out(p), p);
  // The service worker precaches exact URLs, so no built module may import another with a ?v=<hash> suffix (it would miss the cache offline).
  for (const f of ["calibration.js", "geometry.js", "contract.js", "xcs.js"]) {
    const built = readFileSync(join(DIST, "assets/fabrication", f), "utf8");
    assert.ok(!/from\s+"[^"]*\?v=/.test(built), `${f} has a versioned import`);
  }
  // The page's own module graph must be fully satisfied by those files: no import may point anywhere else.
  const imports = [...["operator/assets/calibration-page.js", "operator/assets/calibration-form.js", "public/assets/js/fabrication/calibration.js", "public/assets/js/fabrication/xcs.js"].flatMap(f => [...read(f).matchAll(/from "([^"]+)"/g)].map(m => m[1].replace(/\?v=[0-9a-f]+$/, "")))];
  for (const spec of imports) assert.ok(["/assets/fabrication/calibration.js", "/assets/fabrication/xcs.js", "/assets/calibration-form.js", "./geometry.js", "./xcs.js"].includes(spec), `unexpected import ${spec}`);
});
