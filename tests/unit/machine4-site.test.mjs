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
