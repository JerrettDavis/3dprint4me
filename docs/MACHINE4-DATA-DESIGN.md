# machine4 data design (design only, no migration yet)

Status: proposal for owner review. Nothing here has been applied. Database changes are production changes and need the owner's go-ahead, plus the decision on whether machine4 shares the 3dprint4me Neon/Supabase project.

## What blocks a machine4 request today

Found by reading `neon/migrations/001_service_requests.sql` (the Supabase migration mirrors it):

1. `service_requests.service` has `CHECK (service IN ('print','design','repair','consult'))`. A `laser`, `cnc` or `pcb` request is accepted by `lib/validation.js` on a machine4 deployment but would be **rejected by the database**.
2. `service_requests.status` allows `draft, submitted, quoted, approved, in_progress, completed, declined, cancelled`. The machine4 workflow in `machine4/data/workflow.json` has more states (`reviewing`, `scheduled`, `inspecting`, `ready`, `delivered`). They need to be mapped or the enum widened.
3. Request IDs use the `3DP-` prefix (`validateRequestId`, `/^(3DP|LOCAL)-.../`). machine4 requests need their own prefix (proposed `M4-`).
4. `work_queue` and related tables reference `service_requests(id)` with `ON DELETE RESTRICT`, so any widening must keep the key stable.

## Proposed change (one forward migration, reversible)

```sql
-- 1. Brand dimension. Existing rows are all 3dprint4me.
ALTER TABLE service_requests ADD COLUMN IF NOT EXISTS brand text NOT NULL DEFAULT '3dprint4me'
  CHECK (brand IN ('3dprint4me','machine4me'));
CREATE INDEX IF NOT EXISTS service_requests_brand_idx ON service_requests (brand, created_at DESC);

-- 2. Widen the service check, keeping the old values valid.
ALTER TABLE service_requests DROP CONSTRAINT IF EXISTS service_requests_service_check;
ALTER TABLE service_requests ADD CONSTRAINT service_requests_service_check
  CHECK (service IN ('print','design','repair','consult','laser','cnc','pcb'));

-- 3. Keep brand and service consistent (a print request cannot be a machine4 request).
ALTER TABLE service_requests ADD CONSTRAINT service_requests_brand_service_check
  CHECK ((brand = '3dprint4me' AND service IN ('print','design','repair','consult'))
      OR (brand = 'machine4me'  AND service IN ('laser','cnc','pcb','design','consult')));
```

Status: keep the existing eight values as the stored state and store the finer machine4 stage in `payload` (for example `payload.stage`), so no status migration is needed. The workflow in `workflow.json` maps as: `received, reviewing → submitted`, `quoted → quoted`, `approved, scheduled → approved`, `in-production, inspecting → in_progress`, `ready, delivered → completed`, `declined`, `cancelled` unchanged.

Rollback: drop the two new constraints and the column, then restore the original four-value check. Safe while no `machine4me` rows exist.

## Operator inbox

- The inbox lists both brands by default and filters on `brand`.
- Each row shows a brand badge.
- Operator-only views show machine, material, and the file list. Customer SVG uploads are treated as untrusted and are never rendered inline in the operator view (sanitise or show as download only).
- Operator access is unchanged: the same approved operators see both brands.

## Open decisions (owner)

- Shared Neon/Supabase project and storage bucket (recommended: shared, using the `brand` column) versus a separate project per brand.
- Whether Stripe and Resend are shared. A shared Resend sender needs the `machine4.me` domain verified.
- The 12-function Vercel limit (`api/` is full). See `docs/MACHINE4-EXPANSION.md` for the options.
