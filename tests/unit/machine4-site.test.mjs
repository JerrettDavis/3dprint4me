import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../sites/machine4me/${p}`, import.meta.url), "utf8");
const pages = ["public/index.html", "public/404.html"];

test("machine4 landing page names the services and machines and links siblings", () => {
  const html = read("public/index.html");
  for (const t of ["F2 Ultra", "F2 Ultra UV", "Makera Carvera", "https://3dprint4.me", "https://jdhpro.com"]) assert.ok(html.includes(t), t);
});

test("the unverified xTool O1 is not claimed anywhere on the public site", () => {
  for (const f of pages) assert.ok(!/\bO1\b/.test(read(f)), f);
});

test("banned laser materials are listed to customers", () => {
  const html = read("public/index.html");
  for (const t of ["PVC", "ABS", "polycarbonate", "PTFE", "Delrin", "chrome-tanned"]) assert.ok(html.includes(t), t);
});

test("site is self-contained: only same-origin external scripts, no inline script, no remote assets, strict CSP", () => {
  for (const f of pages) {
    const html = read(f);
    const scripts = html.match(/<script\b[^>]*>/gi) ?? [];
    for (const tag of scripts) assert.match(tag, /^<script src="\/[a-z.-]+\.js">$/, `${f}: ${tag}`);
    assert.ok(!/\son\w+=/i.test(html), `${f} has an inline event handler`);
    assert.ok(!/(src|href)="https?:\/\/(?!(3dprint4\.me|jdhpro\.com)\b)/.test(html), `${f} loads a remote asset`);
  }
  const csp = JSON.stringify(JSON.parse(read("vercel.json")).headers[0].headers);
  assert.match(csp, /default-src 'self'/);
  assert.match(csp, /script-src 'self'/);
  assert.ok(!/unsafe-inline|unsafe-eval/.test(csp));
});

test("theme: system, light and dark, a keyboard-reachable toggle, focus styles and reduced motion", () => {
  const css = read("public/style.css"), js = read("public/theme.js"), html = read("public/index.html");
  assert.match(css, /:root\[data-theme="dark"\]/);
  assert.match(css, /prefers-color-scheme:dark\)\{:root:not\(\[data-theme="light"\]\)/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /:focus-visible/);
  assert.match(js, /"system", "light", "dark"/);
  assert.match(html, /<button class="theme-toggle" id="theme-toggle" type="button"/);
  assert.ok(html.indexOf("/theme.js") < html.indexOf("<body"), "theme.js loads in <head> so the saved theme applies before first paint");
});

// WCAG 2.x contrast ratio from the palette in style.css, so a palette change cannot silently break AA.
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const ratio = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
function palette(block) {
  return Object.fromEntries([...block.matchAll(/--([a-z-]+):(#[0-9a-fA-F]{6})/g)].map(m => [m[1], m[2]]));
}

test("palette meets WCAG AA contrast in both themes", () => {
  const css = read("public/style.css");
  const light = palette(css.match(/^:root\{color-scheme:light dark;([^}]*)\}/m)[0]);
  const dark = palette(css.match(/^:root\[data-theme="dark"\]\{([^}]*)\}/m)[0]);
  for (const [name, p] of [["light", light], ["dark", dark]]) {
    for (const [fg, bg, min] of [["fg", "bg", 7], ["muted", "bg", 4.5], ["muted", "card", 4.5], ["fg", "card", 7], ["accent", "bg", 4.5], ["on-accent", "accent", 4.5], ["focus", "bg", 3]]) {
      assert.ok(ratio(p[fg], p[bg]) >= min, `${name}: ${fg} on ${bg} is ${ratio(p[fg], p[bg]).toFixed(2)}, needs ${min}`);
    }
  }
  // The system-dark media query must use the same dark palette as the explicit dark theme.
  const media = palette(css.match(/prefers-color-scheme:dark\)\{:root:not\(\[data-theme="light"\]\)\{([^}]*)\}/)[0]);
  assert.deepEqual(media, dark);
});
