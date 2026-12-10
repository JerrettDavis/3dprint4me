import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { MACHINES } from "../../operator/assets/machines-data.js";
import { flatten } from "../../scripts/build-machines-data.mjs";

const read = p => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const brand = JSON.parse(read("brands/machine4me.json"));

test("the generated machine data matches the brand file (the --check flag passes)", () => {
  execFileSync(process.execPath, ["scripts/build-machines-data.mjs", "--check"], { cwd: new URL("../../", import.meta.url), stdio: "pipe" });
  assert.deepEqual(MACHINES.map(m => m.id), brand.machines.map(m => m.id));
});

test("flatten turns nested specs into string rows and drops nothing but nulls", () => {
  assert.deepEqual(flatten({ a: 1, b: { c: [2, 3], d: "x" }, e: null }), [["a", "1"], ["b › c", "2 × 3"], ["b › d", "x"]]);
});

test("a machine whose spec says UNCONFIRMED is flagged, and only that one", () => {
  const flagged = MACHINES.filter(m => m.unconfirmed).map(m => m.id);
  assert.deepEqual(flagged, brand.machines.filter(m => JSON.stringify(m).includes("UNCONFIRMED")).map(m => m.id));
  assert.ok(!flagged.includes("xtool-o1"), "the O1 edition was confirmed by the owner");
});

test("every machine has specs and housekeeping prompts, and none claims a manufacturer interval", () => {
  for (const m of MACHINES) {
    assert.ok(m.specs.length > 0 && m.checklist.length > 0, m.id);
    for (const item of m.checklist) assert.ok(!/\b(every|per) \d+/i.test(item), `${m.id}: invented interval "${item}"`);
  }
});

test("the page is local-only: noindex, no inline script/style/handlers, no remote URLs, no network or storage, no innerHTML", () => {
  const html = read("operator/machines.html");
  assert.match(html, /<meta name="robots" content="noindex,nofollow">/);
  assert.ok(!/<script\b(?![^>]*\bsrc=)/i.test(html) && !/<style\b/i.test(html) && !/\son\w+=/i.test(html) && !/\sstyle=/i.test(html));
  assert.ok(!/(src|href)="https?:\/\//.test(html));
  assert.ok(!/\b(fetch|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|innerHTML)\b/.test(read("operator/assets/machines-page.js")));
});

test("/machines has a strict no-network CSP, and the service worker precaches the page with a bumped cache", () => {
  const rule = JSON.parse(read("operator/vercel.json")).headers.find(h => h.source === "/machines(.*)");
  const csp = rule.headers.find(h => h.key === "Content-Security-Policy").value;
  for (const needle of ["default-src 'none'", "script-src 'self'", "connect-src 'none'", "form-action 'none'", "frame-ancestors 'none'"]) assert.ok(csp.includes(needle), needle);
  assert.ok(!/unsafe-|https?:/.test(csp));
  const sw = read("operator/sw.js");
  assert.ok(Number(sw.match(/operator-shell-v(\d+)/)[1]) >= 40);
  for (const p of ["/machines", "/assets/machines.css", "/assets/machines-page.js", "/assets/machines-data.js"]) assert.ok(sw.includes(`"${p}"`), p);
  for (const f of ["operator/machines.html", "operator/assets/machines.css", "operator/assets/machines-page.js", "operator/assets/machines-data.js"]) assert.ok(existsSync(new URL(`../../${f}`, import.meta.url)), f);
});
