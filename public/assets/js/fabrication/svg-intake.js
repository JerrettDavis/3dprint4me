// Customer SVG intake for laser work: safety checks, size in millimetres, and per-colour regions.
//
// SVG is XML and can carry scripts, external references and entity-expansion tricks, so an uploaded
// file is treated as hostile until proven otherwise. This module does NOT render or sanitise for
// display: it decides whether a file is acceptable for stored, operator-reviewed laser work and
// extracts plain geometry. A rejected file must never be shown inline. Runs in the browser, on the
// server and in tests (no DOM).
//
// Limits are conservative on purpose. Everything here is advisory until an operator opens the file.
import { parsePathData } from "./xcs.js?v=60647b6a975ef113";

export const SVG_LIMITS = Object.freeze({ maxBytes: 2 * 1024 * 1024, maxPaths: 2000, maxPoints: 200000, maxMm: 1000, benchMm: 220 });
const MM_PER = Object.freeze({ mm: 1, cm: 10, in: 25.4, pt: 25.4 / 72, pc: 25.4 / 6, px: 25.4 / 96, "": 25.4 / 96 });

// Anything here is rejected outright. Checked on the raw text, case-insensitively, before parsing.
const FORBIDDEN = [
  [/<!DOCTYPE/i, "A DOCTYPE or entity declaration is not allowed."],
  [/<!ENTITY/i, "Entity declarations are not allowed."],
  [/<\s*script\b/i, "Scripts are not allowed."],
  [/<\s*foreignObject\b/i, "foreignObject is not allowed."],
  [/<\s*(iframe|object|embed|audio|video|canvas)\b/i, "Embedded content is not allowed."],
  [/<\s*(animate|animateTransform|animateMotion|set)\b/i, "Animation elements are not allowed."],
  [/\son[a-z]+\s*=/i, "Event handler attributes are not allowed."],
  [/javascript\s*:/i, "javascript: URLs are not allowed."],
  [/@import/i, "CSS @import is not allowed."],
  [/<\?(?!xml\s)/i, "Processing instructions are not allowed."]
];

const attr = (tag, name) => {
  const m = tag.match(new RegExp(`(?:^|[\\s"'])${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, "i"));
  return m ? (m[2] ?? m[3]) : null;
};

function parseLength(value) {
  if (value == null) return null;
  const m = String(value).trim().match(/^(-?\d*\.?\d+(?:e[-+]?\d+)?)\s*(mm|cm|in|pt|pc|px|%|)$/i);
  if (!m || m[2] === "%") return null;
  const unit = m[2].toLowerCase();
  return { value: Number(m[1]), unit, mm: Number(m[1]) * MM_PER[unit] };
}

function styleFill(tag) {
  const direct = attr(tag, "fill");
  if (direct) return direct.trim().toLowerCase();
  const style = attr(tag, "style");
  const m = style && style.match(/(?:^|;)\s*fill\s*:\s*([^;]+)/i);
  return m ? m[1].trim().toLowerCase() : null;
}

/**
 * Inspect an SVG text. Returns { ok, errors, warnings, widthMm, heightMm, viewBox, unitsAssumed,
 * colors: [{ fill, paths }], paths: [{ id, fill, d }], counts, fitsBench }.
 * `ok` is false when the file must be rejected. Never throws.
 */
export function inspectSvg(text, limits = SVG_LIMITS) {
  const errors = [], warnings = [];
  const out = { ok: false, errors, warnings, widthMm: null, heightMm: null, viewBox: null, unitsAssumed: false, colors: [], paths: [], counts: { elements: 0, paths: 0, points: 0, images: 0, transforms: 0 }, fitsBench: false };
  if (typeof text !== "string" || !text.trim()) { errors.push("The file is empty."); return out; }
  if (text.length > limits.maxBytes) { errors.push(`The file is larger than ${(limits.maxBytes / 1024 / 1024).toFixed(0)} MB.`); return out; }
  for (const [pattern, message] of FORBIDDEN) if (pattern.test(text)) errors.push(message);

  const tags = text.match(/<\/?[a-zA-Z][^>]*>/g) ?? [];
  out.counts.elements = tags.length;
  const root = tags.find(t => /^<svg\b/i.test(t));
  if (!root) errors.push("No <svg> root element.");
  for (const t of tags) {
    const href = attr(t, "href") ?? attr(t, "xlink:href");
    if (href != null && !href.startsWith("#") && !/^data:image\/(png|jpeg);base64,/i.test(href)) errors.push("External or unsupported references are not allowed.");
    if (/url\(\s*['"]?\s*(https?:|file:|\/\/)/i.test(t)) errors.push("External url() references are not allowed.");
    if (/<\s*image\b/i.test(t)) out.counts.images++;
    if (attr(t, "transform")) out.counts.transforms++;
  }
  if (errors.length) { out.errors = [...new Set(errors)]; return out; }

  const vb = attr(root, "viewBox")?.trim().split(/[\s,]+/).map(Number);
  if (vb && vb.length === 4 && vb.every(Number.isFinite) && vb[2] > 0 && vb[3] > 0) out.viewBox = { x: vb[0], y: vb[1], w: vb[2], h: vb[3] };
  else if (attr(root, "viewBox")) errors.push("The viewBox is invalid.");
  let w = parseLength(attr(root, "width")), h = parseLength(attr(root, "height"));
  if ((!w || !h) && !out.viewBox) errors.push("The size could not be determined: give the SVG a width and height, or a viewBox.");
  if (!w || !h) {
    if (out.viewBox) { w = { mm: out.viewBox.w * MM_PER.px, unit: "" }; h = { mm: out.viewBox.h * MM_PER.px, unit: "" }; out.unitsAssumed = true; warnings.push("No physical size: assuming 96 pixels per inch. Confirm the real size before quoting."); }
  } else if (w.unit === "" || h.unit === "" || w.unit === "px" || h.unit === "px") { out.unitsAssumed = true; warnings.push("The size has no physical unit: assuming 96 pixels per inch. Confirm the real size before quoting."); }
  if (w && h) {
    if (!(w.mm > 0 && h.mm > 0)) errors.push("The size must be positive.");
    else if (w.mm > limits.maxMm || h.mm > limits.maxMm) errors.push(`The size is larger than ${limits.maxMm} mm.`);
    out.widthMm = Number(w.mm.toFixed(4)); out.heightMm = Number(h.mm.toFixed(4));
    out.fitsBench = out.widthMm <= limits.benchMm && out.heightMm <= limits.benchMm;
    if (!out.fitsBench && !errors.length) warnings.push(`Larger than the ${limits.benchMm} mm laser bench: it would need to be scaled or tiled.`);
  }

  const fills = [{ fill: null }];
  for (const t of tags) {
    if (/^<\/g\b/i.test(t)) { if (fills.length > 1) fills.pop(); continue; }
    if (/^<g\b/i.test(t)) { const f = styleFill(t); fills.push({ fill: f ?? fills.at(-1).fill }); if (/\/>$/.test(t)) fills.pop(); continue; }
    if (!/^<path\b/i.test(t)) continue;
    const d = attr(t, "d");
    if (!d) continue;
    if (out.paths.length >= limits.maxPaths) { errors.push(`More than ${limits.maxPaths} paths.`); break; }
    const parsed = parsePathData(d);
    if (parsed.unsupported.length) warnings.push(`Path ${attr(t, "id") ?? out.paths.length + 1} uses unsupported commands (${parsed.unsupported.join(", ")}); it was skipped.`);
    const points = parsed.subpaths.reduce((n, sp) => n + sp.points.length, 0);
    out.counts.points += points;
    if (out.counts.points > limits.maxPoints) { errors.push(`More than ${limits.maxPoints} path points.`); break; }
    out.paths.push({ id: attr(t, "id"), fill: styleFill(t) ?? fills.at(-1).fill ?? "#000000", subpaths: parsed.subpaths.filter(sp => sp.points.length >= 3) });
  }
  out.counts.paths = out.paths.length;
  if (!out.paths.length && !errors.length) errors.push("No vector paths found. Raster images and text are not accepted as laser artwork here.");
  if (out.counts.images) warnings.push("Contains embedded raster images; they are treated as photo engraving and need operator review.");
  if (out.counts.transforms) warnings.push("Uses transforms, which are not applied here: geometry and size need operator review.");

  const byFill = new Map();
  for (const p of out.paths) byFill.set(p.fill, (byFill.get(p.fill) ?? 0) + 1);
  out.colors = [...byFill].map(([fill, paths]) => ({ fill, paths }));
  out.errors = [...new Set(errors)];
  out.ok = out.errors.length === 0;
  return out;
}

/** Convert an accepted SVG into millimetre polygons, one region per path, tagged with its fill colour. */
export function svgToRegions(info) {
  if (!info?.ok) throw new Error("Only an accepted SVG can be converted.");
  const vb = info.viewBox ?? { x: 0, y: 0, w: info.widthMm / MM_PER.px, h: info.heightMm / MM_PER.px };
  const sx = info.widthMm / vb.w, sy = info.heightMm / vb.h;
  return info.paths.flatMap((p, i) => p.subpaths.map((sp, j) => ({
    id: `${p.id ?? `p${i + 1}`}${p.subpaths.length > 1 ? `-${j + 1}` : ""}`,
    fill: p.fill,
    closed: sp.closed,
    polygon: sp.points.map(([x, y]) => [Number(((x - vb.x) * sx).toFixed(5)), Number(((y - vb.y) * sy).toFixed(5))])
  })));
}
