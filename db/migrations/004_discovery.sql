-- Up Migration
CREATE TABLE discovery_runs (
  key_digest sha256_digest PRIMARY KEY,
  owner uuid NOT NULL,
  expires_at timestamptz NOT NULL
);

CREATE TABLE discovery_attempts (
  id uuid PRIMARY KEY,
  key_digest sha256_digest NOT NULL,
  step text NOT NULL CHECK (step IN ('embedding', 'generation')),
  model text NOT NULL,
  pricing_version text NOT NULL,
  reserved_nanos bigint NOT NULL CHECK (reserved_nanos > 0),
  settled_nanos bigint CHECK (settled_nanos >= 0),
  usage jsonb,
  provider_id text,
  started_at timestamptz NOT NULL DEFAULT now(),
  settled_at timestamptz,
  CHECK ((settled_nanos IS NULL) = (settled_at IS NULL))
);

CREATE UNIQUE INDEX discovery_pending_step_idx
  ON discovery_attempts (key_digest, step) WHERE settled_at IS NULL;

CREATE TABLE discovery_cache (
  key_digest sha256_digest PRIMARY KEY,
  release_id text NOT NULL REFERENCES collection_releases (id),
  payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);

CREATE INDEX discovery_cache_expiry_idx ON discovery_cache (expires_at);

-- Local setup provisions this role. Catalog writes still use the migrator.
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'museumlens_reader') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON discovery_runs, discovery_cache TO museumlens_reader;
    GRANT SELECT, INSERT, UPDATE ON discovery_attempts TO museumlens_reader;
  END IF;
END $$;
