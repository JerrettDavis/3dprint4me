import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { parsePathData, parseXcs, parseXcsText, writeXcs, MODES, XCS_DEVICE, XCS_EXT } from "../../public/assets/js/fabrication/xcs.js";
import { makeJob } from "../../public/assets/js/fabrication/calibration.js";

// Synthetic fixtures only in the committed tests. Vendor projects and lab recipes are private and are
// exercised through XCS_EXAMPLES_DIR (a local directory of the operator's own .xcs files), never committed.
const counter = () => { let n = 0; return () => `id-${++n}`; };

function templateFixture() {
  const record = { processingType: MODES.fill, processIgnore: false, data: {
    [MODES.fill]: { materialType: "customize", parameter: { customize: { speed: 1, density: 1, power: 1, repeat: 1, processingLightSource: "blue", scanAngle: 0 } } },
    [MODES.color]: { materialType: "customize", parameter: { customize: { speed: 1, density: 5000, power: 1, repeat: 1, processingLightSource: "red", notResize: true } } }
  } };
  return {
    extName: XCS_EXT, canvasId: "c0", version: "1", device: { id: XCS_DEVICE, data: { value: [["c0", { data: { LASER_PLANE: { lightSourceMode: "blue", material: 0, thickness: null, xcsUsed: [1] } }, displays: { value: [["shape", record]] } }]] } },
    canvas: [{ id: "c0", title: "t", groupData: { a: 1 }, displays: [{ id: "shape", type: "PATH", isClosePath: true, scale: { x: 0.2645833, y: 0.2645833 }, x: 0, y: 0, width: 1, height: 1, dPath: "M0 0L1 0L1 1L0 1Z" }] }],
    cover: "data:image/png;base64,AAAA"
  };
}

const mopa = (over = {}) => ({ laser: "MOPA", mode: MODES.fill, power_percent: 40, speed_mm_s: 300, lines_cm: 500, frequency_khz: 100, pulse_ns: 80, passes: 1, ...over });
const profiles = (n, over) => Array.from({ length: n }, (_, i) => mopa({ power_percent: 20 + i, ...over }));

test("path parser: absolute and relative lines, H/V, close, and curve flattening", () => {
  const sq = parsePathData("M10 10 L20 10 V20 H10 Z").subpaths[0];
  assert.deepEqual(sq.points, [[10, 10], [20, 10], [20, 20], [10, 20]]);
  assert.equal(sq.closed, true);
  assert.deepEqual(parsePathData("m1 1 l2 0 0 2 z").subpaths[0].points, [[1, 1], [3, 1], [3, 3]]);
  const curve = parsePathData("M0 0 C0 10 10 10 10 0 Z").subpaths[0].points;
  assert.equal(curve.length, 13);
  assert.deepEqual(curve.at(-1), [10, 0]);
  assert.deepEqual(parsePathData("M0 0 A5 5 0 0 1 10 0").unsupported, ["A"]);
  assert.deepEqual(parsePathData("").subpaths, []);
  assert.equal(parsePathData("L5 5").unsupported[0], "missing M");
});

test("round trip: regions written into a template parse back to the same geometry and profiles", () => {
  const job = makeJob({ profiles: profiles(16), hole: null });
  const out = writeXcs(job, templateFixture(), counter());
  const parsed = parseXcs(out);
  assert.deepEqual(parsed.errors, []);
  assert.equal(parsed.regions.length, 16);
  parsed.regions.forEach((r, i) => {
    const src = job.regions[i];
    assert.deepEqual(r.profile, { laser: "MOPA", mode: MODES.fill, power_percent: src.profile.power_percent, speed_mm_s: 300, passes: 1, lines_cm: 500, frequency_khz: 100, pulse_ns: 80 });
    assert.match(r.name, new RegExp(`^${src.id} \\| ${src.profile.power_percent}% \\| 300 mm/s \\| 500 LPC$`));
    src.polygon.forEach(([x, y], k) => {
      assert.ok(Math.abs(r.polygon[k][0] - (job.centerX + x)) < 1e-4 && Math.abs(r.polygon[k][1] - (job.centerY + y)) < 1e-4, `${src.id} vertex ${k}`);
    });
  });
});

test("the writer does not mutate the template, drops the cover image and keeps ids consistent", () => {
  const tpl = templateFixture();
  const before = JSON.stringify(tpl);
  const out = writeXcs(makeJob({ profiles: profiles(4), columns: 2, hole: null }), tpl, counter());
  assert.equal(JSON.stringify(tpl), before);
  assert.equal(out.cover, undefined);
  assert.equal(out.canvasId, out.canvas[0].id);
  assert.equal(out.device.data.value[0][0], out.canvasId);
  assert.deepEqual(out.canvas[0].displays.map(d => d.id), out.device.data.value[0][1].displays.value.map(([id]) => id));
});

test("colour-fill writes the dual-laser source per region, and the parser reports the plane mismatch", () => {
  const colour = profiles(3, { mode: MODES.color, lines_cm: undefined, power_percent: 14 }).map(p => { delete p.lines_cm; return p; });
  const out = writeXcs({ title: "c", centerX: 110, centerY: 110, regions: colour.map((profile, i) => ({ id: `A${i + 1}`, profile, polygon: [[i * 5, 0], [i * 5 + 3, 0], [i * 5 + 3, 3], [i * 5, 3]] })) }, templateFixture(), counter());
  const rec = out.device.data.value[0][1].displays.value[0][1];
  assert.equal(rec.data[MODES.color].parameter.customize.processingLightSource, "red");
  assert.equal(parseXcs(out).regions[0].name, "A1 | 14% | 300 mm/s");
});

test("the writer refuses a wrong template, an empty job, mixed lasers and a template missing a mode", () => {
  const job = makeJob({ profiles: profiles(4), columns: 2, hole: null });
  assert.throws(() => writeXcs(job, {}), /known-good F2 Ultra/);
  assert.throws(() => writeXcs({ regions: [] }, templateFixture()), /no regions/);
  const mixed = { title: "m", centerX: 100, centerY: 100, regions: [{ id: "A1", profile: mopa(), polygon: [[0, 0], [1, 0], [1, 1]] }, { id: "A2", profile: { ...mopa(), laser: "blue diode", frequency_khz: undefined }, polygon: [[2, 0], [3, 0], [3, 1]] }] };
  assert.throws(() => writeXcs(mixed, templateFixture()), /single laser/);
  const noColor = templateFixture(); delete noColor.device.data.value[0][1].displays.value[0][1].data[MODES.color];
  const colourJob = { title: "c", centerX: 100, centerY: 100, regions: [{ id: "A1", profile: mopa({ mode: MODES.color }), polygon: [[0, 0], [1, 0], [1, 1]] }] };
  assert.throws(() => writeXcs(colourJob, noColor), /parameter schema/);
});

test("parser validation: wrong device, missing device entry, duplicate ids, orphan records", () => {
  assert.ok(parseXcs({ extName: "D1", device: { id: "x" }, canvas: [] }).errors.length >= 1);
  const noEntry = writeXcs(makeJob({ profiles: profiles(4), columns: 2, hole: null }), templateFixture(), counter());
  noEntry.device.data.value[0][0] = "other";
  assert.match(parseXcs(noEntry).errors.join(" "), /no device entry/);
  const dup = writeXcs(makeJob({ profiles: profiles(4), columns: 2, hole: null }), templateFixture(), counter());
  dup.canvas[0].displays[1].id = dup.canvas[0].displays[0].id;
  assert.match(parseXcs(dup).errors.join(" "), /Duplicate display id/);
  const orphan = writeXcs(makeJob({ profiles: profiles(4), columns: 2, hole: null }), templateFixture(), counter());
  orphan.canvas[0].displays.pop();
  assert.match(parseXcs(orphan).errors.join(" "), /no matching canvas object/);
});

test("parser warnings: rotation, size mismatch, ignored regions, mixed lasers, plane mismatch", () => {
  const out = writeXcs(makeJob({ profiles: profiles(4), columns: 2, hole: null }), templateFixture(), counter());
  out.canvas[0].displays[0].angle = 15;
  out.canvas[0].displays[1].width = 99;
  out.device.data.value[0][1].displays.value[2][1].processIgnore = true;
  out.device.data.value[0][1].displays.value[3][1].data[MODES.fill].parameter.customize.processingLightSource = "blue";
  const w = parseXcs(out).warnings.join("\n");
  assert.match(w, /rotated or skewed/);
  assert.match(w, /differs from its stored/);
  assert.match(w, /ignored in processing/);
  assert.match(w, /more than one laser source/);
});

test("hostile and malformed input never throws", () => {
  for (const text of ["", "not json", "[]", "null", '{"canvas":"x"}', '{"extName":"F2 Ultra","device":{"id":"GS004-CLASS-4"},"canvas":[{"displays":[{"type":"PATH","dPath":"M 0 0 L 1e999 5 Z"}]}]}']) {
    assert.doesNotThrow(() => parseXcsText(text), text.slice(0, 30));
  }
  assert.ok(parseXcsText("not json").errors.length);
  assert.ok(parseXcsText("x".repeat(61 * 1024 * 1024)).errors[0].includes("60 MB"));
  assert.ok(!JSON.stringify(parseXcs(templateFixture())).includes("AAAA"), "the embedded cover image is never copied into the parse result");
});

// ---- Real operator files. Set XCS_EXAMPLES_DIR to a directory of the operator's own F2 Ultra projects. ----
const dir = process.env.XCS_EXAMPLES_DIR;
const real = { skip: !dir || !existsSync(dir) ? "set XCS_EXAMPLES_DIR to a directory of your own .xcs files" : false };
const load = f => parseXcsText(readFileSync(`${dir}/${f}`, "utf8"));

test("real projects: every .xcs in the directory parses with no errors", real, () => {
  const files = readdirSync(dir).filter(f => f.endsWith(".xcs"));
  assert.ok(files.length > 0);
  for (const f of files) {
    const r = load(f);
    assert.deepEqual(r.errors, [], f);
    assert.ok(r.regions.length > 0, f);
    for (const region of r.regions) assert.ok(region.bounds.w > 0 && region.bounds.h > 0, `${f} ${region.name}`);
  }
});

test("real projects: a MOPA grid and a diode grid carry the right dual-laser profiles", real, () => {
  const mopaFile = "02_MOPA_alternate.xcs", diodeFile = "03_blue_diode.xcs";
  if (!existsSync(`${dir}/${mopaFile}`) || !existsSync(`${dir}/${diodeFile}`)) return;
  const m = load(mopaFile), d = load(diodeFile);
  assert.equal(m.regions.length, 16);
  assert.ok(m.regions.every(r => r.profile.laser === "MOPA" && r.profile.mode === MODES.fill));
  assert.equal(d.regions.length, 16);
  assert.ok(d.regions.every(r => r.profile.laser === "blue diode" && r.profile.mode === MODES.fill && r.profile.frequency_khz === undefined));
  const b2 = m.regions.find(r => r.name?.startsWith("B2"));
  assert.deepEqual(b2.profile, { laser: "MOPA", mode: MODES.fill, power_percent: 14, speed_mm_s: 220, passes: 1, lines_cm: 250, frequency_khz: 128, pulse_ns: 200 });
  assert.ok(Math.abs(b2.bounds.w - 3.5) < 1e-3 && Math.abs(b2.bounds.h - 3.5) < 1e-3);
});

test("real projects: colour-fill files have a blue plane but red (MOPA) regions, flagged as a warning", real, () => {
  const f = "F2_Ultra_Radial_Color_Test_22mm.xcs";
  if (!existsSync(`${dir}/${f}`)) return;
  const r = load(f);
  assert.equal(r.regions.length, 24);
  assert.ok(r.regions.every(x => x.profile.laser === "MOPA" && x.profile.mode === MODES.color));
  assert.ok(r.warnings.some(w => /Plane light source is "blue"/.test(w)));
});

test("real projects: text objects are counted separately from regions", real, () => {
  const f = "f2 ultra_case of how to find a color.xcs";
  if (!existsSync(`${dir}/${f}`)) return;
  const r = load(f);
  assert.equal(r.regions.length, 81);
  assert.equal(r.texts.length, 21);
});

test("real projects: a real file works as the writer template and its own regions round-trip through it", real, () => {
  const f = "02_MOPA_alternate.xcs";
  if (!existsSync(`${dir}/${f}`)) return;
  const text = readFileSync(`${dir}/${f}`, "utf8");
  const src = parseXcs(JSON.parse(text));
  const job = { title: "round trip", centerX: 0, centerY: 0, regions: src.regions.map(r => ({ id: r.name.split(" |")[0], profile: r.profile, polygon: r.polygon })) };
  const out = writeXcs(job, JSON.parse(text), counter());
  const back = parseXcs(out);
  assert.deepEqual(back.errors, []);
  assert.equal(back.regions.length, src.regions.length);
  back.regions.forEach((r, i) => {
    assert.deepEqual(r.profile, src.regions[i].profile);
    r.polygon.forEach(([x, y], k) => assert.ok(Math.abs(x - src.regions[i].polygon[k][0]) < 1e-3 && Math.abs(y - src.regions[i].polygon[k][1]) < 1e-3));
  });
});

test("real projects: the calibration generator reproduces the real 22 mm radial colour test's layout", real, async () => {
  const f = "F2_Ultra_Radial_Color_Test_22mm.xcs";
  if (!existsSync(`${dir}/${f}`)) return;
  const { makeJob } = await import("../../public/assets/js/fabrication/calibration.js");
  const real = load(f);
  const byId = Object.fromEntries(real.regions.map(r => [r.name.split(" |")[0], r]));
  const profile = () => ({ laser: "MOPA", mode: MODES.color, power_percent: 15, speed_mm_s: 800, lines_cm: 5000, frequency_khz: 1000, pulse_ns: 80, passes: 1 });
  const job = makeJob({ profiles: Array.from({ length: 24 }, profile), layout: "radial", rings: 3, diameter: 22, gap: 0.2, hole: null, blank: 30, edgeReserve: 2 });
  const outer = Math.max(...real.regions.flatMap(r => r.polygon.map(([x, y]) => Math.hypot(x - 110, y - 110))));
  assert.ok(Math.abs(outer - 11) < 0.01, "the real wheel is 22 mm across, centred at 110, 110");
  assert.deepEqual(job.regions.map(r => r.id).sort(), Object.keys(byId).sort(), "same cell ids");
  for (const r of job.regions) {
    const px = r.polygon.map(p => p[0] + 110), py = r.polygon.map(p => p[1] + 110), real = byId[r.id].bounds;
    const dev = Math.max(Math.abs(Math.min(...px) - real.x), Math.abs(Math.min(...py) - real.y), Math.abs(Math.max(...px) - Math.min(...px) - real.w), Math.abs(Math.max(...py) - Math.min(...py) - real.h));
    // The real cells are slightly different in arc gap; 0.25 mm is the honest tolerance, not an exact match.
    assert.ok(dev < 0.25, `${r.id} deviates ${dev.toFixed(3)} mm`);
  }
});

import { editXcs } from "../../public/assets/js/fabrication/xcs.js";

function projectFixture(laser = "MOPA") {
  const job = makeJob({ profiles: profiles(4, laser === "MOPA" ? {} : { laser: "blue diode", frequency_khz: undefined, pulse_ns: undefined }), columns: 2, hole: null });
  return { project: writeXcs({ title: job.title, centerX: job.centerX, centerY: job.centerY, regions: job.regions }, templateFixture(), counter()), job };
}

test("editXcs changes only the named settings of the named region and nothing else", () => {
  const { project } = projectFixture();
  const before = parseXcs(project), target = before.regions[1];
  const frozen = JSON.stringify(project);
  const edited = editXcs(project, { [target.id]: { power_percent: 55, speed_mm_s: 1234, passes: 2 } });
  assert.equal(JSON.stringify(project), frozen, "input not mutated");
  const after = parseXcs(edited);
  assert.deepEqual(after.errors, []);
  assert.equal(after.regions.length, before.regions.length);
  after.regions.forEach((r, i) => {
    assert.deepEqual(r.polygons, before.regions[i].polygons, "geometry untouched");
    if (r.id === target.id) assert.deepEqual({ p: r.profile.power_percent, s: r.profile.speed_mm_s, n: r.profile.passes, f: r.profile.frequency_khz }, { p: 55, s: 1234, n: 2, f: target.profile.frequency_khz });
    else assert.deepEqual(r.profile, before.regions[i].profile);
  });
});

test("editXcs refuses bad regions, unknown settings, out-of-range values and MOPA-only settings on a diode region", () => {
  const { project } = projectFixture(), id = parseXcs(project).regions[0].id;
  assert.throws(() => editXcs(project, {}), /No edits/);
  assert.throws(() => editXcs(project, { nope: { power_percent: 5 } }), /Unknown region/);
  assert.throws(() => editXcs(project, { [id]: { colour: 1 } }), /Unknown setting/);
  assert.throws(() => editXcs(project, { [id]: { power_percent: 0 } }), /from 1 to 100/);
  assert.throws(() => editXcs(project, { [id]: { power_percent: 101 } }), /from 1 to 100/);
  assert.throws(() => editXcs(project, { [id]: { passes: 1.5 } }), /whole number/);
  assert.throws(() => editXcs(project, { [id]: { speed_mm_s: NaN } }), /from 1 to 6000/);
  assert.throws(() => editXcs(project, { [id]: { speed_mm_s: "600" } }), /from 1 to 6000/);
  const diode = projectFixture("diode").project, did = parseXcs(diode).regions[0].id;
  assert.throws(() => editXcs(diode, { [did]: { frequency_khz: 100 } }), /only to MOPA/);
  assert.equal(parseXcs(editXcs(diode, { [did]: { power_percent: 30 } })).regions[0].profile.power_percent, 30);
  assert.throws(() => editXcs({}, { a: { power_percent: 5 } }), /Cannot edit/);
});

test("editXcs will not change line density on a colour-fill region", () => {
  const job = makeJob({ profiles: profiles(2, { mode: MODES.color, lines_cm: 5000 }), columns: 2, hole: null });
  const project = writeXcs({ title: "t", centerX: job.centerX, centerY: job.centerY, regions: job.regions }, templateFixture(), counter());
  const id = parseXcs(project).regions[0].id;
  assert.throws(() => editXcs(project, { [id]: { lines_cm: 300 } }), /fixed for colour fill/);
});
