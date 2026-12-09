import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { MIGRATIONS } from "../../scripts/migrate-neon.mjs";

const sql = name => readFileSync(new URL(`../../neon/migrations/${name}`, import.meta.url), "utf8");
const insert = (db, id, service, brand) => db.query(
  brand === undefined
    ? "INSERT INTO service_requests (id, service, project_title, contact_name, contact_email) VALUES ($1, $2, 't', 'n', 'a@b.co')"
    : "INSERT INTO service_requests (id, service, project_title, contact_name, contact_email, brand) VALUES ($1, $2, 't', 'n', 'a@b.co', $3)",
  brand === undefined ? [id, service] : [id, service, brand]
);
const rejects = (promise, label) => assert.rejects(promise, /violates check constraint/, label);

async function before() {
  const db = new PGlite();
  await db.exec(sql("001_service_requests.sql"));
  return db;
}

test("migration 021 is allowlisted and last", () => {
  assert.equal(MIGRATIONS.at(-1), "021_machine4_brand.sql");
});

test("existing rows become 3dprint4me and nothing about them changes", async () => {
  const db = await before();
  for (const s of ["print", "design", "repair", "consult"]) await insert(db, `3DP-OLD-${s}`, s);
  const prior = (await db.query("SELECT id, service, status FROM service_requests ORDER BY id")).rows;
  await db.exec(sql("021_machine4_brand.sql"));
  const after = (await db.query("SELECT id, service, status, brand FROM service_requests ORDER BY id")).rows;
  assert.equal(after.length, 4);
  assert.deepEqual(after.map(({ brand, ...rest }) => rest), prior);
  assert.ok(after.every(r => r.brand === "3dprint4me"));
});

test("unchanged application code keeps working: inserts that never name a brand still succeed for the four services", async () => {
  const db = await before();
  await db.exec(sql("021_machine4_brand.sql"));
  for (const s of ["print", "design", "repair", "consult"]) await insert(db, `3DP-NEW-${s}`, s);
  const rows = (await db.query("SELECT brand FROM service_requests")).rows;
  assert.equal(rows.length, 4);
  assert.ok(rows.every(r => r.brand === "3dprint4me"));
  await rejects(insert(db, "3DP-LASER", "laser"), "a machine4 service cannot slip in under the default brand");
});

test("machine4me can store laser, cnc, pcb, design and consult requests", async () => {
  const db = await before();
  await db.exec(sql("021_machine4_brand.sql"));
  for (const s of ["laser", "cnc", "pcb", "design", "consult"]) await insert(db, `M4-${s}`, s, "machine4me");
  const rows = (await db.query("SELECT service, brand FROM service_requests ORDER BY id")).rows;
  assert.equal(rows.length, 5);
  assert.ok(rows.every(r => r.brand === "machine4me"));
});

test("brands cannot cross: no print or repair under machine4me, no laser under 3dprint4me, no unknown brand or service", async () => {
  const db = await before();
  await db.exec(sql("021_machine4_brand.sql"));
  await rejects(insert(db, "x1", "print", "machine4me"), "print is not a machine4 service");
  await rejects(insert(db, "x2", "repair", "machine4me"), "repair is not a machine4 service");
  await rejects(insert(db, "x3", "laser", "3dprint4me"), "laser is not a 3dprint4me service");
  await rejects(insert(db, "x4", "pcb", "3dprint4me"));
  await rejects(insert(db, "x5", "print", "other-brand"), "unknown brand");
  await rejects(insert(db, "x6", "plasma", "machine4me"), "unknown service");
});

test("re-running the migration is harmless and keeps data", async () => {
  const db = await before();
  await db.exec(sql("021_machine4_brand.sql"));
  await insert(db, "M4-1", "laser", "machine4me");
  await db.exec(sql("021_machine4_brand.sql"));
  assert.equal((await db.query("SELECT count(*)::int AS n FROM service_requests")).rows[0].n, 1);
});

test("the documented rollback restores the original constraints while no machine4 rows exist", async () => {
  const db = await before();
  await db.exec(sql("021_machine4_brand.sql"));
  await db.exec(`
    DROP INDEX IF EXISTS service_requests_brand_idx;
    ALTER TABLE service_requests DROP CONSTRAINT service_requests_brand_service_check;
    ALTER TABLE service_requests DROP CONSTRAINT service_requests_service_check;
    ALTER TABLE service_requests DROP CONSTRAINT service_requests_brand_check;
    ALTER TABLE service_requests DROP COLUMN brand;
    ALTER TABLE service_requests ADD CONSTRAINT service_requests_service_check CHECK (service IN ('print','design','repair','consult'));
  `);
  await insert(db, "3DP-1", "print");
  await rejects(insert(db, "3DP-2", "laser"), "back to the original four services");
});

test("an index serves brand-filtered inbox queries", async () => {
  const db = await before();
  await db.exec(sql("021_machine4_brand.sql"));
  const idx = (await db.query("SELECT indexname FROM pg_indexes WHERE tablename = 'service_requests'")).rows.map(r => r.indexname);
  assert.ok(idx.includes("service_requests_brand_idx"));
});

test("021 applies on top of the full migration history, not just 001 (008 needs native roles and is skipped)", async () => {
  const { readdirSync } = await import("node:fs");
  const dir = new URL("../../neon/migrations/", import.meta.url);
  const db = new PGlite();
  const skipped = [];
  for (const f of readdirSync(dir).filter(n => n.endsWith(".sql") && !n.startsWith("021")).sort()) {
    try { await db.exec(sql(f)); } catch (e) { skipped.push(f); assert.match(String(e.message), /role .* does not exist/, `${f} may only fail for a missing native role`); }
  }
  assert.deepEqual(skipped, ["008_platform.sql"]);
  await insert(db, "3DP-OLD-ROW", "print");
  await db.exec(sql("021_machine4_brand.sql"));
  assert.deepEqual((await db.query("SELECT id, brand FROM service_requests")).rows, [{ id: "3DP-OLD-ROW", brand: "3dprint4me" }]);
  const fks = (await db.query("SELECT count(*)::int AS n FROM pg_constraint WHERE confrelid = 'service_requests'::regclass")).rows[0].n;
  assert.ok(fks >= 8, "foreign keys into service_requests survive");
  await insert(db, "M4-X", "laser", "machine4me");
});
