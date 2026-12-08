import test from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, rmSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));

// The native Docker image (deploy/platform/Dockerfile) copies package.json, lib, api and public/assets/js only.
// Vercel's function bundle includes public/assets/js/**. Anything the server needs at runtime must live there:
// an fs read of machine4/ crashed the API on start in CI. This reproduces the image layout.
test("server modules import with only the files the Docker image and Vercel bundle contain", () => {
  const dir = mkdtempSync(join(tmpdir(), "image-sim-"));
  try {
    mkdirSync(join(dir, "public/assets"), { recursive: true });
    cpSync(join(ROOT, "lib"), join(dir, "lib"), { recursive: true });
    cpSync(join(ROOT, "public/assets/js"), join(dir, "public/assets/js"), { recursive: true });
    cpSync(join(ROOT, "package.json"), join(dir, "package.json"));
    const script = `const v = await import("./lib/validation.js"); const c = await import("./lib/machine4/compatibility.js");
      if (!v.normalizeProjectRequest || !c.validateFabRequest) throw new Error("exports missing");
      if (c.checkMaterial("laser", "pvc").allowed !== false) throw new Error("ban data not loaded");`;
    const r = spawnSync(process.execPath, ["--input-type=module", "-e", script], { cwd: dir, encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr.split("\n").slice(0, 3).join("\n"));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
