import "server-only";
import type { PoolClient } from "pg";
import { getPool } from "@/data/pool";
import type { AccountingScope } from "./config";

export type Operation = "discovery" | "exhibition";
export type PaidDenial = "disabled" | "budget" | "allowance" | "busy" | "unavailable";

export type Controls = {
  enabled: boolean;
  daily_nanos: string;
  monthly_nanos: string;
  discoveries: number;
  exhibitions: number;
  concurrent: number;
};

export function utcWindow(now: Date) {
  const day = now.toISOString().slice(0, 10);
  return { day, month: day.slice(0, 7) + "-01" };
}

export async function usageTransaction<T>(
  scope: AccountingScope, action: (client: PoolClient, now: Date) => Promise<T>,
) {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(680003, $1)", [
      { development: 1, production: 2, test: 3 }[scope],
    ]);
    // Read the clock after acquiring the lock: a queued request can cross midnight.
    const { rows: [{ now }] } = await client.query<{ now: Date }>("SELECT clock_timestamp() AS now");
    const result = await action(client, now);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function readControls(client: PoolClient, scope: AccountingScope) {
  return (await client.query<Controls>("SELECT * FROM discovery_controls WHERE scope = $1", [scope])).rows[0];
}

type WindowAmounts = {
  day_settled: string; month_settled: string;
  day_unknown: string; month_unknown: string;
  day_held: string; month_held: string;
};

export async function windowAmounts(client: PoolClient, scope: AccountingScope, now: Date) {
  const { day, month } = utcWindow(now);
  return (await client.query<WindowAmounts>(
    `WITH attempts AS (
       SELECT settled_nanos, reserved_nanos, (started_at AT TIME ZONE 'UTC')::date AS day
       FROM discovery_attempts
       WHERE scope = $1 AND started_at >= ($3::date::timestamp AT TIME ZONE 'UTC')
         AND started_at <= $4
     )
     SELECT coalesce(sum(settled_nanos) FILTER (WHERE day = $2), 0)::text AS day_settled,
            coalesce(sum(settled_nanos), 0)::text AS month_settled,
            coalesce(sum(reserved_nanos) FILTER (WHERE day = $2 AND settled_nanos IS NULL), 0)::text AS day_unknown,
            coalesce(sum(reserved_nanos) FILTER (WHERE settled_nanos IS NULL), 0)::text AS month_unknown,
            (SELECT coalesce(sum(held_nanos), 0)::text FROM discovery_runs
              WHERE scope = $1 AND expires_at > $4 AND admitted_day = $2) AS day_held,
            (SELECT coalesce(sum(held_nanos), 0)::text FROM discovery_runs
              WHERE scope = $1 AND expires_at > $4 AND admitted_day BETWEEN $3 AND $2) AS month_held
     FROM attempts`, [scope, day, month, now],
  )).rows[0];
}

export async function recordWarning(client: PoolClient, scope: AccountingScope, now: Date, limit: string) {
  const { month } = utcWindow(now);
  const result = await client.query(
    `INSERT INTO discovery_warnings (scope, month, settled_nanos, limit_nanos)
     SELECT $1, $2, spent, $3 FROM (
       SELECT coalesce(sum(settled_nanos), 0) AS spent FROM discovery_attempts
       WHERE scope = $1 AND started_at >= ($2::date::timestamp AT TIME ZONE 'UTC')
         AND started_at < (($2::date + interval '1 month') AT TIME ZONE 'UTC')
     ) total WHERE spent * 5 >= $3::bigint * 4
     ON CONFLICT DO NOTHING`, [scope, month, limit],
  );
  return result.rowCount ? month : undefined;
}

export function logWarning(scope: AccountingScope, month: string | undefined) {
  if (month) console.warn("MuseumLens AI monthly spending warning.", { scope, month, threshold: "80%" });
}
