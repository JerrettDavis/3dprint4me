import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { inspectSvg, svgToRegions, SVG_LIMITS } from "../../public/assets/js/fabrication/svg-intake.js";

const svg = (body = '<path id="a" d="M0 0 H10 V10 H0 Z"/>', attrs = 'width="20mm" height="10mm" viewBox="0 0 20 10"') =>
  `<svg xmlns="http://www.w3.org/2000/svg" ${attrs}>${body}</svg>`;

test("a plain mm SVG is accepted with its size, colours and regions", () => {
  const r = inspectSvg(svg('<g fill="#ff0000"><path id="a" d="M0 0 H10 V10 H0 Z"/></g><path id="b" fill="#00f" d="M12 0 H20 V10 H12 Z"/>'));
  assert.equal(r.ok, true);
  assert.deepEqual([r.widthMm, r.heightMm], [20, 10]);
  assert.deepEqual(r.colors, [{ fill: "#ff0000", paths: 1 }, { fill: "#00f", paths: 1 }]);
  assert.equal(r.unitsAssumed, false);
  const regions = svgToRegions(r);
  assert.equal(regions.length, 2);
  assert.deepEqual(regions[0].polygon, [[0, 0], [10, 0], [10, 10], [0, 10]]);
});

test("units are converted to millimetres, and a missing unit is flagged as assumed", () => {
  const inch = inspectSvg(svg(undefined, 'width="1in" height="2cm" viewBox="0 0 100 100"'));
  assert.deepEqual([inch.widthMm, inch.heightMm], [25.4, 20]);
  const bare = inspectSvg(svg(undefined, 'width="96" height="96" viewBox="0 0 96 96"'));
  assert.equal(bare.widthMm, 25.4);
  assert.equal(bare.unitsAssumed, true);
  assert.match(bare.warnings.join(" "), /96 pixels per inch/);
  const vbOnly = inspectSvg(svg(undefined, 'viewBox="0 0 192 96"'));
  assert.deepEqual([vbOnly.widthMm, vbOnly.heightMm, vbOnly.unitsAssumed], [50.8, 25.4, true]);
});

test("viewBox origin and scale are applied to the polygons", () => {
  const r = inspectSvg(svg('<path d="M100 100 H110 V110 H100 Z"/>', 'width="10mm" height="10mm" viewBox="100 100 10 10"'));
  assert.deepEqual(svgToRegions(r)[0].polygon, [[0, 0], [10, 0], [10, 10], [0, 10]]);
  const scaled = inspectSvg(svg('<path d="M0 0 H50 V50 H0 Z"/>', 'width="10mm" height="10mm" viewBox="0 0 100 100"'));
  assert.deepEqual(svgToRegions(scaled)[0].polygon[2], [5, 5]);
});

test("hostile content is rejected", () => {
  const bad = {
    script: svg('<script>alert(1)</script><path d="M0 0 H1 V1 Z"/>'),
    foreign: svg('<foreignObject><div/></foreignObject><path d="M0 0 H1 V1 Z"/>'),
    onload: svg('<path onload="x()" d="M0 0 H1 V1 Z"/>'),
    handlerCase: svg('<path ONCLICK = "x()" d="M0 0 H1 V1 Z"/>'),
    jsUrl: svg('<a href="javascript:alert(1)"><path d="M0 0 H1 V1 Z"/></a>'),
    external: svg('<image href="https://evil.example/x.png" width="5" height="5"/><path d="M0 0 H1 V1 Z"/>'),
    xlink: svg('<use xlink:href="http://evil.example/a.svg#x"/><path d="M0 0 H1 V1 Z"/>'),
    fileRef: svg('<use href="file:///etc/passwd"/><path d="M0 0 H1 V1 Z"/>'),
    cssUrl: svg('<path fill="url(https://evil.example/p)" d="M0 0 H1 V1 Z"/>'),
    cssImport: svg('<style>@import "https://evil.example/x.css";</style><path d="M0 0 H1 V1 Z"/>'),
    doctype: '<!DOCTYPE svg [<!ENTITY a "aaaa">]>' + svg(),
    entity: '<!DOCTYPE svg><!ENTITY lol "lol">' + svg(),
    pi: '<?xml-stylesheet href="x.css"?>' + svg(),
    animate: svg('<path d="M0 0 H1 V1 Z"><animate attributeName="href" to="javascript:x"/></path>'),
    iframe: svg('<iframe src="x"/><path d="M0 0 H1 V1 Z"/>')
  };
  for (const [name, text] of Object.entries(bad)) assert.equal(inspectSvg(text).ok, false, name);
});

test("local fragment references and small inline PNG/JPEG images are allowed (raster flagged)", () => {
  assert.equal(inspectSvg(svg('<defs><path id="s" d="M0 0 H5 V5 Z"/></defs><use href="#s"/><path d="M0 0 H10 V10 Z"/>')).ok, true);
  const r = inspectSvg(svg('<image href="data:image/png;base64,iVBORw0KGgo=" width="5" height="5"/><path d="M0 0 H10 V10 Z"/>'));
  assert.equal(r.ok, true);
  assert.match(r.warnings.join(" "), /raster/);
  assert.equal(inspectSvg(svg('<image href="data:image/svg+xml;base64,PHN2Zz4=" width="5" height="5"/><path d="M0 0 H1 V1 Z"/>')).ok, false, "nested SVG data URLs are rejected");
});

test("structure and size problems are rejected", () => {
  assert.equal(inspectSvg("").ok, false);
  assert.equal(inspectSvg("not svg").ok, false);
  assert.equal(inspectSvg(svg("<rect width='5' height='5'/>")).ok, false, "no vector paths");
  assert.equal(inspectSvg(svg(undefined, 'width="5000mm" height="10mm" viewBox="0 0 5000 10"')).ok, false, "over 1000 mm");
  assert.equal(inspectSvg(svg(undefined, 'viewBox="0 0 -5 10"')).ok, false);
  assert.equal(inspectSvg(svg(undefined, "")).ok, false, "no size information at all");
  assert.equal(inspectSvg("x".repeat(SVG_LIMITS.maxBytes + 1)).ok, false);
  assert.equal(inspectSvg(svg(Array.from({ length: SVG_LIMITS.maxPaths + 1 }, () => '<path d="M0 0 H1 V1 Z"/>').join(""))).ok, false, "too many paths");
  assert.equal(inspectSvg(svg(`<path d="M0 0 ${"L1 1 ".repeat(SVG_LIMITS.maxPoints + 5)}Z"/>`)).ok, false, "too many points");
});

test("oversize-for-the-bench, transforms and unsupported commands are warnings, not rejections", () => {
  const big = inspectSvg(svg(undefined, 'width="300mm" height="100mm" viewBox="0 0 300 100"'));
  assert.equal(big.ok, true);
  assert.equal(big.fitsBench, false);
  assert.match(big.warnings.join(" "), /laser bench/);
  assert.match(inspectSvg(svg('<g transform="rotate(10)"><path d="M0 0 H5 V5 Z"/></g>')).warnings.join(" "), /transforms/);
  const arc = inspectSvg(svg('<path id="arc" d="M0 0 A5 5 0 0 1 10 0"/><path d="M0 0 H5 V5 Z"/>'));
  assert.match(arc.warnings.join(" "), /unsupported commands/);
});

test("svgToRegions refuses a rejected file", () => {
  assert.throws(() => svgToRegions(inspectSvg("")), /accepted SVG/);
});

test("fill comes from the attribute, a style, or an enclosing group, defaulting to black", () => {
  const r = inspectSvg(svg('<g fill="red"><g><path id="n" d="M0 0 H1 V1 Z"/></g></g><path id="s" style="fill:#00ff00;stroke:none" d="M2 0 H3 V1 Z"/><path id="d" d="M4 0 H5 V1 Z"/>'));
  assert.deepEqual(Object.fromEntries(r.paths.map(p => [p.id, p.fill])), { n: "red", s: "#00ff00", d: "#000000" });
});

// ---- Real operator artwork: set SVG_EXAMPLES_DIR to a directory of your own SVGs (never committed). ----
const dir = process.env.SVG_EXAMPLES_DIR;
const real = { skip: !dir || !existsSync(dir) ? "set SVG_EXAMPLES_DIR to a directory of your own SVG files" : false };

test("real artwork: every SVG in the directory is accepted, sized and converted", real, () => {
  const files = readdirSync(dir).filter(f => f.endsWith(".svg"));
  assert.ok(files.length > 0);
  for (const f of files) {
    const r = inspectSvg(readFileSync(`${dir}/${f}`, "utf8"));
    assert.equal(r.ok, true, `${f}: ${r.errors.join("; ")}`);
    const regions = svgToRegions(r);
    assert.ok(regions.length >= r.counts.paths, f);
    for (const region of regions) for (const [x, y] of region.polygon) {
      assert.ok(x >= -0.01 && x <= r.widthMm + 0.1 && y >= -0.01 && y <= r.heightMm + 0.1, `${f} ${region.id} vertex ${x},${y} outside ${r.widthMm}x${r.heightMm}`);
    }
  }
});

test("real artwork: millimetre-sized logos keep their stated size", real, () => {
  const f = "QT_Logo_Seamless.svg";
  if (!existsSync(`${dir}/${f}`)) return;
  const r = inspectSvg(readFileSync(`${dir}/${f}`, "utf8"));
  assert.deepEqual([r.widthMm, r.heightMm, r.unitsAssumed], [96.9, 77.9, false]);
  assert.equal(r.colors.length, 3);
});
