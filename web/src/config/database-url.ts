import { z } from "zod";

const postgresUrl = z.url({
  protocol: /^postgres(?:ql)?$/,
  hostname: /.+/,
}).refine((value) => new URL(value).pathname.length > 1);

export function readDatabaseUrl(name: "DATABASE_URL" | "MIGRATION_DATABASE_URL" | "MUSEUMLENS_COLLECTION_DATABASE_URL" | "MUSEUMLENS_USAGE_ADMIN_DATABASE_URL") {
  const result = postgresUrl.safeParse(process.env[name]);
  if (!result.success) {
    throw new Error(`Set ${name} to a valid PostgreSQL connection URL with a database name.`);
  }
  return result.data;
}
