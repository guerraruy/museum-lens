import { randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { parseEnv } from "node:util";
import { z } from "zod";

const dbEnvFile = new URL("../../db/local/.env", import.meta.url);
const webEnvFile = new URL("../.env.local", import.meta.url);
const dbPort = z.coerce.number().int().min(1024).max(65535);

async function writeOnce(file, value) {
  try {
    await writeFile(file, value, { flag: "wx", mode: 0o600 });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  }
}

function databaseUrl(user, password, port) {
  return `postgresql://${user}:${encodeURIComponent(password)}@127.0.0.1:${port}/museumlens`;
}

const port = dbPort.parse(process.env.MUSEUMLENS_DB_PORT ?? 55432);
const migratorPassword = randomBytes(24).toString("base64url");
const readerPassword = randomBytes(24).toString("base64url");

await writeOnce(dbEnvFile, [
  `MUSEUMLENS_DB_PORT=${port}`,
  `POSTGRES_PASSWORD=${migratorPassword}`,
  `CATALOG_READER_PASSWORD=${readerPassword}`,
  `MIGRATION_DATABASE_URL=${databaseUrl("museumlens_migrator", migratorPassword, port)}`,
  "",
].join("\n"));

const saved = parseEnv(await readFile(dbEnvFile, "utf8"));
const savedPort = dbPort.safeParse(saved.MUSEUMLENS_DB_PORT);
if (!savedPort.success || !saved.CATALOG_READER_PASSWORD) {
  throw new Error("Check MUSEUMLENS_DB_PORT and CATALOG_READER_PASSWORD in db/local/.env.");
}

await writeOnce(webEnvFile, `DATABASE_URL=${databaseUrl("museumlens_reader", saved.CATALOG_READER_PASSWORD, savedPort.data)}\n`);
console.log("Local database configuration is ready in db/local/.env and web/.env.local.");
