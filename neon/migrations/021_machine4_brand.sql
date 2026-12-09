-- machine4.me shares this database with 3dprint4.me, told apart by a brand column.
--
-- Backward compatible "expand" step: existing rows and existing application code keep working.
--   * brand defaults to '3dprint4me', so inserts that do not name it are unchanged.
--   * the service check is widened, never narrowed, and a brand/service pairing check keeps a
--     3dprint4me row from being a laser request and a machine4me row from being a print request.
-- Safe to re-run. To undo (only while no machine4me rows exist), see docs/MACHINE4-DATA-DESIGN.md.

ALTER TABLE service_requests ADD COLUMN IF NOT EXISTS brand text NOT NULL DEFAULT '3dprint4me';

ALTER TABLE service_requests DROP CONSTRAINT IF EXISTS service_requests_brand_check;
ALTER TABLE service_requests ADD CONSTRAINT service_requests_brand_check
  CHECK (brand IN ('3dprint4me', 'machine4me'));

ALTER TABLE service_requests DROP CONSTRAINT IF EXISTS service_requests_service_check;
ALTER TABLE service_requests ADD CONSTRAINT service_requests_service_check
  CHECK (service IN ('print', 'design', 'repair', 'consult', 'laser', 'cnc', 'pcb'));

ALTER TABLE service_requests DROP CONSTRAINT IF EXISTS service_requests_brand_service_check;
ALTER TABLE service_requests ADD CONSTRAINT service_requests_brand_service_check
  CHECK (
    (brand = '3dprint4me' AND service IN ('print', 'design', 'repair', 'consult'))
    OR (brand = 'machine4me' AND service IN ('laser', 'cnc', 'pcb', 'design', 'consult'))
  );

CREATE INDEX IF NOT EXISTS service_requests_brand_idx ON service_requests (brand, created_at DESC);
