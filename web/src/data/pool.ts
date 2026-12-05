import "server-only";
import { Pool } from "pg";
import { readDatabaseUrl } from "../config/database-url.ts";

let pool: Pool | undefined;

export function getPool() {
  if (pool) return pool;

  pool = new Pool({
    connectionString: readDatabaseUrl("DATABASE_URL"),
    max: 5,
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 30_000,
    statement_timeout: 10_000,
  });
  pool.on("error", (error: Error & { code?: string }) => {
    console.error("PostgreSQL idle connection ended.", error.code ?? "unknown");
  });
  return pool;
}
