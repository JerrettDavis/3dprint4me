// Public compatibility data for machine4 services (not secret). Imported statically so the server
// bundle (Vercel function and native Docker image) includes it: do not read it from disk at runtime.
// This file is the source of truth for the ban list and accepted formats.
export default Object.freeze({
  "laser": {
    "accept": [
      "svg",
      "dxf",
      "ai",
      "pdf",
      "png",
      "jpg"
    ],
    "notes": "Vector for cut paths. Raster only for engraving."
  },
  "uv-laser": {
    "accept": [
      "svg",
      "dxf",
      "png",
      "jpg"
    ],
    "notes": "Vector or raster for marking."
  },
  "cnc": {
    "accept": [
      "step",
      "stp",
      "dxf",
      "svg",
      "stl"
    ],
    "notes": "STEP preferred for milled parts. STL is a fallback and may need rework."
  },
  "pcb": {
    "accept": [
      "gbr",
      "ger",
      "drl",
      "kicad_pcb",
      "zip"
    ],
    "notes": "Gerber and drill files, or a KiCad project as a zip."
  }
});
