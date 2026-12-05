-- One CC0 object from research/smithsonian/curated-objects.json.
-- The local WebP variants and presentations come from the approved prototype.
BEGIN;

INSERT INTO institutions (id, code, official_name, parent_id, url) VALUES
  ('smithsonian', 'SI', 'Smithsonian Institution', NULL, 'https://www.si.edu/'),
  ('smithsonian:nasm', 'NASM', 'National Air and Space Museum', 'smithsonian', 'https://airandspace.si.edu/')
ON CONFLICT DO NOTHING;

INSERT INTO records (id, institution_id, source_record_id, inventory_id, persistent_url)
VALUES ('smithsonian:nasm_A19830233000', 'smithsonian:nasm', 'nasm_A19830233000', 'A19830233000', 'https://n2t.net/ark:/65665/nv934b60e0f-1aa6-4246-96ac-cec566f3a069')
ON CONFLICT DO NOTHING;

INSERT INTO source_revisions (
  id, record_id, revision_hash, original_language, raw_locator, source_snapshot,
  original_text, original_fields, citation_url, credit, license_code, license_url
)
VALUES (
  'smithsonian:nasm_A19830233000:m0', 'smithsonian:nasm_A19830233000', '1820bb09780a928278cc702a4476b909a644857bd7b45d1f6e625a44a931b29e', 'en',
  'https://smithsonian-open-access.s3.us-west-2.amazonaws.com/metadata/edan/nasm/ad.txt#byte=0', 'smithsonian-curated-2026-12-04',
  'This a 1:5 scale model of the support systems module of the Hubble Space Telescope. It was fabricated by the Lockheed Missile and Space Company, the contractor responsible for building the flight spacecraft. The model depicts the exterior shell of the spacecraft as well as the exterior assemblies required for its operation. Prominent features on the model include the light shield/aperture door and the two wing-like solar arrays which flank the main tubular assembly. This is one of four scale models of the HST in the NASM collection (see also Catalogue #s 19810041000, 19830232000,). The model was donated to NASM by the Lockheed Company in August 1983.',
  '{"title":"Model, 1:5, Hubble Space Telescope","type":"MODELS-Uncrewed Spacecraft & Parts"}',
  'https://n2t.net/ark:/65665/nv934b60e0f-1aa6-4246-96ac-cec566f3a069', 'Gift of Lockheed Missiles and Space Company', 'CC0', 'https://creativecommons.org/publicdomain/zero/1.0/'
)
ON CONFLICT DO NOTHING;

INSERT INTO collection_releases (id, manifest_hash, source_snapshots, rules_version, projection_version, state)
VALUES ('m0-hubble', 'e7ebb4da6c26fc750638a71c9fe3d29a2a99c78084d87d708bc65b3378ddc2b8',
  '["smithsonian-curated-2026-12-04"]', 'm0-fixture', 'approved-prototype', 'published')
ON CONFLICT DO NOTHING;

INSERT INTO categories (id) VALUES ('space') ON CONFLICT DO NOTHING;

INSERT INTO category_translations (category_id, locale, name) VALUES
  ('space', 'en', 'Astronomy & space exploration'),
  ('space', 'it', 'Astronomia ed esplorazione spaziale'),
  ('space', 'pt-br', 'Astronomia e exploração espacial')
ON CONFLICT DO NOTHING;

INSERT INTO release_entries (
  release_id, record_id, source_revision_id, role, source_type, nature,
  period_start_year, period_end_year, period_role, primary_category_id
)
VALUES (
  'm0-hubble', 'smithsonian:nasm_A19830233000', 'smithsonian:nasm_A19830233000:m0', 'visual',
  'MODELS-Uncrewed Spacecraft & Parts', 'model', 1983, 1983, 'donation', 'space'
)
ON CONFLICT DO NOTHING;

INSERT INTO entry_categories (release_id, record_id, category_id)
VALUES ('m0-hubble', 'smithsonian:nasm_A19830233000', 'space') ON CONFLICT DO NOTHING;

INSERT INTO presentations (
  release_id, record_id, locale, title, summary, field_provenance, translation_version, adaptation_license
) VALUES
  ('m0-hubble', 'smithsonian:nasm_A19830233000', 'en', 'Hubble Space Telescope model', 'A 1:5 model of Hubble’s support systems module, made by the contractor that built the flight spacecraft.', '{"title":"catalog title","summary":"source description"}', 'approved-prototype', 'CC0'),
  ('m0-hubble', 'smithsonian:nasm_A19830233000', 'it', 'Modello del telescopio spaziale Hubble', 'Modello in scala 1:5 del modulo di supporto di Hubble, realizzato dall’impresa che costruì il telescopio di volo.', '{"title":"catalog title","summary":"source description"}', 'approved-prototype', 'CC0'),
  ('m0-hubble', 'smithsonian:nasm_A19830233000', 'pt-br', 'Modelo do Telescópio Espacial Hubble', 'Modelo em escala 1:5 do módulo de suporte do Hubble, construído pela contratada responsável pelo telescópio de voo.', '{"title":"catalog title","summary":"source description"}', 'approved-prototype', 'CC0')
ON CONFLICT DO NOTHING;

INSERT INTO record_terms (release_id, record_id, term_type, literal, normalized_term)
VALUES ('m0-hubble', 'smithsonian:nasm_A19830233000', 'identifier', 'A19830233000', 'a19830233000')
ON CONFLICT DO NOTHING;

INSERT INTO media_assets (
  id, checksum, original_url, institution_id, credit, license_code,
  license_url, license_evidence, kind, width, height, transformations
)
VALUES (
  'smithsonian:media:NASM-A19830233000-NASM2018-10111-000001', 'cf42b2ae72f34ae07a689b10d1ee3e3d5d1e954549d4a791c75d1b5960e13c86',
  'https://ids.si.edu/ids/deliveryService?id=NASM-A19830233000-NASM2018-10111-000001', 'smithsonian:nasm',
  'Smithsonian National Air and Space Museum', 'CC0', 'https://creativecommons.org/publicdomain/zero/1.0/',
  '{"field":"content.descriptiveNonRepeating.online_media.media[].usage.access","value":"CC0"}',
  'image', 1567, 1600, '["Resized","Converted to WebP"]'
)
ON CONFLICT DO NOTHING;

INSERT INTO media_variants (asset_id, variant, public_key, byte_size, width, height, format) VALUES
  ('smithsonian:media:NASM-A19830233000-NASM2018-10111-000001', 'compact', 'photos/nasm_A19830233000.webp', 58594, 627, 640, 'webp'),
  ('smithsonian:media:NASM-A19830233000-NASM2018-10111-000001', 'large', 'photos/nasm_A19830233000-large.webp', 457654, 1567, 1600, 'webp')
ON CONFLICT DO NOTHING;

INSERT INTO entry_media (release_id, record_id, asset_id, position, is_cover)
VALUES ('m0-hubble', 'smithsonian:nasm_A19830233000', 'smithsonian:media:NASM-A19830233000-NASM2018-10111-000001', 1, true)
ON CONFLICT DO NOTHING;

INSERT INTO media_alts (release_id, record_id, asset_id, locale, alt_text) VALUES
  ('m0-hubble', 'smithsonian:nasm_A19830233000', 'smithsonian:media:NASM-A19830233000-NASM2018-10111-000001', 'en', 'Tilted Hubble model with two rectangular solar arrays on a dark background.'),
  ('m0-hubble', 'smithsonian:nasm_A19830233000', 'smithsonian:media:NASM-A19830233000-NASM2018-10111-000001', 'it', 'Modello di Hubble inclinato con due pannelli solari rettangolari su fondo scuro.'),
  ('m0-hubble', 'smithsonian:nasm_A19830233000', 'smithsonian:media:NASM-A19830233000-NASM2018-10111-000001', 'pt-br', 'Modelo do Hubble inclinado, com dois painéis solares retangulares sobre fundo escuro.')
ON CONFLICT DO NOTHING;

INSERT INTO active_release (release_id) VALUES ('m0-hubble') ON CONFLICT DO NOTHING;

COMMIT;
