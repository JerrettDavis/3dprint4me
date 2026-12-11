import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname);
// Tests build into private temp directories (OPERATOR_DIST) so parallel test files never rebuild the same dist.
const output = process.env.OPERATOR_DIST ? resolve(process.env.OPERATOR_DIST) : resolve(root, "dist");
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await Promise.all([
  cp(resolve(root, "index.html"), resolve(output, "index.html")),
  cp(resolve(root, "partners-qa.html"), resolve(output, "partners-qa.html")),
  cp(resolve(root, "qa-assets"), resolve(output, "qa-assets"), { recursive: true }),
  cp(resolve(root, "partners.html"), resolve(output, "partners.html")),
  cp(resolve(root, "calibration.html"), resolve(output, "calibration.html")),
  cp(resolve(root, "inspect.html"), resolve(output, "inspect.html")),
  cp(resolve(root, "laser.html"), resolve(output, "laser.html")),
  cp(resolve(root, "machines.html"), resolve(output, "machines.html")),
  cp(resolve(root, "review-reader.html"), resolve(output, "review-reader.html")),
  cp(resolve(root, "manifest.webmanifest"), resolve(output, "manifest.webmanifest")),
  cp(resolve(root, "sw.js"), resolve(output, "sw.js")),
  cp(resolve(root, "assets"), resolve(output, "assets"), { recursive: true })
]);

// The calibration page imports these shared modules. They stay in public/assets/js/fabrication (one copy, tested there)
// and are copied into the operator build, so the two sites cannot drift apart.
const shared = resolve(root, "../public/assets/js/fabrication");
/** Turn `from "./x.js?v=0123abcd"` into `from "./x.js"`. */
export const stripImportVersion = source => source.replace(/(from\s+"[^"?]+)\?v=[0-9a-f]+"/g, '$1"');
await mkdir(resolve(output, "assets/fabrication"), { recursive: true });
// The storefront versions its imports ("./geometry.js?v=<hash>"). The service worker precaches exact URLs and cache.match compares the
// query string, so a versioned import would miss the precache and fail offline. Strip the suffix from the copies.
for (const file of ["calibration.js", "geometry.js", "contract.js", "xcs.js", "svg-intake.js", "laser-box.js", "laser-kerf-coupon.js", "laser-rotary.js", "laser-qr-tag.js"]) {
  const source = await readFile(resolve(shared, file), "utf8");
  await writeFile(resolve(output, "assets/fabrication", file), stripImportVersion(source));
}
