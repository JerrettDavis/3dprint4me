# Runbook: apply migration 021 (machine4 brand column) to production

**Status: written, not executed.** Production's database is the native PostgreSQL on the platform host (no published port, reached through the signed HTTPS proxy). Neon is a fenced historical archive: **do not run this against the Neon URL in `.env.production.local`.** This runbook has to be run on the host by someone with host access.

Migration: `neon/migrations/021_machine4_brand.sql`. Design: `docs/MACHINE4-DATA-DESIGN.md`.

## What it changes, and the evidence

- Adds `service_requests.brand` (default `'3dprint4me'`), widens the service check, adds a brand/service pairing check and one index. Every existing row becomes `3dprint4me`.
- Tested on a real Postgres engine: on top of migration 001 alone, **and on top of the full history 001-020** (008 skipped because it needs the native roles). Existing rows unchanged, the 8 foreign keys into `service_requests` intact, old-style inserts still work, machine4 services accepted, cross-brand and unknown values rejected, re-run harmless, rollback restores the original constraint.
- Nothing else in the schema depends on the `service` column or its constraint (later migrations only reference `service_requests(id)`).
- Privileges: migration 008 grants the runtime role `SELECT, INSERT, UPDATE, DELETE ON ALL TABLES`, which covers a new column. The migration needs the **table owner** role (`platform_owner`); the runtime role has no DDL by design.
- The table is small (a few requests), so the brief lock is not a concern.

## Before you start

1. The PR that adds 021 (#117) and the request-ID PR (#118) are merged, and the running API is the deployed `main`. The migration is **backward compatible**: the currently deployed API keeps working before and after it, so it does not need to be applied during a deploy.
2. Pick a quiet moment. Nothing needs downtime.
3. Confirm you are on the native host and know the container and database names (the release scripts use `docker ps` to find the database container and a `platform` database; confirm yours rather than assuming).

## 1. Fresh verified backup

Take a fresh complete checkpoint with the repo's backup tooling (`deploy/platform/backup-controller.py`, procedure in `docs/PLATFORM-RECOVERY.md`) and confirm the signed backup heartbeat and the readback succeeded. Do not continue on a failed or stale backup. The partner release flow requires a checkpoint no older than 30 minutes; use the same bar.

## 2. Rehearse on a scratch database

The guarded release scripts already apply every file in `neon/migrations/` to a throwaway database before a rollout (`partner-release-host.py` creates `platform_partner_rehearsal_<id>` as `platform_owner`, applies all migrations, then drops it). To rehearse by hand, create a scratch database owned by `platform_owner`, restore or copy the current schema into it, and run the same wrapper used below. Confirm it succeeds, then drop it.

## 3. Apply

Run as `platform_owner` against the live `platform` database, in one transaction with the same lock timeout the release scripts use:

```sql
BEGIN;
SET LOCAL lock_timeout = '5s';
\i neon/migrations/021_machine4_brand.sql
COMMIT;
```

For example, from the host (names are the repo's conventions; confirm them first):

```
docker exec -i <postgres-container> psql -X -v ON_ERROR_STOP=1 -U platform_owner -d <live-database> < <(echo "BEGIN; SET LOCAL lock_timeout='5s';"; cat neon/migrations/021_machine4_brand.sql; echo "COMMIT;")
```

If the lock times out, nothing is applied; retry later. Never run it as the runtime role.

## 4. Verify

```sql
SELECT brand, service, count(*) FROM service_requests GROUP BY 1, 2 ORDER BY 1, 2;
-- every existing row is brand '3dprint4me'; counts match what you had before
SELECT conname FROM pg_constraint WHERE conrelid = 'service_requests'::regclass AND contype = 'c' ORDER BY 1;
-- expect: ..._brand_check, ..._brand_service_check, ..._service_check, ..._status_check
SELECT indexname FROM pg_indexes WHERE tablename = 'service_requests' AND indexname = 'service_requests_brand_idx';
```

Then confirm the live system is unaffected: `https://3dprint4.me/api/health` reports PostgreSQL healthy, and submit nothing new unless you want to; a real request should still receive a `3DP-` id and store as brand `3dprint4me`.

## 5. Roll back (only while no `machine4me` rows exist)

```sql
BEGIN;
SET LOCAL lock_timeout = '5s';
DROP INDEX IF EXISTS service_requests_brand_idx;
ALTER TABLE service_requests DROP CONSTRAINT service_requests_brand_service_check;
ALTER TABLE service_requests DROP CONSTRAINT service_requests_service_check;
ALTER TABLE service_requests DROP CONSTRAINT service_requests_brand_check;
ALTER TABLE service_requests DROP COLUMN brand;
ALTER TABLE service_requests ADD CONSTRAINT service_requests_service_check CHECK (service IN ('print','design','repair','consult'));
COMMIT;
```

If machine4me rows already exist, do not roll back: repair forward (the migration only widens), per the repo's usual rule.

## After it is applied

Tell the assistant. The next steps are code, not database: the write path that sets `brand` from the deployed brand, the operator inbox filter and badge (customer SVGs are never rendered inline), then the machine4 intake page. None of these should ship before this migration is live.

## After the migration: turn on the brand write

`lib/neon.js` writes the `brand` column on new requests only when `SERVICE_REQUESTS_BRAND_COLUMN=1` is set on the deployment. Leave it unset until migration 021 has been applied and verified; with it unset, inserts omit the column (the default `'3dprint4me'` applies), so deploying the code first is safe. Set it to `1` on the machine4 deployment as soon as the migration is verified, and do not let machine4 accept requests before that. The 3dprint4me deployment can set it too (it then writes `'3dprint4me'` explicitly). This covers the project-request path (`createRequestRecord`); the quick-inquiry hand-off insert (`insertProject` in `lib/inquiry-workflow/repository.js`) uses the same flag.
