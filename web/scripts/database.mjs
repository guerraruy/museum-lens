import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Client } from "pg";
import { runner } from "node-pg-migrate";
import { readDatabaseUrl } from "../src/config/database-url.ts";

async function migrate() {
  const applied = await runner({
    databaseUrl: readDatabaseUrl("MIGRATION_DATABASE_URL"),
    dir: fileURLToPath(new URL("../../db/migrations/", import.meta.url)),
    direction: "up",
    migrationsTable: "migration_history",
    migrationsSchema: "museumlens_admin",
    createMigrationsSchema: true,
    checkOrder: true,
    singleTransaction: true,
    logger: { debug() {}, info() {}, warn() {}, error() {} },
  });
  console.log(`Applied ${applied.length} migration(s): ${applied.map(({ name }) => name).join(", ") || "none"}.`);
}

async function loadFixture() {
  const connectionString = readDatabaseUrl("MIGRATION_DATABASE_URL");
  if (!["127.0.0.1", "localhost", "[::1]"].includes(new URL(connectionString).hostname)) {
    throw new Error("The M0 fixture requires a local database.");
  }
  const fixture = await readFile(new URL("../../db/fixtures/001_hubble.sql", import.meta.url), "utf8");
  const client = new Client({ connectionString, connectionTimeoutMillis: 5_000 });
  try {
    await client.connect();
    await client.query(fixture);
    console.log("Hubble fixture loaded.");
  } finally {
    await client.end();
  }
}

async function configureNeonAccess() {
  const connectionString = readDatabaseUrl("MIGRATION_DATABASE_URL");
  const direct = new URL(connectionString);
  assert.ok(/^ep-[a-z0-9-]+\..+\.neon\.tech$/u.test(direct.hostname)
    && !direct.hostname.split(".")[0].endsWith("-pooler") && direct.pathname === "/museumlens"
    && direct.searchParams.get("sslmode") === "verify-full",
  "Use the direct Neon museumlens migration URL with sslmode=verify-full.");

  const credentialFile = new URL("../../db/local/.env.production.roles", import.meta.url);
  const roles = [
    { role: "museumlens_reader", variable: "DATABASE_URL", pooled: true },
    { role: "museumlens_importer", variable: "MUSEUMLENS_COLLECTION_DATABASE_URL", pooled: false },
  ];
  const lines = roles.map(({ role, variable, pooled }) => {
    const url = new URL(direct);
    url.username = role;
    url.password = randomBytes(32).toString("hex");
    if (pooled) url.hostname = url.hostname.replace(".", "-pooler.");
    return `${variable}=${url.href}`;
  });
  try {
    await writeFile(credentialFile, lines.join("\n") + "\n", { mode: 0o600, flag: "wx" });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  }
  process.loadEnvFile(fileURLToPath(credentialFile));
  const client = new Client({ connectionString, connectionTimeoutMillis: 5_000 });
  try {
    await client.connect();
    await client.query("BEGIN");
    for (const { role, variable, pooled } of roles) {
      const url = new URL(readDatabaseUrl(variable));
      const host = pooled ? direct.hostname.replace(".", "-pooler.") : direct.hostname;
      assert.ok(url.username === role && /^[a-f0-9]{64}$/u.test(url.password)
        && url.hostname === host && url.pathname === direct.pathname && url.port === direct.port
        && url.searchParams.get("sslmode") === "verify-full", "Hosted role credential does not match the migration endpoint.");
      const existing = await client.query("SELECT 1 FROM pg_roles WHERE rolname = $1", [role]);
      if (!existing.rowCount) await client.query(`CREATE ROLE ${role} LOGIN PASSWORD '${url.password}'`);
    }
    await client.query(`
      REVOKE CONNECT, TEMPORARY ON DATABASE museumlens FROM PUBLIC;
      REVOKE CREATE ON SCHEMA public FROM PUBLIC;
      GRANT CONNECT ON DATABASE museumlens TO museumlens_reader, museumlens_importer;
      GRANT USAGE ON SCHEMA public TO museumlens_reader, museumlens_importer;
      GRANT SELECT ON institutions, records, source_revisions, collection_releases, active_release,
        categories, category_translations, release_entries, entry_categories, presentations,
        record_terms, media_assets, media_variants, entry_media, media_alts, embeddings
        TO museumlens_reader, museumlens_importer;
      GRANT INSERT ON institutions, records, source_revisions, collection_releases, active_release,
        categories, category_translations, release_entries, entry_categories, presentations,
        record_terms, media_assets, media_variants, entry_media, media_alts, embeddings
        TO museumlens_importer;
      GRANT UPDATE (state) ON collection_releases TO museumlens_importer;
      GRANT UPDATE (release_id) ON active_release TO museumlens_importer;
      GRANT SELECT ON discovery_controls TO museumlens_reader;
      GRANT SELECT, INSERT, UPDATE, DELETE ON discovery_runs, discovery_cache, discovery_allowances,
        museum_request_limits TO museumlens_reader;
      GRANT SELECT, INSERT, UPDATE ON discovery_attempts TO museumlens_reader;
      GRANT SELECT, INSERT ON discovery_warnings TO museumlens_reader;
    `);
    for (const { role } of roles) {
      const { rows: [privileges] } = await client.query(
        `SELECT has_schema_privilege($1, 'museumlens_admin', 'USAGE') AS admin,
                has_schema_privilege($1, 'public', 'CREATE') AS ddl,
                pg_has_role($1, 'neon_superuser', 'MEMBER') AS elevated`, [role],
      );
      assert.ok(!privileges.admin && !privileges.ddl && !privileges.elevated, "Hosted role has elevated permissions.");
    }
    await client.query("COMMIT");
    console.log("Neon runtime and collection access configured. Credentials are in db/local/.env.production.roles.");
  } finally {
    await client.end();
  }
}

async function checkDatabase() {
  const { getPool } = await import("../src/data/pool.ts");
  const pool = getPool();
  try {
    const { rows: [database] } = await pool.query(
      `SELECT current_setting('server_version') AS postgres_version,
              extversion AS vector_version, vector_dims($1::vector) AS probe_dimensions,
              format_type(a.atttypid, a.atttypmod) AS vector_type,
              has_table_privilege('public.records', 'INSERT, UPDATE, DELETE, TRUNCATE') AS can_write,
              has_schema_privilege('public', 'CREATE') AS can_create,
              has_schema_privilege('museumlens_admin', 'USAGE') AS can_read_migrations,
              has_database_privilege(current_database(), 'TEMPORARY') AS can_create_temp
       FROM pg_extension
       JOIN pg_attribute a ON a.attrelid = 'public.embeddings'::regclass AND a.attname = 'embedding'
       WHERE extname = $2`,
      ["[1,0,0]", "vector"],
    );
    assert.match(database.postgres_version, /^17\./);
    assert.equal(database.probe_dimensions, 3);
    assert.equal(database.vector_type, "vector(1536)");
    assert.equal(database.can_write, false);
    assert.equal(database.can_create, false);
    assert.equal(database.can_read_migrations, false);
    assert.equal(database.can_create_temp, false);

    const { rows } = await pool.query(
      `SELECT p.locale, p.title, ma.license_code,
              count(mv.variant)::int AS variants, bool_and(alt.alt_text <> '') AS has_alt
       FROM active_release a
       JOIN release_entries e USING (release_id)
       JOIN presentations p USING (release_id, record_id)
       JOIN entry_media em USING (release_id, record_id)
       JOIN media_assets ma ON ma.id = em.asset_id
       JOIN media_variants mv ON mv.asset_id = ma.id
       JOIN media_alts alt ON alt.release_id = p.release_id AND alt.record_id = p.record_id
         AND alt.asset_id = em.asset_id AND alt.locale = p.locale
       WHERE e.record_id = $1 AND e.role = 'visual' AND em.is_cover
       GROUP BY p.locale, p.title, ma.license_code
       ORDER BY p.locale`,
      ["smithsonian:nasm_A19830233000"],
    );
    assert.deepEqual(rows.map(({ locale }) => locale), ["en", "it", "pt-br"]);
    for (const row of rows) {
      assert.ok(row.title.trim());
      assert.equal(row.license_code, "CC0");
      assert.equal(row.variants, 2);
      assert.equal(row.has_alt, true);
    }
    console.log(`PostgreSQL ${database.postgres_version}, pgvector ${database.vector_version}, read-only runtime and three Hubble presentations in the active release verified.`);
  } finally {
    await pool.end();
  }
}

const commands = { migrate, fixture: loadFixture, check: checkDatabase, access: configureNeonAccess };
const command = process.argv[2];
try {
  assert.ok(Object.hasOwn(commands, command), "Choose migrate, fixture, check or access.");
  await commands[command]();
} catch (error) {
  // Avoid logging a driver error or connection URL with server configuration.
  const code = error.code ? ` (${error.code})` : "";
  const detail = error instanceof assert.AssertionError || error.message.startsWith("Set ")
    ? ` ${error.message}`
    : "";
  console.error(`Database ${command} failed${code}.${detail}`);
  process.exitCode = 1;
}
