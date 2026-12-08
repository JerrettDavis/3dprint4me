// Public compatibility data for machine4 services (not secret). Imported statically so the server
// bundle (Vercel function and native Docker image) includes it: do not read it from disk at runtime.
// This file is the source of truth for the ban list and accepted formats.
export default Object.freeze({
  "note": "Compatibility is by process. 'banned' is a hard rule the server must enforce on revalidation. 'restricted' needs operator approval. Review against each machine manual before relying on this.",
  "processes": [
    "laser",
    "uv-laser",
    "cnc",
    "pcb"
  ],
  "materials": [
    {
      "id": "wood",
      "label": "Natural wood and plywood",
      "laser": "ok",
      "uv-laser": "restricted",
      "cnc": "ok",
      "pcb": "banned"
    },
    {
      "id": "acrylic-cast",
      "label": "Cast acrylic (PMMA)",
      "laser": "ok",
      "uv-laser": "ok",
      "cnc": "ok",
      "pcb": "banned"
    },
    {
      "id": "leather-veg",
      "label": "Vegetable-tanned leather",
      "laser": "ok",
      "uv-laser": "ok",
      "cnc": "banned",
      "pcb": "banned"
    },
    {
      "id": "leather-chrome",
      "label": "Chrome-tanned leather",
      "laser": "banned",
      "uv-laser": "banned",
      "cnc": "banned",
      "pcb": "banned",
      "reason": "Can release chromium compounds when burned"
    },
    {
      "id": "anodized-aluminum",
      "label": "Anodized aluminum",
      "laser": "ok",
      "uv-laser": "ok",
      "cnc": "ok",
      "pcb": "banned"
    },
    {
      "id": "aluminum",
      "label": "Aluminum 6061 and similar",
      "laser": "restricted",
      "uv-laser": "restricted",
      "cnc": "ok",
      "pcb": "banned"
    },
    {
      "id": "brass",
      "label": "Brass",
      "laser": "restricted",
      "uv-laser": "restricted",
      "cnc": "ok",
      "pcb": "banned"
    },
    {
      "id": "steel",
      "label": "Steel and stainless",
      "laser": "restricted",
      "uv-laser": "restricted",
      "cnc": "banned",
      "pcb": "banned",
      "reason": "Beyond a desktop CNC's rigidity and spindle power"
    },
    {
      "id": "glass",
      "label": "Glass and crystal",
      "laser": "restricted",
      "uv-laser": "ok",
      "cnc": "banned",
      "pcb": "banned"
    },
    {
      "id": "plastic-abs",
      "label": "ABS",
      "laser": "banned",
      "uv-laser": "restricted",
      "cnc": "ok",
      "pcb": "banned",
      "reason": "Laser cutting releases toxic fumes and burns poorly"
    },
    {
      "id": "plastic-delrin",
      "label": "Delrin / acetal (POM)",
      "laser": "banned",
      "uv-laser": "banned",
      "cnc": "ok",
      "pcb": "banned",
      "reason": "Laser releases formaldehyde"
    },
    {
      "id": "pvc",
      "label": "PVC, vinyl, and anything containing chlorine",
      "laser": "banned",
      "uv-laser": "banned",
      "cnc": "restricted",
      "pcb": "banned",
      "reason": "Laser releases chlorine gas and corrodes the machine"
    },
    {
      "id": "polycarbonate",
      "label": "Polycarbonate",
      "laser": "banned",
      "uv-laser": "restricted",
      "cnc": "ok",
      "pcb": "banned",
      "reason": "Discolors and burns instead of cutting"
    },
    {
      "id": "ptfe",
      "label": "PTFE / Teflon",
      "laser": "banned",
      "uv-laser": "banned",
      "cnc": "ok",
      "pcb": "banned",
      "reason": "Releases fluorine compounds"
    },
    {
      "id": "fiberglass",
      "label": "Fiberglass and G10 (not PCB stock)",
      "laser": "banned",
      "uv-laser": "banned",
      "cnc": "restricted",
      "pcb": "banned",
      "reason": "Toxic fumes under laser; hazardous dust when milled"
    },
    {
      "id": "fr4-copper",
      "label": "FR4 copper-clad board",
      "laser": "banned",
      "uv-laser": "banned",
      "cnc": "banned",
      "pcb": "ok",
      "reason": "Dust must be vacuum-extracted; board stock is for the PCB process only"
    },
    {
      "id": "customer-supplied",
      "label": "Customer-supplied material",
      "laser": "restricted",
      "uv-laser": "restricted",
      "cnc": "restricted",
      "pcb": "restricted",
      "reason": "Operator must identify the material before any run"
    }
  ]
});
