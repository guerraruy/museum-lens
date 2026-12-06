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

export type AccountingScope = "development" | "production" | "test";
export type DiscoveryConfig = {
  scope: AccountingScope;
  enabled: boolean;
  apiKey: string;
  cacheSecret: string;
  ceiling: number;
  publicWindows: boolean;
};

function secret(value: string | undefined) {
  const trimmed = value?.trim() ?? "";
  return trimmed.length >= 32 ? trimmed : "";
}

function publicSecret(value: string | undefined) {
  const trimmed = value?.trim() ?? "";
  return /^[a-f0-9]{64}$/iu.test(trimmed) ? trimmed : "";
}

export function productionDeployment() {
  return process.env.VERCEL === "1" && process.env.VERCEL_ENV === "production"
    && (!process.env.VERCEL_TARGET_ENV || process.env.VERCEL_TARGET_ENV === "production");
}

export function publicOrigin() {
  const url = URL.parse(process.env.MUSEUMLENS_PUBLIC_ORIGIN ?? "");
  if (url?.protocol === "https:" && url.href === url.origin + "/") return url.origin;
}

export function visitorSecret() {
  return process.env.VERCEL ? publicSecret(process.env.MUSEUMLENS_PUBLIC_VISITOR_SECRET)
    : secret(process.env.MUSEUMLENS_DISCOVERY_CACHE_SECRET);
}

export function discoveryConfig(localRequest = true): DiscoveryConfig {
  if (process.env.VERCEL) {
    const production = productionDeployment();
    const cacheSecret = production ? publicSecret(process.env.MUSEUMLENS_PUBLIC_CACHE_SECRET) : "";
    const apiKey = production ? process.env.MUSEUMLENS_PUBLIC_API_KEY?.trim() ?? "" : "";
    const identity = visitorSecret();
    return {
      scope: "production", publicWindows: true, apiKey, cacheSecret, ceiling: 0,
      enabled: production && process.env.MUSEUMLENS_PUBLIC_AI_ENABLED === "true"
        && Boolean(publicOrigin() && apiKey && cacheSecret && identity && cacheSecret !== identity)
        && apiKey !== process.env.MUSEUMLENS_DISCOVERY_API_KEY?.trim(),
    };
  }
  const local = localRequest && loopback.has(URL.parse(process.env.DATABASE_URL ?? "")?.hostname ?? "");
  const apiKey = process.env.MUSEUMLENS_DISCOVERY_API_KEY?.trim() || "";
  const cacheSecret = local ? secret(process.env.MUSEUMLENS_DISCOVERY_CACHE_SECRET) : "";
  const ceiling = developmentCeiling();
  return {
    scope: "development", publicWindows: false, apiKey, cacheSecret, ceiling,
    enabled: local && process.env.MUSEUMLENS_DISCOVERY_ENABLED === "true"
      && Boolean(apiKey && cacheSecret) && ceiling > 0 && ceiling <= pilotMax,
  };
}

export function developmentCeiling() {
  const authorized = budgetFormat.safeParse(process.env.MUSEUMLENS_DISCOVERY_BUDGET_USD);
  return authorized.success ? Math.round(Number(authorized.data) * 1_000_000_000) : 0;
}
