-- Up Migration
CREATE EXTENSION IF NOT EXISTS vector;

CREATE DOMAIN sha256_digest AS text CHECK (VALUE ~ '^[0-9a-f]{64}$');
CREATE DOMAIN catalog_locale AS text CHECK (VALUE IN ('en', 'it', 'pt-br'));

CREATE TABLE institutions (
  id text PRIMARY KEY,
  code text NOT NULL UNIQUE,
  official_name text NOT NULL,
  parent_id text REFERENCES institutions (id),
  url text NOT NULL
);

CREATE TABLE records (
  id text PRIMARY KEY CHECK (position(':' IN id) > 1),
  institution_id text NOT NULL REFERENCES institutions (id),
  source_record_id text NOT NULL,
  inventory_id text,
  persistent_url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (institution_id, source_record_id)
);

CREATE TABLE source_revisions (
  id text PRIMARY KEY,
  record_id text NOT NULL REFERENCES records (id),
  revision_hash sha256_digest NOT NULL,
  original_language text NOT NULL CHECK (original_language IN ('en', 'de')),
  raw_locator text NOT NULL,
  source_snapshot text NOT NULL,
  original_text text NOT NULL,
  original_fields jsonb NOT NULL,
  citation_url text NOT NULL,
  credit text,
  license_code text NOT NULL,
  license_url text NOT NULL,
  transformations jsonb NOT NULL DEFAULT '[]',
  text_sha256 sha256_digest,
  embedding_text_version text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((text_sha256 IS NULL) = (embedding_text_version IS NULL)),
  UNIQUE (record_id, revision_hash),
  UNIQUE (record_id, id)
);

CREATE TABLE collection_releases (
  id text PRIMARY KEY,
  manifest_hash sha256_digest NOT NULL UNIQUE,
  source_snapshots jsonb NOT NULL,
  rules_version text NOT NULL,
  projection_version text NOT NULL,
  embedding_environment jsonb,
  state text NOT NULL CHECK (state IN ('staging', 'validated', 'published', 'revoked')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, state)
);

CREATE TABLE active_release (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  release_id text NOT NULL,
  release_state text NOT NULL DEFAULT 'published' CHECK (release_state = 'published'),
  FOREIGN KEY (release_id, release_state) REFERENCES collection_releases (id, state)
);

CREATE TABLE categories (
  id text PRIMARY KEY
);

CREATE TABLE category_translations (
  category_id text NOT NULL REFERENCES categories (id),
  locale catalog_locale NOT NULL,
  name text NOT NULL,
  PRIMARY KEY (category_id, locale)
);

CREATE TABLE release_entries (
  release_id text NOT NULL REFERENCES collection_releases (id),
  record_id text NOT NULL,
  source_revision_id text NOT NULL,
  role text NOT NULL CHECK (role IN ('visual', 'evidence_only')),
  source_type text,
  nature text,
  series text,
  period_start_year integer,
  period_end_year integer,
  period_role text,
  primary_category_id text,
  PRIMARY KEY (release_id, record_id),
  FOREIGN KEY (record_id, source_revision_id) REFERENCES source_revisions (record_id, id),
  CHECK (num_nonnulls(period_start_year, period_end_year, period_role) IN (0, 3)),
  CHECK (period_start_year <= period_end_year)
);

CREATE INDEX release_entries_role_idx ON release_entries (release_id, role, record_id);
CREATE INDEX release_entries_revision_idx ON release_entries (record_id, source_revision_id);

CREATE TABLE entry_categories (
  release_id text NOT NULL,
  record_id text NOT NULL,
  category_id text NOT NULL REFERENCES categories (id),
  PRIMARY KEY (release_id, record_id, category_id),
  FOREIGN KEY (release_id, record_id) REFERENCES release_entries (release_id, record_id)
);

CREATE INDEX entry_categories_category_idx ON entry_categories (category_id);

ALTER TABLE release_entries
  ADD CONSTRAINT release_entries_primary_category_fk
  FOREIGN KEY (release_id, record_id, primary_category_id)
  REFERENCES entry_categories (release_id, record_id, category_id)
  DEFERRABLE INITIALLY DEFERRED;

CREATE TABLE presentations (
  release_id text NOT NULL,
  record_id text NOT NULL,
  locale catalog_locale NOT NULL,
  title text NOT NULL,
  summary text NOT NULL,
  historical_context text,
  technical_fields jsonb,
  field_provenance jsonb NOT NULL,
  translation_version text,
  adaptation_license text NOT NULL,
  PRIMARY KEY (release_id, record_id, locale),
  FOREIGN KEY (release_id, record_id) REFERENCES release_entries (release_id, record_id)
);

CREATE TABLE record_terms (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  release_id text NOT NULL,
  record_id text NOT NULL,
  term_type text NOT NULL CHECK (term_type IN ('identifier', 'title', 'model', 'alias')),
  locale catalog_locale,
  literal text NOT NULL,
  normalized_term text NOT NULL,
  UNIQUE NULLS NOT DISTINCT (release_id, record_id, term_type, locale, normalized_term),
  FOREIGN KEY (release_id, record_id) REFERENCES release_entries (release_id, record_id)
);

CREATE INDEX record_terms_lookup_idx ON record_terms (release_id, normalized_term, term_type);
