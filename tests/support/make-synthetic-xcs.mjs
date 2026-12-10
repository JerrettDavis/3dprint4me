// Prints a small synthetic F2 Ultra project (three MOPA fill shapes) for browser tests. No vendor data.
import { writeXcs, XCS_EXT, XCS_DEVICE, MODES } from "../../public/assets/js/fabrication/xcs.js";
import { makeJob } from "../../public/assets/js/fabrication/calibration.js";

const record = { processingType: MODES.fill, processIgnore: false, data: {
  [MODES.fill]: { materialType: "customize", parameter: { customize: { speed: 1, density: 1, power: 1, repeat: 1, processingLightSource: "blue", scanAngle: 0 } } },
  [MODES.color]: { materialType: "customize", parameter: { customize: { speed: 1, density: 5000, power: 1, repeat: 1, processingLightSource: "red", notResize: true } } } } };
const template = { extName: XCS_EXT, canvasId: "c0", version: "1", device: { id: XCS_DEVICE, data: { value: [["c0", { data: { LASER_PLANE: { lightSourceMode: "blue", material: 0, thickness: null, xcsUsed: [1] } }, displays: { value: [["shape", record]] } }]] } },
  canvas: [{ id: "c0", title: "t", groupData: {}, displays: [{ id: "shape", type: "PATH", isClosePath: true, scale: { x: 0.2645833, y: 0.2645833 }, x: 0, y: 0, width: 1, height: 1, dPath: "M0 0L1 0L1 1L0 1Z" }] }] };
const profiles = [0, 1, 2].map(i => ({ laser: "MOPA", mode: MODES.fill, power_percent: 20 + i, speed_mm_s: 300, passes: 1, lines_cm: 500, frequency_khz: 100, pulse_ns: 80 }));
const job = makeJob({ profiles, columns: 3, hole: null });
process.stdout.write(JSON.stringify(writeXcs({ title: "t", centerX: job.centerX, centerY: job.centerY, regions: job.regions }, template)));
