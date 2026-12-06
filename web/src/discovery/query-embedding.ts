import "server-only";
import { createHmac } from "node:crypto";
import { dimensions, type discoveryConfig, embeddingModel } from "./config";
import type { Metrics } from "./contracts";
import { closeRun, measureRun, openRun, paidStep, readCache, writeCache } from "./ledger";
import type { DiscoveryProvider } from "./provider";

export function canonicalQuery(query: string) {
  return query.normalize("NFC").trim().replace(/\s+/gu, " ");
}

export async function queryEmbedding(
  release: string, query: string, config: ReturnType<typeof discoveryConfig>,
  provider: DiscoveryProvider, metrics: Metrics,
): Promise<{ vector: number[] } | { state: "budget" | "busy" | "unavailable" }> {
  const key = createHmac("sha256", config.cacheSecret).update(JSON.stringify([
    "query-embedding-v1", release, embeddingModel, dimensions, canonicalQuery(query),
  ])).digest("hex");
  const valid = (vector: number[]) =>
    vector.length === dimensions && vector.every(Number.isFinite) && vector.some(Boolean);
  async function cached() {
    const entry = await measureRun(metrics)("vector_cache", () => readCache<{ vector: number[] }>(key));
    if (entry && valid(entry.payload.vector)) {
      metrics.embedding = { model: embeddingModel, dimensions, reused: true };
      return { vector: entry.payload.vector };
    }
  }

  const hit = await cached();
  if (hit) return hit;
  if (!config.enabled) return { state: "unavailable" };
  const run = await openRun(key);
  if (!run) return await cached() ?? { state: "busy" };
  try {
    const completed = await cached();
    if (completed) return completed;
    const embedding = await paidStep(run, "embedding", config.ceiling, metrics, (observe) => {
      metrics.embedding = { model: embeddingModel, dimensions };
      return provider.embed(query, observe);
    });
    if (!embedding.admitted) return { state: "budget" };
    if (!valid(embedding.value)) return { state: "unavailable" };
    const vector = embedding.value.map(Math.fround);
    await writeCache(run, release, { vector }, 7);
    return { vector };
  } finally {
    await closeRun(run);
  }
}
