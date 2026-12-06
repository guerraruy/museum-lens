-- Up Migration
ALTER TABLE discovery_runs
  ADD COLUMN scope text NOT NULL DEFAULT 'development',
  ADD COLUMN visitor_digest sha256_digest,
  ADD COLUMN admitted_day date,
  ADD COLUMN held_nanos bigint NOT NULL DEFAULT 0 CHECK (held_nanos >= 0),
  DROP CONSTRAINT discovery_runs_pkey,
  ADD PRIMARY KEY (scope, key_digest);

ALTER TABLE discovery_attempts
  ADD COLUMN scope text NOT NULL DEFAULT 'development',
  ADD COLUMN operation_id uuid,
  ADD COLUMN provider_request_id text,
  ADD COLUMN reconciliation_note text,
  ADD COLUMN reviewed_at timestamptz;
DROP INDEX discovery_pending_step_idx;
CREATE UNIQUE INDEX discovery_pending_step_idx
  ON discovery_attempts (scope, key_digest, step) WHERE settled_at IS NULL;
CREATE UNIQUE INDEX discovery_operation_step_idx
  ON discovery_attempts (scope, operation_id, step) WHERE operation_id IS NOT NULL;
CREATE INDEX discovery_attempt_window_idx ON discovery_attempts (scope, started_at);
CREATE INDEX discovery_attempt_discrepancy_idx ON discovery_attempts (scope)
  WHERE settled_nanos > reserved_nanos AND reviewed_at IS NULL;
CREATE INDEX discovery_run_expiry_idx ON discovery_runs (expires_at);

CREATE TABLE discovery_controls (
  scope text PRIMARY KEY CHECK (scope IN ('development', 'production', 'test')),
  enabled boolean NOT NULL DEFAULT false,
  daily_nanos bigint NOT NULL DEFAULT 500000000 CHECK (daily_nanos > 0),
  monthly_nanos bigint NOT NULL DEFAULT 5000000000 CHECK (monthly_nanos >= daily_nanos),
  discoveries integer NOT NULL DEFAULT 10 CHECK (discoveries > 0),
  exhibitions integer NOT NULL DEFAULT 3 CHECK (exhibitions > 0),
  concurrent integer NOT NULL DEFAULT 2 CHECK (concurrent > 0)
);
INSERT INTO discovery_controls (scope, enabled) VALUES ('development', true), ('production', false);

CREATE TABLE discovery_allowances (
  scope text NOT NULL REFERENCES discovery_controls (scope),
  visitor_digest sha256_digest NOT NULL,
  day date NOT NULL,
  kind text NOT NULL CHECK (kind IN ('discovery', 'exhibition')),
  used integer NOT NULL CHECK (used > 0),
  PRIMARY KEY (scope, visitor_digest, day, kind)
);
CREATE INDEX discovery_allowance_expiry_idx ON discovery_allowances (day);

CREATE TABLE discovery_warnings (
  scope text NOT NULL REFERENCES discovery_controls (scope),
  month date NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  settled_nanos bigint NOT NULL,
  limit_nanos bigint NOT NULL,
  PRIMARY KEY (scope, month)
);

CREATE TABLE museum_request_limits (
  bucket_digest sha256_digest NOT NULL,
  minute timestamptz NOT NULL,
  requests integer NOT NULL CHECK (requests > 0),
  PRIMARY KEY (bucket_digest, minute)
);
CREATE INDEX museum_request_limit_expiry_idx ON museum_request_limits (minute);

DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'museumlens_reader') THEN
    GRANT SELECT ON discovery_controls TO museumlens_reader;
    GRANT SELECT, INSERT, UPDATE, DELETE ON discovery_allowances, museum_request_limits TO museumlens_reader;
    GRANT SELECT, INSERT ON discovery_warnings TO museumlens_reader;
  END IF;
END $$;
