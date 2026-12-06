import { z } from "zod";
import type { Filters } from "@/catalog/filters";
import type { PaidDenial } from "./usage";
import type { GalleryResults } from "@/catalog/types";

const ids = z.array(z.string());
export const responseSchema = z.strictObject({
  status: z.enum(["answered", "partial", "clarification", "out_of_scope", "insufficient_evidence"]),
  excludedObjectIds: ids,
  limitation: z.string(),
  claims: z.array(z.strictObject({ text: z.string(), evidenceIds: ids, subjectRecordIds: ids })),
  alternatives: z.array(z.strictObject({ label: z.string(), recordIds: ids })),
});

export type Reference = {
  id: string;
  recordId: string;
  sourceId: string;
  originalTitle: string;
  localizedTitle: string | null;
  institution: string;
  language: "en" | "de";
  url: string;
  field: string;
  excerpt: string;
  credit: string | null;
  license: string;
  licenseUrl: string;
  datasetDoi: string | null;
};

export type Answer = z.infer<typeof responseSchema> & { references: Reference[] };
export type Strategy = "exact" | "catalog" | "semantic" | "grounded";
export type Stage = "catalog" | "cache" | "vector_cache" | "embedding" | "visual" | "evidence" | "generation" | "validation";
export type Usage = {
  input: number;
  output?: number;
  cachedInput?: number;
  cacheWriteInput?: number;
};
export type Metrics = {
  embedding?: { model: string; dimensions: number; reused?: boolean };
  generation?: { model: string };
  latency: Partial<Record<Stage, number>>;
  usage: Partial<Record<"embedding" | "generation", Usage>>;
  catalogIds?: string[];
  visual?: { recordId: string; similarity: number }[];
  evidence?: { recordId: string; similarity: number; role: "visual" | "evidence_only" }[];
  cited?: { id: string; recordId: string }[];
  validation?: "passed" | "claims_omitted" | "rejected";
};

export type ExecutionRecord = {
  localizedTitle: string | null;
  originalTitle: string | null;
  originalLanguage: "en" | "de";
  institution: string;
};

export type AiState = PaidDenial | "provider_unavailable" | "generation_unavailable";

export type DiscoveryResult = {
  gallery: GalleryResults;
  strategy: Strategy;
  state?: AiState | "ready" | "invalid_query" | "rate_limited";
  answer?: Answer;
  exhibitionContext?: { ids: string[]; signature: string };
  technical: {
    filters: Omit<Filters, "page">;
    release: string | null;
    cache?: "hit" | "miss";
    current: Metrics;
    historical?: { createdAt: string; metrics: Metrics };
    records?: Record<string, ExecutionRecord>;
  };
};

export type CachedDiscovery = {
  strategy: "semantic" | "grounded";
  visualIds: string[];
  answer?: z.infer<typeof responseSchema>;
  passages?: { id: string; recordId: string; field: string; text: string }[];
  metrics: Metrics;
};
