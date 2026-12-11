// Laser cutting designs page. Everything runs in the browser; nothing is sent anywhere and nothing is stored.
import { makeBox, boxSvg, SHEET_PRESETS } from "/assets/fabrication/laser-box.js";
import { makeKerfCoupon, couponSvg, kerfSeries } from "/assets/fabrication/laser-kerf-coupon.js";
import { makeRotaryBand, rotarySvg } from "/assets/fabrication/laser-rotary.js";
import { boxArgs, couponArgs, rotaryArgs } from "/assets/laser-form.js";

const $ = id => document.getElementById(id);
let urls = [];
function release() { for (const url of urls) URL.revokeObjectURL(url); urls = []; }
function blobUrl(text) { const url = URL.createObjectURL(new Blob([text], { type: "image/svg+xml" })); urls.push(url); return url; }
function show(id, message) { const el = $(id); el.textContent = message; el.hidden = !message; }
const values = (...ids) => Object.fromEntries(ids.map(id => [id.replace(/^(box|cp|rt)-/, ""), $(id).value]));

function syncPreset() {
  const preset = SHEET_PRESETS[$("sheet-preset").value];
  if (preset) { $("sheet-w").value = preset.width; $("sheet-h").value = preset.height; }
}
function markCustom() { $("sheet-preset").value = "custom"; }

function generateBox(event) {
  event.preventDefault();
  show("box-error", "");
  let box;
  try {
    const f = values("box-x", "box-y", "box-z", "box-t", "box-tab", "box-kerf", "box-lid", "box-title");
    box = makeBox(boxArgs({ ...f, thickness: f.t, sheetW: $("sheet-w").value, sheetH: $("sheet-h").value }));
  } catch (error) {
    $("box-result").hidden = true;
    show("box-error", error.message);
    return;
  }
  release();
  $("box-summary").textContent = `Outside ${box.outer.x.toFixed(1)} x ${box.outer.y.toFixed(1)} x ${box.outer.z.toFixed(1)} mm, ${box.panels.length} panels on ${box.sheets.length} sheet${box.sheets.length === 1 ? "" : "s"}.`;
  $("box-warnings").replaceChildren(...box.warnings.map(text => { const li = document.createElement("li"); li.textContent = text; return li; }));
  $("box-sheets").replaceChildren(...box.sheets.map(sheet => {
    const wrap = document.createElement("div");
    const preview = document.createElement("div"), img = document.createElement("img"), actions = document.createElement("div"), link = document.createElement("a");
    preview.className = "cal-preview"; img.alt = `Preview of sheet ${sheet.index + 1}`; img.width = 320; img.height = 180;
    const url = blobUrl(boxSvg(box, sheet.index));
    img.src = blobUrl(boxSvg(box, sheet.index, { stroke: Math.max(0.1, box.sheet.width / 400) })); // hairlines vanish in a small preview; the download keeps 0.1 mm
    actions.className = "cal-actions"; link.className = "button"; link.href = url; link.download = `box-sheet-${sheet.index + 1}.svg`; link.textContent = `Download sheet ${sheet.index + 1} SVG`;
    preview.append(img); actions.append(link); wrap.append(preview, actions);
    return wrap;
  }));
  $("box-result").hidden = false;
  $("box-result").scrollIntoView({ block: "nearest" });
}

function generateCoupon(event) {
  event.preventDefault();
  show("coupon-error", "");
  let coupon;
  try {
    const f = values("cp-t", "cp-start", "cp-step", "cp-count");
    coupon = makeKerfCoupon(couponArgs({ ...f, thickness: f.t }, kerfSeries));
  } catch (error) {
    $("coupon-result").hidden = true;
    show("coupon-error", error.message);
    return;
  }
  const url = blobUrl(couponSvg(coupon));
  $("coupon-preview").src = url;
  $("dl-coupon").href = url;
  $("coupon-summary").textContent = `${coupon.pairs.length} pairs, kerf ${coupon.series[0].toFixed(3)} to ${coupon.series[coupon.series.length - 1].toFixed(3)} mm. ${coupon.warnings[0]}`;
  $("coupon-result").hidden = false;
  $("coupon-result").scrollIntoView({ block: "nearest" });
}

$("sheet-preset").addEventListener("change", syncPreset);
$("sheet-w").addEventListener("input", markCustom);
$("sheet-h").addEventListener("input", markCustom);
function generateRotary(event) {
  event.preventDefault();
  show("rotary-error", "");
  let band;
  try {
    const f = values("rt-mode", "rt-d", "rt-h", "rt-motif", "rt-w");
    band = makeRotaryBand(rotaryArgs(f));
  } catch (error) {
    $("rotary-result").hidden = true;
    show("rotary-error", error.message);
    return;
  }
  const url = blobUrl(rotarySvg(band));
  $("rotary-preview").src = url;
  $("dl-rotary").href = url;
  $("rotary-summary").textContent = `${band.count} motifs, pitch ${band.pitch.toFixed(3)} mm, flat artwork ${band.width.toFixed(2)} x ${band.height} mm. Set the diameter to ${band.diameter} mm in xTool Studio.`;
  $("rotary-warnings").replaceChildren(...band.warnings.map(text => { const li = document.createElement("li"); li.textContent = text; return li; }));
  $("rotary-result").hidden = false;
  $("rotary-result").scrollIntoView({ block: "nearest" });
}

$("box-form").addEventListener("submit", generateBox);
$("rotary-form").addEventListener("submit", generateRotary);
$("coupon-form").addEventListener("submit", generateCoupon);
window.addEventListener("pagehide", release);
