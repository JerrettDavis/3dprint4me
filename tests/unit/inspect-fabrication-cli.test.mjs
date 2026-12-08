import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const CLI = fileURLToPath(new URL("../../scripts/inspect-fabrication.mjs", import.meta.url));
const run = (file) => spawnSync(process.execPath, [CLI, file], { encoding: "utf8" });

test("inspect CLI: accepts a clean SVG, rejects a hostile one with exit 1, and refuses unknown types and no arguments", () => {
  const dir = mkdtempSync(join(tmpdir(), "inspect-"));
  try {
    const good = join(dir, "good.svg"), bad = join(dir, "bad.svg"), other = join(dir, "x.txt"), broken = join(dir, "broken.xcs");
    writeFileSync(good, '<svg xmlns="http://www.w3.org/2000/svg" width="10mm" height="10mm"><path d="M0 0 H10 V10 Z"/></svg>');
    writeFileSync(bad, '<svg xmlns="http://www.w3.org/2000/svg" width="10mm" height="10mm"><script>x()</script></svg>');
    writeFileSync(other, "hi");
    writeFileSync(broken, "not json");
    const g = run(good);
    assert.equal(g.status, 0);
    assert.match(g.stdout, /SVG: accepted, 10 x 10 mm/);
    const b = run(bad);
    assert.equal(b.status, 1);
    assert.match(b.stdout, /REJECTED/);
    assert.match(b.stdout, /Scripts are not allowed/);
    assert.equal(run(other).status, 2);
    assert.equal(run(broken).status, 1);
    assert.equal(spawnSync(process.execPath, [CLI], { encoding: "utf8" }).status, 2);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
