import "server-only";
import { randomUUID } from "node:crypto";
import { getPool } from "@/data/pool";
import { embeddingModel, generationModel, pricingVersion, tokenLimits } from "./config";
import type { Metrics, Stage, Usage } from "./contracts";

type Step = "embedding" | "generation";
export type Run = { key: string; owner: string };
export type Receipt = { usage?: Usage; providerId?: string };

const leaseSeconds = 120;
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

export async function openRun(key: string): Promise<Run | undefined> {
  const owner = randomUUID();
  const result = await getPool().query(
    `INSERT INTO discovery_runs (key_digest, owner, expires_at)
     SELECT $1::sha256_digest, $2::uuid, now() + $3 * interval '1 second'
     WHERE NOT EXISTS (SELECT 1 FROM discovery_attempts WHERE key_digest = $1 AND settled_at IS NULL)
     ON CONFLICT (key_digest) DO UPDATE SET owner = excluded.owner, expires_at = excluded.expires_at
     WHERE discovery_runs.expires_at < now() RETURNING owner`, [key, owner, leaseSeconds],
  );
  return result.rowCount ? { key, owner } : undefined;
}

export async function closeRun(run: Run) {
  await getPool().query("DELETE FROM discovery_runs WHERE key_digest = $1 AND owner = $2", [run.key, run.owner]);
}

export async function writeCache(
  run: Run, release: string, value: object, days: number, visit?: { digest: string; locale: string },
) {
  const result = await getPool().query(
    `INSERT INTO discovery_cache (key_digest, release_id, payload, expires_at, visit_digest, locale)
     SELECT key_digest, $3, $4, now() + $5 * interval '1 day', $6, $7 FROM discovery_runs
     WHERE key_digest = $1 AND owner = $2 AND expires_at > now()
     ON CONFLICT (key_digest) DO UPDATE SET payload = excluded.payload,
       created_at = now(), expires_at = excluded.expires_at`,
    [run.key, run.owner, release, JSON.stringify(value), days, visit?.digest, visit?.locale],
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
  run: Run, step: Step, ceiling: number, metrics: Metrics,
  invoke: (observe: (receipt: Receipt) => void) => Promise<T>,
  maximum = reservation[step],
) {
  const attempt = await reserveAttempt(run, step, ceiling, maximum);
  if (!attempt) return { admitted: false as const };
  let receipt: Receipt = {};
  try {
    const value = await measureRun(metrics)(step, () => invoke((observed) => { receipt = observed; }));
    return { admitted: true as const, value };
  } finally {
    if (receipt.usage) metrics.usage[step] = receipt.usage;
    await settleAttempt(attempt, step, receipt);
  }
}

export async function reserveAttempt(run: Run, step: Step, ceiling: number, maximum = reservation[step]) {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(680003)");
    const { rows: [budget] } = await client.query<{ remaining: string; discrepancy: boolean }>(
      `SELECT $1::bigint - coalesce(sum(coalesce(settled_nanos, reserved_nanos)), 0) AS remaining,
              coalesce(bool_or(settled_nanos > reserved_nanos), false) AS discrepancy
       FROM discovery_attempts`, [ceiling],
    );
    let id: string | undefined;
    if (!budget.discrepancy && Number(budget.remaining) >= maximum) {
      const result = await client.query<{ id: string }>(
        `INSERT INTO discovery_attempts (id, key_digest, step, model, pricing_version, reserved_nanos)
         SELECT $3, key_digest, $4, $5, $6, $7 FROM discovery_runs
         WHERE key_digest = $1 AND owner = $2 AND expires_at > now()
         ON CONFLICT DO NOTHING RETURNING id`,
        [run.key, run.owner, randomUUID(), step, step === "embedding" ? embeddingModel : generationModel,
          pricingVersion, maximum],
      );
      id = result.rows[0]?.id;
    }
    await client.query("COMMIT");
    return id;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function settleAttempt(id: string, step: Step, receipt: Receipt) {
  const usage = receipt.usage;
  // A timeout or response without usage retains the entire reservation.
  const cached = usage?.cachedInput ?? 0;
  const written = usage?.cacheWriteInput ?? 0;
  const nanos = usage && (step === "embedding"
    ? usage.input * 130
    : (usage.input - cached - written) * 100 + cached * 10 + written * 125 + (usage.output ?? 0) * 500);
  await getPool().query(
    `UPDATE discovery_attempts SET provider_id = $2, usage = $3, settled_nanos = $4,
       settled_at = CASE WHEN $4::bigint IS NOT NULL THEN now() END
     WHERE id = $1 AND settled_at IS NULL`,
    [id, receipt.providerId, usage ? JSON.stringify(usage) : null, nanos ?? null],
  );
}
