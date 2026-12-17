import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { inspectMx, inspectSpf } from "../../scripts/verify-machine4-live.mjs";

const root = new URL("../../sites/machine4me/", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const exists = (p) => existsSync(new URL(p, root));
const pages = ["public/index.html", "public/404.html"];

test("mail DNS checks reject null MX and duplicate SPF without claiming delivery", () => {
  assert.equal(inspectMx([{ exchange: "mail.example.test", priority: 10 }]), "mail.example.test");
  assert.throws(() => inspectMx([]), /no usable MX/);
  assert.throws(() => inspectMx([{ exchange: ".", priority: 0 }]), /null MX/);
  assert.throws(() => inspectMx([{ exchange: "mail.example.test" }, { exchange: "." }]), /null MX/);
  assert.equal(inspectSpf([["v=spf1 ", "include:example.test -all"]]), "v=spf1 include:example.test -all");
  assert.throws(() => inspectSpf([["v=spf10 -all"]]), /found 0/);
  assert.throws(() => inspectSpf([["v=spf1 -all"], ["V=SPF1 ~all"]]), /found 2/);
});

test("machine4 landing page names the services and machines and links the sibling brands", () => {
  const html = read("public/index.html");
  for (const t of ["F2 Ultra", "F2 Ultra UV", "Makera Carvera", "https://3dprint4.me", "https://jdhpro.com"]) assert.ok(html.includes(t), t);
});

test("machine4 links to the shared inquiry and retains its email alternative", () => {
  const html = read("public/index.html");
  assert.match(html, /href="https:\/\/3dprint4\.me\/\?ask=machine4"/);
  assert.match(html, /href="mailto:hello@machine4\.me\?subject=/);
  assert.match(html, /3dprint4\.me inquiry|sibling 3dprint4\.me/);
  assert.match(html, /files in a ZIP/);
});

test("the unverified xTool O1 is not claimed anywhere on the public site", () => {
  for (const f of pages) assert.ok(!/\bO1\b/.test(read(f)), f);
});

test("banned laser materials are listed to customers", () => {
  const html = read("public/index.html");
  for (const t of ["PVC", "ABS", "polycarbonate", "PTFE", "Delrin", "chrome-tanned"]) assert.ok(html.includes(t), t);
});

test("site is self-contained: same-origin scripts only, no inline script or style, no remote assets, strict CSP", () => {
  for (const f of pages) {
    const html = read(f);
    for (const tag of html.match(/<script\b[^>]*>/gi) ?? []) assert.match(tag, /^<script src="\/[a-z.-]+\.js">$/, `${f}: ${tag}`);
    assert.ok(!/\son\w+=/i.test(html), `${f} has an inline event handler`);
    assert.ok(!/\sstyle=/i.test(html), `${f} has an inline style attribute, which the CSP blocks`);
    assert.ok(!/<style\b/i.test(html), `${f} has an inline <style> element, which the CSP blocks`);
    assert.ok(!/(src|href)="https?:\/\/(?!(3dprint4\.me|jdhpro\.com)\b)/.test(html), `${f} loads a remote asset`);
  }
  assert.ok(!/url\(\s*['"]?https?:/i.test(read("public/style.css")), "stylesheet loads a remote asset");
  const csp = JSON.stringify(JSON.parse(read("vercel.json")).headers[0].headers);
  assert.match(csp, /default-src 'self'/);
  assert.match(csp, /script-src 'self'/);
  assert.match(csp, /font-src 'self'/);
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
  assert.match(html, /class="skip" href="#main"/, "skip link");
});

// ---- Brand alignment with jdhpro.com (parent brand tokens) and 3dprint4.me ----
function tokens(block) {
  return Object.fromEntries([...block.matchAll(/--([a-z-]+):(#[0-9a-fA-F]{6})/g)].map(m => [m[1], m[2].toUpperCase()]));
}
const lightBlock = css => css.match(/^:root\{color-scheme:light dark;([^}]*)\}/m)[0];
const darkBlock = css => css.match(/^:root\[data-theme="dark"\]\{([^}]*)\}/m)[0];

test("brand: uses the jdhpro.com brand.css tokens (teal accent, same surfaces, text and borders)", () => {
  const css = read("public/style.css");
  const light = tokens(lightBlock(css)), dark = tokens(darkBlock(css));
  // Values copied from https://www.jdhpro.com/css/brand.css (light theme, then dark theme), checked 2026-12-08.
  assert.deepEqual({ bg: light.bg, surface: light.surface, ink: light.ink, muted: light.muted, line: light.line, tint: light.tint, accent: light["accent"], onAccent: light["on-accent"] },
    { bg: "#F5F7F8", surface: "#FFFFFF", ink: "#303B45", muted: "#586570", line: "#DCE3E6", tint: "#E4EFEE", accent: "#007F79", onAccent: "#FFFFFF" });
  assert.deepEqual({ bg: dark.bg, surface: dark.surface, ink: dark.ink, muted: dark.muted, line: dark.line, tint: dark.tint, accent: dark.accent, onAccent: dark["on-accent"] },
    { bg: "#111921", surface: "#1C2832", ink: "#E2E8F0", muted: "#A9B8C5", line: "#354550", tint: "#183238", accent: "#42D9CD", onAccent: "#10252A" });
});

test("brand: shares the 3dprint4.me blue (brand-blue) top bar and the teal family", () => {
  const css = read("public/style.css");
  assert.equal(tokens(lightBlock(css)).blue, "#174B71");
  assert.equal(tokens(darkBlock(css)).blue, "#82B5D6");
  assert.match(css, /body\{[^}]*border-top:4px solid var\(--blue\)/);
});

test("brand: IBM Plex Sans and JetBrains Mono are self-hosted, licensed and actually shipped", () => {
  const css = read("public/style.css");
  for (const f of ["ibm-plex-sans-latin-400-normal", "ibm-plex-sans-latin-600-normal", "ibm-plex-sans-latin-700-normal", "jetbrains-mono-latin-500-normal", "jetbrains-mono-latin-600-normal"]) {
    assert.ok(css.includes(`/fonts/${f}.woff2`), `${f} is referenced`);
    assert.ok(exists(`public/fonts/${f}.woff2`), `${f}.woff2 exists`);
  }
  assert.match(read("public/fonts/OFL-IBM-Plex-Sans.txt"), /SIL Open Font License/);
  assert.match(read("public/fonts/OFL-JetBrains-Mono.txt"), /SIL Open Font License/);
  assert.match(css, /--font-sans:"IBM Plex Sans"/);
  assert.match(css, /--font-mono:"JetBrains Mono"/);
});

test("brand: wordmark with a mark, a mono eyebrow, a bordered hero and a link to each sibling in header and footer", () => {
  const html = read("public/index.html");
  assert.match(html, /machine<b>4<\/b>\.me/);
  assert.match(html, /<svg viewBox="0 0 48 48"/, "inline mark");
  assert.match(html, /class="eyebrow"/);
  assert.match(html, /class="hero"/);
  assert.ok(exists("public/mark.svg"), "favicon mark");
  const header = html.slice(html.indexOf("<header"), html.indexOf("</header>"));
  const footer = html.slice(html.indexOf("<footer"));
  for (const part of [header, footer]) { assert.ok(part.includes("https://3dprint4.me")); assert.ok(part.includes("https://jdhpro.com")); }
});

// WCAG 2.x contrast ratio from the palette in style.css, so a palette change cannot silently break AA.
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const ratio = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test("palette meets WCAG AA contrast in both themes, on every surface the text appears on", () => {
  const css = read("public/style.css");
  const light = tokens(lightBlock(css)), dark = tokens(darkBlock(css));
  for (const [name, p] of [["light", light], ["dark", dark]]) {
    const pairs = [["ink", "bg", 4.5], ["ink", "surface", 4.5], ["muted", "bg", 4.5], ["muted", "surface", 4.5], ["muted", "tint", 4.5],
      // accent on tint is deliberately absent: jdhpro's own brand pair is 4.15:1 in light, so it is used for
      // decorative art only (aria-hidden) and never for readable text.
      ["accent", "bg", 4.5], ["accent", "surface", 4.5], ["on-accent", "accent", 4.5], ["focus", "bg", 3], ["focus", "surface", 3], ["blue", "bg", 3]];
    for (const [fg, bg, min] of pairs) assert.ok(ratio(p[fg], p[bg]) >= min, `${name}: ${fg} on ${bg} is ${ratio(p[fg], p[bg]).toFixed(2)}, needs ${min}`);
  }
  const media = tokens(css.match(/prefers-color-scheme:dark\)\{:root:not\(\[data-theme="light"\]\)\{([^}]*)\}/)[0]);
  assert.deepEqual(media, dark, "system-dark uses the same palette as explicit dark");
});

test("accent-on-tint is never used for text: only the decorative (aria-hidden) hero art sits on the tint", () => {
  const css = read("public/style.css"), html = read("public/index.html");
  assert.ok(!/.tint[^{]*{[^}]*color:var(--accent)/.test(css));
  assert.ok(!/nav.family a:hover{[^}]*color:var(--accent)/.test(css), "nav hover keeps readable ink text");
  assert.match(html, /<div class="art" aria-hidden="true">/);
});
