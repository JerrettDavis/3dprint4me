import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const dir = path.dirname(fileURLToPath(import.meta.url));

export function loadBrands() {
  return Object.fromEntries(
    readdirSync(dir)
      .filter((f) => f.endsWith(".json"))
      .map((f) => JSON.parse(readFileSync(path.join(dir, f), "utf8")))
      .map((b) => [b.id, b])
  );
}

export function selectBrand(id = process.env.BRAND || "3dprint4me") {
  const brand = loadBrands()[id];
  if (!brand) throw new Error(`Unknown BRAND "${id}"`);
  return brand;
}
