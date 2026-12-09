// Local project check for .xcs and .svg. Read-only: no network, no storage, nothing is displayed as markup.
import { parseXcsText } from "/assets/fabrication/xcs.js";
import { inspectSvg } from "/assets/fabrication/svg-intake.js";
import { summarise } from "/assets/inspect-form.js";

const MAX_BYTES = 60 * 1024 * 1024;
const $ = id => document.getElementById(id);

function fill(id, items, empty) {
  const list = $(id);
  list.replaceChildren(...(items.length ? items : [empty]).map(text => { const li = document.createElement("li"); li.textContent = text; return li; }));
}

{
  $("project-file").addEventListener("change", async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    const result = file.size > MAX_BYTES ? { title: "File too large", lines: [], warnings: [], errors: ["That file is larger than 60 MB."] } : summarise(file.name, await file.text(), { parseXcsText, inspectSvg });
    $("check-title").textContent = result.title;
    fill("check-lines", result.lines, "No shapes found.");
    fill("check-warnings", result.warnings, "None.");
    fill("check-errors", result.errors, "None. Still reopen the file in xTool Studio and inspect it before running.");
    $("check-result").hidden = false;
  });
}
