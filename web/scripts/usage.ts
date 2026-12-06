import { parseArgs } from "node:util";
import { z } from "zod";
import { readDatabaseUrl } from "../src/config/database-url";
import { getPool } from "../src/data/pool";
import { developmentCeiling } from "../src/discovery/config";
import { logWarning, readControls, recordWarning, usageTransaction, utcWindow, windowAmounts } from "../src/discovery/usage";
import { pruneExpiredUsage } from "../src/discovery/visitor";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: Object.fromEntries([
    "scope", "daily", "monthly", "discoveries", "exhibitions", "concurrent", "attempt", "nanos", "evidence",
  ].map((name) => [name, { type: "string" as const }])),
});
const command = positionals[0] ?? "status";
const scope = z.enum(["development", "production"]).parse(values.scope ?? "development");
const positive = z.coerce.number().int().min(1).max(10_000);
const dollars = z.string().regex(/^(?:0|[1-9]\d{0,5})(?:\.\d{1,9})?$/u).transform((usd) => {
  const [whole, fraction = ""] = usd.split(".");
  return BigInt(whole) * 1_000_000_000n + BigInt(fraction.padEnd(9, "0"));
});
if (!["status", "pending"].includes(command)) {
  process.env.DATABASE_URL = readDatabaseUrl(process.env.MUSEUMLENS_USAGE_ADMIN_DATABASE_URL
    ? "MUSEUMLENS_USAGE_ADMIN_DATABASE_URL" : "MIGRATION_DATABASE_URL");
}

function usd(value: string | bigint) {
  const nanos = BigInt(value);
  const absolute = nanos < 0n ? -nanos : nanos;
  return `${nanos < 0n ? "-" : ""}${absolute / 1_000_000_000n}.${String(absolute % 1_000_000_000n).padStart(9, "0")}`;
}

try {
  if (positionals.length > 1) throw new Error("Provide one usage command.");
  if (command === "prune") {
    await pruneExpiredUsage();
    console.log("Expired request, allowance, lease, and cache rows removed.");
  } else {
    const warning = await usageTransaction(scope, async (client, now) => {
      const control = await readControls(client, scope);
      if (!control) throw new Error("Apply the public AI access migration to this database.");
      if (command === "status") {
        const window = utcWindow(now);
        const amounts = await windowAmounts(client, scope, now);
        const { rows: [total] } = await client.query<{ settled: string; unknown: string; discrepancies: number; blocks: number }>(
          `SELECT coalesce(sum(settled_nanos), 0)::text AS settled,
                  coalesce(sum(reserved_nanos) FILTER (WHERE settled_at IS NULL), 0)::text AS unknown,
                  count(*) FILTER (WHERE settled_nanos > reserved_nanos AND reviewed_at IS NULL)::int AS discrepancies,
                  count(*) FILTER (WHERE usage ? 'providerBlock' AND reviewed_at IS NULL)::int AS blocks
           FROM discovery_attempts WHERE scope = $1`, [scope],
        );
        const budgets = [["day", window.day, control.daily_nanos], ["month", window.month, control.monthly_nanos]] as const;
        const periods = budgets.map(([period, starts, limit]) => {
          const settled = amounts[`${period}_settled`];
          const unknown = amounts[`${period}_unknown`];
          const held = amounts[`${period}_held`];
          const remaining = BigInt(limit) - BigInt(settled) - BigInt(unknown) - BigInt(held);
          return { period, startsUtc: starts, settledUsd: usd(settled), unknownUsd: usd(unknown),
            reservedUsd: usd(held), ...(scope === "production" && { limitUsd: usd(limit), remainingUsd: usd(remaining) }) };
        });
        console.log({ scope, databaseSwitchEnabled: control.enabled, discrepancies: total.discrepancies, providerBlocks: total.blocks,
          unsettledAllTimeUsd: usd(total.unknown) });
        console.table(periods);
        if (scope === "development") {
          const ceiling = BigInt(developmentCeiling());
          console.log({ cumulativeSettledUsd: usd(total.settled), cumulativeLimitUsd: usd(ceiling),
            remainingUsd: usd(ceiling - BigInt(total.settled) - BigInt(total.unknown)) });
        } else {
          const { rows: [event] } = await client.query(
            "SELECT recorded_at FROM discovery_warnings WHERE scope = $1 AND month = $2", [scope, window.month],
          );
          console.log({ discoveriesPerDay: control.discoveries, exhibitionsPerDay: control.exhibitions,
            concurrentOperations: control.concurrent, concurrentPerVisitor: 1, monthlyWarning: event?.recorded_at ?? null });
        }
      } else if (command === "pending") {
        const { rows } = await client.query(
          `SELECT id, step, model, pricing_version, started_at, provider_id, provider_request_id,
                  usage->>'providerBlock' AS provider_block,
                  reserved_nanos, settled_nanos, settled_at
           FROM discovery_attempts WHERE scope = $1
             AND (settled_at IS NULL OR (reviewed_at IS NULL AND
                  (settled_nanos > reserved_nanos OR usage ? 'providerBlock')))
           ORDER BY started_at`, [scope],
        );
        console.table(rows);
      } else if (command === "disable" || command === "enable") {
        const enabled = command === "enable";
        await client.query("UPDATE discovery_controls SET enabled = $2 WHERE scope = $1", [scope, enabled]);
        console.log({ scope, databaseSwitchEnabled: enabled });
      } else if (command === "configure" && scope === "production") {
        const daily = dollars.optional().parse(values.daily) ?? BigInt(control.daily_nanos);
        const monthly = dollars.optional().parse(values.monthly) ?? BigInt(control.monthly_nanos);
        if (daily <= 0n || monthly < daily) throw new Error("Set a positive daily limit no greater than the monthly limit.");
        await client.query(
          `UPDATE discovery_controls SET daily_nanos = $2, monthly_nanos = $3,
             discoveries = $4, exhibitions = $5, concurrent = $6 WHERE scope = $1`,
          [scope, daily, monthly, positive.optional().parse(values.discoveries) ?? control.discoveries,
            positive.optional().parse(values.exhibitions) ?? control.exhibitions,
            positive.optional().parse(values.concurrent) ?? control.concurrent],
        );
        return recordWarning(client, scope, now, monthly.toString());
      } else if (command === "reconcile" || command === "review") {
        const id = z.uuid().parse(values.attempt);
        const evidence = z.string().trim().min(5).max(160).regex(/^[ -~]+$/u).parse(values.evidence);
        const result = command === "reconcile"
          ? await client.query<{ started_at: Date }>(
            `UPDATE discovery_attempts SET settled_nanos = $4, settled_at = clock_timestamp(), reconciliation_note = $3
             WHERE scope = $1 AND id = $2 AND settled_at IS NULL AND started_at < clock_timestamp() - interval '120 seconds'
             RETURNING started_at`, [scope, id, evidence, z.string().regex(/^\d{1,15}$/u).parse(values.nanos)],
          )
          : await client.query<{ started_at: Date }>(
            `UPDATE discovery_attempts SET reviewed_at = clock_timestamp(),
               reconciliation_note = concat_ws(' / ', reconciliation_note, $3::text)
             WHERE scope = $1 AND id = $2 AND settled_at IS NOT NULL AND reviewed_at IS NULL
               AND (settled_nanos > reserved_nanos OR usage ? 'providerBlock')
             RETURNING started_at`, [scope, id, evidence],
          );
        if (!result.rows[0]) throw new Error("No eligible attempt found. Pending attempts must be at least two minutes old.");
        console.log({ scope, command, attempt: id });
        if (scope === "production") return recordWarning(client, scope, result.rows[0].started_at, control.monthly_nanos);
      } else {
        throw new Error("Choose status, pending, disable, enable, configure, reconcile, review, or prune.");
      }
    });
    logWarning(scope, warning);
  }
} catch (error) {
  if (error instanceof Error && !("code" in error)) console.error(error.message);
  else {
    const code = error instanceof Error && "code" in error && typeof error.code === "string" && /^[A-Z0-9]{5}$/u.test(error.code)
      ? error.code : "unknown";
    console.error("The database command failed.", code);
  }
  process.exitCode = 1;
} finally {
  await getPool().end();
}
