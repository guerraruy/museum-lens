-- Up Migration
ALTER TABLE discovery_cache ADD COLUMN visit_digest sha256_digest;
ALTER TABLE discovery_cache ADD COLUMN locale text CHECK (locale IN ('en', 'it', 'pt-br'));
ALTER TABLE discovery_cache ADD CHECK ((visit_digest IS NULL) = (locale IS NULL));

CREATE UNIQUE INDEX discovery_cache_visit_locale_idx
  ON discovery_cache (visit_digest, locale) WHERE visit_digest IS NOT NULL;
