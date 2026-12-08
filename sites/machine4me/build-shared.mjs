// Copies the shared modules machine4's functions import into api/_shared, keeping their repo-relative
// layout so each module's own relative imports keep working. Runs as the Vercel build command (the
// project has "include source files outside the root directory" on), and from tests with a temp target.
//
// Only modules with no secrets and no node-only dependencies belong here. Anything the function needs
// at runtime must be listed: Vercel bundles only what it can trace from api/.
import { cpSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = resolve(HERE, "../..");
export const SHARED = Object.freeze([
  "lib/machine4/compatibility.js",
  "lib/machine4/pricing-policy.js",
  "public/assets/js/fab-estimate.js",
  "public/assets/js/fabrication/data/materials.js",
  "public/assets/js/fabrication/data/formats.js"
]);

export function buildShared({ repoRoot = REPO_ROOT, target = join(HERE, "api/_shared") } = {}) {
  rmSync(target, { recursive: true, force: true });
  for (const rel of SHARED) {
    const from = join(repoRoot, rel);
    if (!existsSync(from)) throw new Error(`build-shared: ${rel} is missing from the repository`);
    const to = join(target, rel);
    mkdirSync(dirname(to), { recursive: true });
    cpSync(from, to);
  }
  return SHARED.length;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(`build-shared: copied ${buildShared()} modules into api/_shared`);
}
