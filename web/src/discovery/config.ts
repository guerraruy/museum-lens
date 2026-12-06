import "server-only";
import { z } from "zod";

export const embeddingModel = "text-embedding-3-large";
export const dimensions = 1536;
export const generationModel = "gpt-6-luna";
export const pricingVersion = "openai-standard-2026-12-06";
export const searchVersion = "exact-cosine-v1";
export const promptVersion = "museum-grounding-v5";
export const schemaVersion = "discovery-v3";
export const tokenLimits = { embedding: 320, input: 8_000, output: 900 };

export const exhibitionLimits = { input: 10_000, output: 1_750 };

const pilotMax = 100_000_000;
const budgetFormat = z.string().regex(/^(?:0|[1-9]\d*)(?:\.\d{1,9})?$/);
export const loopback = new Set(["127.0.0.1", "localhost", "[::1]"]);

export function discoveryConfig() {
  const local = !process.env.VERCEL && loopback.has(URL.parse(process.env.DATABASE_URL ?? "")?.hostname ?? "");
  const apiKey = process.env.MUSEUMLENS_DISCOVERY_API_KEY?.trim() || "";
  const secret = process.env.MUSEUMLENS_DISCOVERY_CACHE_SECRET?.trim() || "";
  const authorized = budgetFormat.safeParse(process.env.MUSEUMLENS_DISCOVERY_BUDGET_USD);
  const ceiling = authorized.success ? Math.round(Number(authorized.data) * 1_000_000_000) : 0;
  return {
    apiKey,
    cacheSecret: local && secret.length >= 32 ? secret : "",
    ceiling,
    enabled: local && process.env.MUSEUMLENS_DISCOVERY_ENABLED === "true"
      && Boolean(apiKey) && secret.length >= 32 && ceiling > 0 && ceiling <= pilotMax,
  };
}
