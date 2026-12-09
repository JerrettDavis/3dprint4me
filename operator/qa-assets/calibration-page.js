// Laser calibration page. Everything runs in the browser; nothing is sent anywhere.
// Settings entered here are NOT qualified recipes and are never persisted or transmitted: no browser storage, no requests.
import { makeJob, svg, csv, manifest, estimate } from "/assets/fabrication/calibration.js";
import { writeXcs, parseXcsText } from "/assets/fabrication/xcs.js";
import { buildProfiles, countCells, parseList, range } from "/assets/calibration-form.js";

const $ = id => document.getElementById(id);
const num = id => Number($(id).value);
let job = null;
let urls = [];

function inputs() {
  return { laser: $("laser").value, mode: $("mode").value, powerFrom: num("power-from"), powerTo: num("power-to"), powerStep: num("power-step"),
    speeds: $("speeds").value, densities: $("densities").value, freqs: $("freqs").value, pulses: $("pulses").value };
}

function syncVisibility() {
  const mopa = $("laser").value === "MOPA";
  const colour = $("mode").value === "COLOR_FILL_ENGRAVE";
  // Blue diode cannot run colour fill; keep the choices consistent instead of failing later.
  if (!mopa && colour) $("mode").value = "FILL_VECTOR_ENGRAVING";
  for (const id of ["freqs-label", "pulses-label"]) $(id).hidden = !mopa;
  $("densities-label").hidden = $("mode").value === "COLOR_FILL_ENGRAVE";
  $("mode").querySelector('option[value="COLOR_FILL_ENGRAVE"]').disabled = !mopa;
  const radial = $("layout").value === "radial";
  $("grid-opts").hidden = radial;
  $("radial-opts").hidden = !radial;
  $("hole-opts").hidden = !$("hole-on").checked;
  const result = countCells(inputs());
  const out = $("cell-count");
  out.dataset.state = result.error ? "bad" : "ok";
  out.textContent = result.error ?? `${result.count} cell${result.count === 1 ? "" : "s"}`;
}

function release() { for (const url of urls) URL.revokeObjectURL(url); urls = []; }
function blobUrl(text, type) { const url = URL.createObjectURL(new Blob([text], { type })); urls.push(url); return url; }

function showError(message) { const el = $("cal-error"); el.textContent = message; el.hidden = !message; }

function generate(event) {
  event.preventDefault();
  showError("");
  try {
    const f = inputs();
    const profiles = buildProfiles({
      laser: f.laser, mode: f.mode,
      powers: range(f.powerFrom, f.powerTo, f.powerStep, "Power"),
      speeds: parseList(f.speeds, "Speeds"), densities: parseList(f.densities, "Line densities"),
      freqs: parseList(f.freqs, "Frequencies"), pulses: parseList(f.pulses, "Pulse widths")
    });
    const radial = $("layout").value === "radial";
    job = makeJob({
      profiles, layout: radial ? "radial" : "grid", title: $("title").value, blank: num("blank"), edgeReserve: num("edge"),
      ...(radial ? { rings: num("rings"), diameter: num("diameter"), gap: num("rgap") } : { columns: num("columns"), cell: num("cell"), gap: num("gap") }),
      hole: $("hole-on").checked ? { diameter: num("hole-d"), edgeOffset: num("hole-o"), keepOut: num("hole-k") } : null
    });
  } catch (error) {
    job = null;
    $("cal-result").hidden = true;
    showError(error.message);
    return;
  }
  release();
  $("cal-preview").src = blobUrl(svg(job), "image/svg+xml");
  $("dl-svg").href = blobUrl(svg(job), "image/svg+xml");
  $("dl-csv").href = blobUrl(csv(job), "text/csv");
  $("dl-json").href = blobUrl(manifest(job), "application/json");
  $("cal-summary").textContent = `${job.regions.length} cells on a ${job.blank} mm blank. Ideal scan time ${estimate(job).toFixed(1)} s in total (an estimate, not a measured run time).`;
  const body = $("cal-table").querySelector("tbody");
  body.replaceChildren(...job.regions.map(region => {
    const p = region.profile, tr = document.createElement("tr");
    for (const value of [region.id, p.power_percent, p.speed_mm_s, p.lines_cm ?? "n/a", p.frequency_khz ?? "n/a", p.pulse_ns ?? "n/a"]) {
      const td = document.createElement("td"); td.textContent = String(value); tr.append(td);
    }
    return tr;
  }));
  $("dl-xcs").hidden = true;
  $("xcs-status").textContent = "";
  $("cal-result").hidden = false;
  $("cal-result").scrollIntoView({ block: "nearest" });
}

async function exportXcs(event) {
  const status = $("xcs-status"), link = $("dl-xcs");
  link.hidden = true;
  const file = event.target.files?.[0];
  if (!file || !job) { status.textContent = job ? "" : "Generate a job first."; return; }
  if (file.size > 60 * 1024 * 1024) { status.textContent = "That file is larger than 60 MB."; return; }
  const text = await file.text();
  const parsed = parseXcsText(text);
  if (parsed.errors.length) { status.textContent = `This is not a usable F2 Ultra project: ${parsed.errors[0]}`; return; }
  try {
    const out = writeXcs({ title: job.title, centerX: job.centerX, centerY: job.centerY, regions: job.regions }, JSON.parse(text));
    link.href = blobUrl(JSON.stringify(out), "application/json");
    link.hidden = false;
    status.textContent = "Ready. Reopen it in xTool Studio and inspect every object and setting before running.";
  } catch (error) {
    status.textContent = `Could not write the project: ${error.message}`;
  }
}

for (const id of ["laser", "mode", "layout", "hole-on", "power-from", "power-to", "power-step", "speeds", "densities", "freqs", "pulses"]) $(id).addEventListener("input", syncVisibility);
$("cal-form").addEventListener("submit", generate);
$("xcs-template").addEventListener("change", exportXcs);
window.addEventListener("pagehide", release);
syncVisibility();
