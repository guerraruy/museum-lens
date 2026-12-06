import "server-only";
import { randomUUID } from "node:crypto";
import { getPool } from "@/data/pool";
import { embeddingModel, generationModel, pricingVersion, tokenLimits, type AccountingScope, type DiscoveryConfig } from "./config";
import type { PoolClient } from "pg";
import { logWarning, readControls, recordWarning, usageTransaction, utcWindow, windowAmounts, type Controls, type Operation, type PaidDenial } from "./usage";
import type { Metrics, Stage, Usage } from "./contracts";

type Step = "embedding" | "generation";
export type Run = { key: string; owner: string; scope: AccountingScope };
export type Receipt = { usage?: Usage; providerId?: string; requestId?: string; providerBlock?: string };
export type Payment = {
  config: DiscoveryConfig;
  operation: Run;
  kind: Operation;
  visitor?: string;
  deadline?: number;
};

const leaseSeconds = 120;
// Leave enough of both leases for the provider deadline and settlement.
const dispatchSeconds = 30;
// Amounts are integer nano-USD. Reservations include regional and prompt cache write headroom.
export const reservation = {
  embedding: tokenLimits.embedding * 143,
  generation: tokenLimits.input * 138 + tokenLimits.output * 550,
};

type CacheEntry<T> = { payload: T; createdAt: Date };

export async function readCache<T>(key: string) {
  const { rows } = await getPool().query<CacheEntry<T>>(
    `SELECT payload, created_at AS "createdAt" FROM discovery_cache
     WHERE key_digest = $1 AND expires_at > now()`, [key],
  );
  return rows[0];
}

export async function openRun(key: string, scope: AccountingScope): Promise<Run | undefined> {
  const owner = randomUUID();
  const result = await getPool().query(
    `INSERT INTO discovery_runs (scope, key_digest, owner, expires_at)
     SELECT $1, $2::sha256_digest, $3::uuid, clock_timestamp() + $4 * interval '1 second'
     WHERE NOT EXISTS (SELECT 1 FROM discovery_attempts WHERE scope = $1 AND key_digest = $2 AND settled_at IS NULL)
     ON CONFLICT (scope, key_digest) DO UPDATE SET owner = excluded.owner, expires_at = excluded.expires_at,
       visitor_digest = NULL, admitted_day = NULL, held_nanos = 0
     WHERE discovery_runs.expires_at <= clock_timestamp() RETURNING owner`, [scope, key, owner, leaseSeconds],
  );
  return result.rowCount ? { key, owner, scope } : undefined;
}

export async function closeRun(run: Run) {
  await getPool().query("DELETE FROM discovery_runs WHERE scope = $1 AND key_digest = $2 AND owner = $3",
    [run.scope, run.key, run.owner]);
}

export async function writeCache(
  run: Run, release: string, value: object, days: number, visit?: { digest: string; locale: string },
) {
  const result = await getPool().query(
    `INSERT INTO discovery_cache (key_digest, release_id, payload, expires_at, visit_digest, locale)
     SELECT key_digest, $3, $4, now() + $5 * interval '1 day', $6, $7 FROM discovery_runs
     WHERE key_digest = $1 AND owner = $2 AND scope = $8 AND expires_at > clock_timestamp()
     ON CONFLICT (key_digest) DO UPDATE SET payload = excluded.payload,
       created_at = now(), expires_at = excluded.expires_at`,
    [run.key, run.owner, release, JSON.stringify(value), days, visit?.digest, visit?.locale, run.scope],
  );
  return Boolean(result.rowCount);
}

export async function readVisit<T>(digest: string, release: string) {
  const { rows } = await getPool().query<CacheEntry<T> & { locale: string }>(
    `SELECT payload, created_at AS "createdAt", locale FROM discovery_cache
     WHERE visit_digest = $1 AND release_id = $2 AND expires_at > now()
     ORDER BY created_at ASC`, [digest, release],
  );
  return rows;
}

export function measureRun(metrics: Metrics) {
  return async function measure<T>(stage: Stage, action: () => T | Promise<T>) {
    const start = performance.now();
    try { return await action(); }
    finally { metrics.latency[stage] = (metrics.latency[stage] ?? 0) + Math.round(performance.now() - start); }
  };
}

export async function paidStep<T>(
  lease: Run, step: Step, payment: Payment, metrics: Metrics,
  invoke: (observe: (receipt: Receipt) => void) => Promise<T>,
  maximum = reservation[step], future = 0,
) {
  const attempt = await reserveAttempt(lease, step, payment, maximum, future);
  if ("state" in attempt) return { admitted: false as const, state: attempt.state };
  let receipt: Receipt = {};
  try {
    const value = await measureRun(metrics)(step, () => invoke((observed) => { receipt = observed; }));
    return { admitted: true as const, value };
  } catch {
    return { admitted: false as const, state: "provider_unavailable" as const };
  } finally {
    if (receipt.usage) metrics.usage[step] = receipt.usage;
    await settleAttempt(payment.config, attempt.id, step, receipt);
  }
}

type OperationLease = { admitted_day: string | null; held_nanos: string; visitor_digest: string | null };

async function admitPublic(
  client: PoolClient, now: Date, control: Controls, payment: Payment, current: OperationLease,
  maximum: number, future: number,
): Promise<PaidDenial | undefined> {
  const { operation: { scope, owner }, kind, visitor } = payment;
  if (!visitor || (current.visitor_digest && current.visitor_digest !== visitor)) return "unavailable";
  const { day, month } = utcWindow(now);
  const sameDay = current.admitted_day === day;
  const exposed = await windowAmounts(client, scope, now);
  const required = BigInt(maximum + future);
  const oldHold = BigInt(current.held_nanos);
  const dayTotal = BigInt(exposed.day_settled) + BigInt(exposed.day_unknown) + BigInt(exposed.day_held)
    + required - (sameDay ? oldHold : 0n);
  const monthTotal = BigInt(exposed.month_settled) + BigInt(exposed.month_unknown) + BigInt(exposed.month_held)
    + required - (current.admitted_day && current.admitted_day >= month ? oldHold : 0n);
  if (dayTotal > BigInt(control.daily_nanos) || monthTotal > BigInt(control.monthly_nanos)) {
    return "budget";
  }
  if (!sameDay) {
    const { rows: [active] } = await client.query<{ total: number; visitor: boolean }>(
      `SELECT count(*)::int AS total, coalesce(bool_or(visitor_digest = $3), false) AS visitor
       FROM discovery_runs WHERE scope = $1 AND owner <> $2 AND visitor_digest IS NOT NULL AND expires_at > $4`,
      [scope, owner, visitor, now],
    );
    if (active.total >= control.concurrent || active.visitor) return "busy";
    const limit = kind === "discovery" ? control.discoveries : control.exhibitions;
    const result = await client.query(
      `INSERT INTO discovery_allowances (scope, visitor_digest, day, kind, used) VALUES ($1, $2, $3, $4, 1)
       ON CONFLICT (scope, visitor_digest, day, kind) DO UPDATE SET used = discovery_allowances.used + 1
       WHERE discovery_allowances.used < $5 RETURNING used`, [scope, visitor, day, kind, limit],
    );
    if (!result.rowCount) return "allowance";
  }
  await client.query(
    `UPDATE discovery_runs SET visitor_digest = $3, admitted_day = $4, held_nanos = $5
     WHERE scope = $1 AND owner = $2`, [scope, owner, visitor, day, future],
  );
}

export async function reserveAttempt(
  lease: Run, step: Step, payment: Payment, maximum = reservation[step], future = 0,
  clock?: Date,
): Promise<{ id: string } | { state: PaidDenial }> {
  const { config, operation } = payment;
  if (!config.enabled) return { state: "disabled" };
  if (lease.scope !== config.scope || operation.scope !== config.scope) return { state: "unavailable" };
  return usageTransaction(config.scope, async (client, databaseTime) => {
    const now = clock ?? databaseTime;
    if (payment.deadline && now.getTime() + dispatchSeconds * 1_000 >= payment.deadline) return { state: "busy" };
    const control = await readControls(client, config.scope);
    if (!control) return { state: "unavailable" };
    if (!control.enabled) return { state: "disabled" };
    const { rows: [current] } = await client.query<OperationLease>(
      `SELECT admitted_day::text, held_nanos, visitor_digest FROM discovery_runs
       WHERE scope = $1 AND key_digest = $2 AND owner = $3 AND expires_at > $6::timestamptz + $7 * interval '1 second'
       AND EXISTS (SELECT 1 FROM discovery_runs WHERE scope = $1 AND key_digest = $4 AND owner = $5
         AND expires_at > $6::timestamptz + $7 * interval '1 second') FOR UPDATE`,
      [config.scope, operation.key, operation.owner, lease.key, lease.owner, now, dispatchSeconds],
    );
    if (!current) return { state: "busy" };
    const blocked = await client.query(
      `SELECT 1 FROM discovery_attempts
       WHERE scope = $1 AND (
         (reviewed_at IS NULL AND (settled_nanos > reserved_nanos OR usage ? 'providerBlock'))
         OR (step = $2 AND (operation_id = $3 OR (key_digest = $4 AND settled_at IS NULL)))
       ) LIMIT 1`, [config.scope, step, operation.owner, lease.key],
    );
    if (blocked.rowCount) return { state: "unavailable" };

    if (config.publicWindows) {
      const denial = await admitPublic(client, now, control, payment, current, maximum, future);
      if (denial) return { state: denial };
    } else {
      const { rows: [budget] } = await client.query<{ remaining: string }>(
        `SELECT $2::bigint - coalesce(sum(coalesce(settled_nanos, reserved_nanos)), 0) AS remaining
         FROM discovery_attempts WHERE scope = $1`, [config.scope, config.ceiling],
      );
      if (BigInt(budget.remaining) < BigInt(maximum)) return { state: "budget" };
    }

    // The durable dispatch marker precedes the provider call. If the process disappears,
    // a marked attempt remains an unknown charge and only the unstarted hold expires.
    const id = randomUUID();
    await client.query(
      `INSERT INTO discovery_attempts (id, scope, key_digest, operation_id, step, model, pricing_version, reserved_nanos, started_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [id, config.scope, lease.key, operation.owner, step, step === "embedding" ? embeddingModel : generationModel,
        pricingVersion, maximum, now],
    );
    return { id };
  });
}

export async function settleAttempt(config: DiscoveryConfig, id: string, step: Step, receipt: Receipt) {
  const usage = receipt.usage;
  const recorded = receipt.providerBlock ? { ...usage, providerBlock: receipt.providerBlock } : usage;
  const cached = usage?.cachedInput ?? 0;
  const written = usage?.cacheWriteInput ?? 0;
  const standard = usage && (step === "embedding"
    ? usage.input * 130
    : (usage.input - cached - written) * 100 + cached * 10 + written * 125 + (usage.output ?? 0) * 500);
  // Public windows retain regional headroom until production billing is verified.
  const nanos = standard !== undefined && config.publicWindows ? Math.ceil(standard * 11 / 10) : standard;
  const warning = await usageTransaction(config.scope, async (client) => {
    const { rows: [attempt] } = await client.query<{ started_at: Date; discrepancy: boolean }>(
      `UPDATE discovery_attempts SET provider_id = coalesce($4, provider_id),
         provider_request_id = coalesce($5, provider_request_id), usage = $6, settled_nanos = $7,
         settled_at = CASE WHEN $7::bigint IS NOT NULL THEN clock_timestamp() END
       WHERE scope = $1 AND id = $2 AND step = $3 AND settled_at IS NULL
       RETURNING started_at, settled_nanos > reserved_nanos AS discrepancy`,
      [config.scope, id, step, receipt.providerId, receipt.requestId, recorded ? JSON.stringify(recorded) : null, nanos ?? null],
    );
    if (attempt?.discrepancy) console.warn("MuseumLens AI usage exceeded its reservation.", { scope: config.scope, id });
    if (attempt && receipt.providerBlock) console.warn("MuseumLens AI provider blocked paid dispatch.", {
      scope: config.scope, id, code: receipt.providerBlock,
    });
    if (!attempt || nanos === undefined || !config.publicWindows) return;
    const control = await readControls(client, config.scope);
    if (control) return recordWarning(client, config.scope, attempt.started_at, control.monthly_nanos);
  });
  logWarning(config.scope, warning);
}
