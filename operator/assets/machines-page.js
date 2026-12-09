// Read-only machine list. Data is generated from brands/machine4me.json (see scripts/build-machines-data.mjs). No network, no storage.
import { MACHINES } from "/assets/machines-data.js";

const el = (tag, text, className) => { const node = document.createElement(tag); if (text !== undefined) node.textContent = text; if (className) node.className = className; return node; };

const list = document.getElementById("machine-list");
list.replaceChildren(...MACHINES.map(machine => {
  const card = el("li", undefined, "mach-card");
  const title = el("h2", machine.name);
  if (machine.unconfirmed) title.append(el("span", "unconfirmed", "mach-badge"));
  card.append(title, el("p", `${machine.kind} · services: ${machine.services.join(", ") || "none"} · ${machine.verification}`, "mach-meta"));
  const specs = el("dl");
  for (const [label, value] of machine.specs) specs.append(el("dt", label), el("dd", value));
  card.append(specs);
  if (machine.checklist.length) {
    card.append(el("h3", "Housekeeping prompts (operator-defined, not manufacturer intervals)"));
    const items = el("ul");
    for (const item of machine.checklist) items.append(el("li", item));
    card.append(items);
  }
  return card;
}));
