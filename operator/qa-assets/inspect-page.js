// Local project check for .xcs and .svg. Read-only: no network, no storage, nothing is displayed as markup.
import { parseXcsText, editXcs } from "/assets/fabrication/xcs.js";
import { inspectSvg } from "/assets/fabrication/svg-intake.js";
import { summarise, collectEdits, EDIT_FIELDS, MAX_EDIT_ROWS } from "/assets/inspect-form.js";

const MAX_BYTES = 60 * 1024 * 1024;
const $ = id => document.getElementById(id);

function fill(id, items, empty) {
  const list = $(id);
  list.replaceChildren(...(items.length ? items : [empty]).map(text => { const li = document.createElement("li"); li.textContent = text; return li; }));
}

{
  let project = null, regions = [], url = null;
  const cell = (tag, text) => { const node = document.createElement(tag); node.textContent = text; return node; };
  const resetEditor = () => { if (url) URL.revokeObjectURL(url); url = null; project = null; regions = []; $("edit-section").hidden = true; $("edit-download").hidden = true; $("edit-status").textContent = ""; };
  function buildEditor(parsed) {
    regions = parsed.regions.slice(0, MAX_EDIT_ROWS);
    const head = document.createElement("tr");
    for (const label of ["Shape", "Laser", "Mode", ...EDIT_FIELDS.map(f => f.label)]) head.append(cell("th", label));
    $("edit-head").replaceChildren(head);
    $("edit-body").replaceChildren(...regions.map(region => {
      const tr = document.createElement("tr");
      tr.append(cell("td", region.name ?? region.id), cell("td", region.profile.laser ?? "?"), cell("td", region.profile.mode));
      for (const field of EDIT_FIELDS) {
        const td = document.createElement("td"), current = region.profile[field.key];
        if (field.mopaOnly && region.profile.laser !== "MOPA") { td.textContent = "n/a"; tr.append(td); continue; }
        const input = document.createElement("input");
        input.type = "text"; input.inputMode = "decimal"; input.value = current === undefined ? "" : String(current);
        input.dataset.region = region.id; input.dataset.key = field.key; input.setAttribute("aria-label", `${field.label} for ${region.name ?? region.id}`);
        td.append(input); tr.append(td);
      }
      return tr;
    }));
    $("edit-note").textContent = parsed.regions.length > MAX_EDIT_ROWS ? `Showing the first ${MAX_EDIT_ROWS} of ${parsed.regions.length} shapes; the rest are left unchanged.` : "";
    $("edit-section").hidden = false;
  }
  $("edit-apply").addEventListener("click", () => {
    $("edit-download").hidden = true;
    const rows = regions.map(region => ({ id: region.id, profile: region.profile, values: Object.fromEntries([...$("edit-body").querySelectorAll(`input[data-region="${CSS.escape(region.id)}"]`)].map(i => [i.dataset.key, i.value])) }));
    const { edits, errors } = collectEdits(rows);
    if (errors.length) { $("edit-status").textContent = errors[0]; return; }
    if (!Object.keys(edits).length) { $("edit-status").textContent = "No changes to apply."; return; }
    try {
      const out = editXcs(project, edits);
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(new Blob([JSON.stringify(out)], { type: "application/json" }));
      $("edit-download").href = url; $("edit-download").hidden = false;
      $("edit-status").textContent = `Ready: ${Object.keys(edits).length} shape(s) changed. Reopen it in xTool Studio and inspect every object before running.`;
    } catch (error) { $("edit-status").textContent = error.message; }
  });
  window.addEventListener("pagehide", resetEditor);
  $("project-file").addEventListener("change", async event => {
    resetEditor();
    const file = event.target.files?.[0];
    if (!file) return;
    const text = file.size > MAX_BYTES ? null : await file.text();
    const result = text === null ? { title: "File too large", lines: [], warnings: [], errors: ["That file is larger than 60 MB."] } : summarise(file.name, text, { parseXcsText, inspectSvg });
    $("check-title").textContent = result.title;
    fill("check-lines", result.lines, "No shapes found.");
    fill("check-warnings", result.warnings, "None.");
    fill("check-errors", result.errors, "None. Still reopen the file in xTool Studio and inspect it before running.");
    $("check-result").hidden = false;
    if (text !== null && file.name.toLowerCase().endsWith(".xcs") && !result.errors.length) {
      project = JSON.parse(text);
      buildEditor(parseXcsText(text));
    }
  });
}
