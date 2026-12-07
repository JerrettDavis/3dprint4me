import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../../sites/machine4me/${p}`, import.meta.url), "utf8");

test("machine4 landing page names all machines' services and links siblings", () => {
  const html = read("public/index.html");
  for (const t of ["xTool F2 Ultra", "F2 Ultra UV", "O1", "Makera Carvera", "https://3dprint4.me", "https://jdhpro.com"]) assert.ok(html.includes(t), t);
});

test("machine4 site is self-contained: no scripts, no remote assets, strict CSP", () => {
  const html = read("public/index.html") + read("public/404.html");
  assert.ok(!/<script/i.test(html));
  assert.ok(!/(src|href)="https?:\/\/(?!(3dprint4\.me|jdhpro\.com)\b)/.test(html));
  const csp = JSON.stringify(JSON.parse(read("vercel.json")).headers[0].headers);
  assert.match(csp, /default-src 'self'/);
  assert.ok(!/unsafe-inline|unsafe-eval/.test(csp));
});
