import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { Client } from "pg";
import { readDatabaseUrl } from "../src/config/database-url.ts";

const candidatePath = new URL("../../scripts/collection/.cache/candidate.json", import.meta.url);
const publicRoot = new URL("../public/", import.meta.url);
const locales = ["en", "it", "pt-br"];
const licenses = {
  CC0: "https://creativecommons.org/publicdomain/zero/1.0/",
  "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/",
};
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");

async function insertRows(client, table, rows) {
  // Table names and column names are supplied by the release format.
  assert.match(table, /^[a-z_]+$/);
  for (let offset = 0; offset < rows.length; offset += 200) {
    const batch = rows.slice(offset, offset + 200);
    const columns = [...new Set(batch.flatMap(Object.keys))];
    for (const column of columns) assert.match(column, /^[a-z][a-z_0-9]*$/);
    const values = [];
    const tuples = batch.map((row) => {
      const placeholders = columns.map((column) => {
        if (!Object.hasOwn(row, column)) return "DEFAULT";
        const value = row[column];
        values.push(value !== null && typeof value === "object" ? JSON.stringify(value) : value);
        return `$${values.length}`;
      });
      return `(${placeholders.join(", ")})`;
    });
    await client.query(
      `INSERT INTO ${table} (${columns.join(", ")}) VALUES ${tuples.join(", ")} ON CONFLICT DO NOTHING`,
      values,
    );
  }
}

async function candidate(path) {
  const bytes = await readFile(path ?? candidatePath);
  const manifestHash = hash(bytes);
  const payload = JSON.parse(bytes);
  return { ...payload, id: `local-${manifestHash.slice(0, 16)}`, manifestHash };
}

async function importCandidate(client, release) {
  const existing = await client.query(
    "SELECT manifest_hash, state FROM collection_releases WHERE id = $1", [release.id],
  );
  if (existing.rowCount) {
    assert.equal(existing.rows[0].manifest_hash, release.manifestHash);
    console.log(`Release ${release.id} already exists (${existing.rows[0].state}).`);
    return;
  }
  await insertRows(client, "collection_releases", [{
    id: release.id, manifest_hash: release.manifestHash, source_snapshots: release.snapshots,
    rules_version: release.rules_version, projection_version: release.projection_version,
    embedding_environment: release.embedding, state: "staging",
  }]);
  await insertRows(client, "institutions", release.institutions);
  const categories = Object.entries(release.categories);
  await insertRows(client, "categories", categories.map(([id]) => ({ id })));
  await insertRows(client, "category_translations", categories.flatMap(([id, translations]) =>
    Object.entries(translations).map(([locale, name]) => ({ category_id: id, locale, name })),
  ));
  const { model, dimensions } = release.embedding;
  await insertRows(client, "embeddings", Object.entries(release.vectors).map(([textSha, vector]) =>
    ({ model, dimensions, text_sha256: textSha, embedding: vector }),
  ));
  const records = [];
  const revisions = [];
  const entries = [];
  const entryCategories = [];
  const presentations = [];
  const terms = [];
  const assets = [];
  const variants = [];
  const entryMedia = [];
  const alts = [];
  for (const item of release.records) {
    const link = { release_id: release.id, record_id: item.record.id };
    records.push(item.record);
    revisions.push(item.revision);
    entries.push({ ...item.entry, ...link });
    entryCategories.push(...item.categories.map((category_id) => ({ ...link, category_id })));
    presentations.push(...item.presentations.map((presentation) => ({ ...presentation, ...link })));
    terms.push(...item.terms.map((term) => ({ ...term, ...link })));
    for (const media of item.media) {
      assets.push(media.asset);
      for (const { sha256, ...variant } of media.variants) {
        keyForVariant(variant, sha256);
        variants.push(variant);
      }
      entryMedia.push({ ...media.link, ...link });
      alts.push(...media.alts.map((alt) => ({ ...alt, ...link })));
    }
  }
  for (const [table, rows] of Object.entries({
    records, source_revisions: revisions, release_entries: entries, entry_categories: entryCategories,
    presentations, record_terms: terms, media_assets: assets, media_variants: variants, entry_media: entryMedia, media_alts: alts,
  })) await insertRows(client, table, rows);
  console.log(`Imported ${release.id} as a staging release.`);
}

function keyForVariant(variant, checksum) {
  assert.match(variant.public_key, /^catalog-media\/[a-f0-9]{16}-[a-f0-9]{64}-(large|compact)\.webp$/);
  assert.ok(variant.public_key.includes(`-${checksum}-`));
  return new URL(variant.public_key, publicRoot);
}

async function validateRelease(client, release) {
  const state = await client.query(
    "SELECT state FROM collection_releases WHERE id = $1 AND manifest_hash = $2 FOR UPDATE",
    [release.id, release.manifestHash],
  );
  assert.ok(state.rowCount && state.rows[0].state !== "revoked", "Import a candidate before validating it.");
  const { model, dimensions, dtype, distance, origin } = release.embedding;
  assert.deepEqual([model, dimensions, dtype, distance, origin], ["text-embedding-3-large", 1536, "float32", "cosine", "api"]);
  const { rows } = await client.query(
    `SELECT e.record_id, e.role, e.source_revision_id, e.primary_category_id, r.source_record_id,
            r.institution_id, s.text_sha256, s.original_text, s.raw_locator, s.embedding_text_version,
            v.embedding::text AS vector,
            (SELECT array_agg(category_id ORDER BY category_id) FROM entry_categories c
             WHERE (c.release_id, c.record_id) = (e.release_id, e.record_id)) AS categories,
            (SELECT jsonb_agg(jsonb_strip_nulls(to_jsonb(p) - 'release_id') ORDER BY locale) FROM presentations p
             WHERE (p.release_id, p.record_id) = (e.release_id, e.record_id)) AS presentations,
            (SELECT jsonb_agg(jsonb_build_object(
               'id', m.id, 'url', m.original_url, 'institution', m.institution_id, 'kind', m.kind,
               'license', m.license_code, 'license_url', m.license_url, 'credit', m.credit,
               'evidence', m.license_evidence, 'position', em.position, 'cover', em.is_cover,
               'alts', (SELECT jsonb_agg(to_jsonb(ma) - 'release_id' ORDER BY locale) FROM media_alts ma
                        WHERE (ma.release_id, ma.record_id, ma.asset_id) = (em.release_id, em.record_id, em.asset_id)),
               'variants', (SELECT jsonb_agg(to_jsonb(mv) ORDER BY mv.variant) FROM media_variants mv
                            WHERE mv.asset_id = m.id)
             ) ORDER BY em.position) FROM entry_media em JOIN media_assets m ON m.id = em.asset_id
             WHERE (em.release_id, em.record_id) = (e.release_id, e.record_id)) AS media,
            s.license_code, s.license_url, s.citation_url
     FROM release_entries e JOIN records r ON r.id = e.record_id
     JOIN source_revisions s ON s.id = e.source_revision_id
     LEFT JOIN embeddings v ON (v.model, v.dimensions, v.text_sha256) = ($2, $3, s.text_sha256)
     WHERE e.release_id = $1`,
    [release.id, model, dimensions],
  );
  assert.equal(rows.length, release.records.length, "Release record count differs from the candidate.");
  const actual = new Map(rows.map((row) => [row.record_id, row]));
  for (const item of release.records) {
    const id = item.record.id;
    const row = actual.get(id);
    assert.ok(row, `Missing ${id}.`);
    assert.deepEqual(
      [row.role, row.source_revision_id, row.primary_category_id, row.source_record_id, row.institution_id,
        row.raw_locator, row.citation_url, row.license_code, row.embedding_text_version],
      [item.entry.role, item.revision.id, item.entry.primary_category_id, item.record.source_record_id,
        item.record.institution_id, item.revision.raw_locator, item.revision.citation_url,
        item.revision.license_code, release.embedding.text_version], id,
    );
    assert.equal(row.license_url, licenses[row.license_code], id);
    assert.equal(hash(row.original_text), row.text_sha256, id);
    assert.equal(row.text_sha256, item.revision.text_sha256, id);
    assert.deepEqual(row.categories, item.categories.toSorted(), id);
    const expectedVector = release.vectors[row.text_sha256];
    assert.equal(Boolean(expectedVector), item.embedding_reused || item.embedding_origin === "generated", id);
    if (expectedVector) {
      // JSON serialization can normalize -0 to +0. The sign of zero has no
      // effect on a vector's numeric values or cosine distance.
      assert.deepEqual(
        JSON.parse(row.vector).map((value) => Math.fround(value) + 0),
        expectedVector.map((value) => value + 0),
        id,
      );
    }
    // Shared vector storage may already contain the exact eligible hash from an earlier release.
    if (row.role === "evidence_only") {
      assert.equal(row.presentations, null, id);
      assert.equal(row.media, null, id);
      continue;
    }
    assert.deepEqual(row.presentations?.map((presentation) => presentation.locale), locales, id);
    assert.deepEqual(row.presentations, item.presentations, id);
    for (const presentation of row.presentations) {
      assert.ok(presentation.title.trim() && presentation.summary.trim()
        && presentation.technical_fields.date?.trim() && presentation.adaptation_license === row.license_code, id);
    }
    assert.equal(row.media?.length, item.media.length, id);
    assert.equal(row.media.filter((media) => media.cover && media.kind === "image").length, 1, id);
    for (const [index, media] of row.media.entries()) {
      const expected = item.media[index];
      assert.deepEqual(
        [media.id, media.url, media.institution, media.kind, media.license, media.credit, media.evidence,
          media.position, media.cover],
        [expected.asset.id, expected.asset.original_url, row.institution_id, expected.asset.kind,
          expected.asset.license_code, expected.asset.credit, expected.asset.license_evidence,
          expected.link.position, expected.link.is_cover], id,
      );
      assert.ok(media.credit && media.evidence.value === media.license && media.license_url === licenses[media.license], id);
      if (media.kind === "external_3d") {
        assert.equal(media.evidence.viewer_http_status, 200, id);
        assert.equal(media.evidence.file_signature, "glTF", id);
        assert.equal(media.variants, null, id);
        continue;
      }
      assert.deepEqual(media.alts?.map((alt) => alt.locale), locales, id);
      assert.deepEqual(media.alts, expected.alts, id);
      assert.ok(media.alts.every((alt) => alt.alt_text.trim()), id);
      assert.equal(media.variants.length, 2, id);
      for (const variant of media.variants) {
        const { sha256, ...expectedVariant } = expected.variants.find((value) => value.variant === variant.variant);
        assert.deepEqual(variant, expectedVariant, id);
        const file = await readFile(keyForVariant(variant, sha256));
        assert.equal(file.byteLength, variant.byte_size, variant.public_key);
        assert.equal(hash(file), sha256, variant.public_key);
      }
    }
  }
  await client.query("UPDATE collection_releases SET state = 'validated' WHERE id = $1 AND state = 'staging'", [release.id]);
  console.log(`Validated ${rows.length} entries, including their provenance, rights, translations, photos, and cached vectors.`);
}

async function activate(client, release) {
  await validateRelease(client, release);
  await client.query("UPDATE collection_releases SET state = 'published' WHERE id = $1 AND state = 'validated'", [release.id]);
  await client.query(
    `INSERT INTO active_release (release_id) VALUES ($1)
     ON CONFLICT (singleton) DO UPDATE SET release_id = excluded.release_id`,
    [release.id],
  );
  console.log(`Activated ${release.id}.`);
}

async function inspect(client) {
  const { rows } = await client.query(
    `SELECT a.release_id, e.role, coalesce(i.parent_id, i.id) AS institution, e.primary_category_id AS theme,
            count(*)::int AS records, count(v.text_sha256)::int AS vectors
     FROM active_release a JOIN collection_releases cr ON cr.id = a.release_id
     JOIN release_entries e ON e.release_id = a.release_id
     JOIN records r ON r.id = e.record_id JOIN institutions i ON i.id = r.institution_id
     JOIN source_revisions s ON s.id = e.source_revision_id
     LEFT JOIN embeddings v ON v.text_sha256 = s.text_sha256 AND v.model = cr.embedding_environment->>'model'
       AND v.dimensions = (cr.embedding_environment->>'dimensions')::int
     GROUP BY a.release_id, e.role, coalesce(i.parent_id, i.id), e.primary_category_id
     ORDER BY e.role DESC, institution, theme`,
  );
  console.table(rows);
}

const commands = { import: importCandidate, validate: validateRelease, activate, inspect };
const { values, positionals: [command, manifestPath, extra] } = parseArgs({
  allowPositionals: true,
  options: { neon: { type: "boolean" } },
});
let client;
try {
  assert.ok(Object.hasOwn(commands, command) && !extra, "Choose import, validate, activate or inspect.");
  const connectionString = readDatabaseUrl(values.neon ? "MUSEUMLENS_COLLECTION_DATABASE_URL" : "MIGRATION_DATABASE_URL");
  const target = new URL(connectionString);
  if (values.neon) {
    assert.ok(/^ep-[a-z0-9-]+\..+\.neon\.tech$/u.test(target.hostname)
      && !target.hostname.split(".")[0].endsWith("-pooler") && target.pathname === "/museumlens"
      && target.searchParams.get("sslmode") === "verify-full",
    "Hosted collection commands require a direct Neon museumlens connection with sslmode=verify-full.");
    assert.ok(command === "inspect" || manifestPath, "Provide an explicit reviewed candidate manifest for Neon.");
  } else {
    assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(target.hostname),
      "Collection commands require a local database unless --neon is provided.");
  }
  const release = command === "inspect" ? null : await candidate(manifestPath);
  client = new Client({ connectionString, connectionTimeoutMillis: 5_000 });
  await client.connect();
  await client.query("BEGIN");
  if (release) await client.query("SELECT pg_advisory_xact_lock($1)", [680001]);
  try {
    await commands[command](client, release);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
} catch (error) {
  console.error(error instanceof assert.AssertionError || error.code === "ENOENT"
    ? error.message
    : `Collection ${command} failed (${error.code ?? error.name})${error.table ? ` on ${error.table}` : ""}.`);
  process.exitCode = 1;
} finally {
  await client?.end();
}
