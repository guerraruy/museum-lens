-- Up Migration
ALTER TABLE release_entries
  ADD COLUMN feature_rank integer CONSTRAINT release_entries_feature_rank_check CHECK (feature_rank IS NULL OR (feature_rank > 0 AND role = 'visual'));

CREATE UNIQUE INDEX release_entries_feature_rank_idx
  ON release_entries (release_id, feature_rank) WHERE feature_rank IS NOT NULL;
