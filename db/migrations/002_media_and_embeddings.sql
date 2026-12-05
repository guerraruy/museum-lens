-- Up Migration
CREATE TABLE media_assets (
  id text PRIMARY KEY CHECK (position(':' IN id) > 1),
  source_version text,
  checksum sha256_digest,
  original_url text NOT NULL,
  institution_id text NOT NULL REFERENCES institutions (id),
  credit text NOT NULL,
  license_code text NOT NULL,
  license_url text NOT NULL,
  license_evidence jsonb NOT NULL,
  kind text NOT NULL CHECK (kind IN ('image', 'external_3d')),
  width integer CHECK (width > 0),
  height integer CHECK (height > 0),
  transformations jsonb NOT NULL DEFAULT '[]',
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(source_version, checksum) > 0),
  CHECK ((width IS NULL) = (height IS NULL))
);

CREATE TABLE media_variants (
  asset_id text NOT NULL REFERENCES media_assets (id),
  variant text NOT NULL,
  public_key text NOT NULL UNIQUE,
  byte_size integer NOT NULL CHECK (byte_size > 0),
  width integer NOT NULL CHECK (width > 0),
  height integer NOT NULL CHECK (height > 0),
  format text NOT NULL,
  PRIMARY KEY (asset_id, variant)
);

CREATE TABLE entry_media (
  release_id text NOT NULL,
  record_id text NOT NULL,
  asset_id text NOT NULL REFERENCES media_assets (id),
  position integer NOT NULL CHECK (position > 0),
  is_cover boolean NOT NULL DEFAULT false,
  PRIMARY KEY (release_id, record_id, asset_id),
  UNIQUE (release_id, record_id, position),
  FOREIGN KEY (release_id, record_id) REFERENCES release_entries (release_id, record_id)
);

CREATE INDEX entry_media_asset_idx ON entry_media (asset_id);
CREATE UNIQUE INDEX entry_media_one_cover_idx ON entry_media (release_id, record_id) WHERE is_cover;

CREATE TABLE media_alts (
  release_id text NOT NULL,
  record_id text NOT NULL,
  asset_id text NOT NULL,
  locale catalog_locale NOT NULL,
  alt_text text NOT NULL,
  PRIMARY KEY (release_id, record_id, asset_id, locale),
  FOREIGN KEY (release_id, record_id, asset_id)
    REFERENCES entry_media (release_id, record_id, asset_id)
);

CREATE TABLE embeddings (
  model text NOT NULL,
  dimensions integer NOT NULL CHECK (dimensions = 1536),
  text_sha256 sha256_digest NOT NULL,
  embedding vector(1536) NOT NULL CHECK (vector_norm(embedding) > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (model, dimensions, text_sha256)
);
