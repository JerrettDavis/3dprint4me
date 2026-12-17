-- Independent Home Assistant delivery state; browser-push state is never claimed or modified.
CREATE TABLE IF NOT EXISTS dispatcher_settings (
  channel text PRIMARY KEY CHECK (channel = 'home_assistant'),
  since timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS dispatcher_deliveries (
  outbox_id bigint NOT NULL REFERENCES notification_outbox(id) ON DELETE RESTRICT,
  channel text NOT NULL CHECK (channel = 'home_assistant'),
  state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending', 'leased', 'delivered')),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  available_at timestamptz NOT NULL DEFAULT now(),
  lease_token text,
  lease_until timestamptz,
  delivered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (outbox_id, channel),
  CHECK ((lease_token IS NULL) = (lease_until IS NULL)),
  CHECK ((state = 'leased') = (lease_token IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS dispatcher_pending_idx ON dispatcher_deliveries (available_at, outbox_id) WHERE state = 'pending';
CREATE INDEX IF NOT EXISTS dispatcher_leased_idx ON dispatcher_deliveries (lease_until, outbox_id) WHERE state = 'leased';
CREATE INDEX IF NOT EXISTS dispatcher_source_idx ON notification_outbox (created_at, id) WHERE kind = 'new_work';
ALTER TABLE dispatcher_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE dispatcher_deliveries NO FORCE ROW LEVEL SECURITY;
ALTER TABLE dispatcher_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE dispatcher_settings NO FORCE ROW LEVEL SECURITY;
REVOKE ALL ON dispatcher_deliveries, dispatcher_settings FROM PUBLIC;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'platform_backend') THEN
    GRANT SELECT, INSERT, UPDATE ON dispatcher_deliveries TO platform_backend;
    GRANT SELECT, INSERT ON dispatcher_settings TO platform_backend;
    DROP POLICY IF EXISTS platform_backend_access ON dispatcher_deliveries;
    CREATE POLICY platform_backend_access ON dispatcher_deliveries TO platform_backend USING (true) WITH CHECK (true);
    DROP POLICY IF EXISTS platform_backend_access ON dispatcher_settings;
    CREATE POLICY platform_backend_access ON dispatcher_settings TO platform_backend USING (true) WITH CHECK (true);
  END IF;
END $$;
