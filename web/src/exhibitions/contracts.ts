import { z } from "zod";
import { museums, natures, periods, queryLimit, subjects } from "@/catalog/filters";
import type { CatalogObject } from "@/catalog/types";
import type { DiscoveryResult, Reference } from "@/discovery/contracts";
import { routing } from "@/i18n/routing";

const recordId = z.string().max(110).regex(/^(?:smithsonian|deutsches-museum):[a-zA-Z0-9._-]+$/u);
export const exhibitionContextSchema = z.strictObject({
  ids: z.array(recordId).min(1).max(12),
  signature: z.string().regex(/^[a-f0-9]{64}$/u),
});
export const exhibitionInputSchema = z.strictObject({
  locale: z.enum(routing.locales),
  topic: z.string().trim().min(1).max(queryLimit)
    .refine((text) => !/[\p{Cc}]|\b[^\s@]+@[^\s@]+\.[^\s@]+|https?:\/\//iu.test(text)),
  filters: z.strictObject({ category: z.enum(subjects).optional(), museum: z.enum(museums).optional(),
    period: z.enum(periods).optional(), nature: z.enum(natures).optional() }).prefault({}),
  context: exhibitionContextSchema.optional(),
});
export const translationInputSchema = z.strictObject({
  locale: z.enum(routing.locales),
  visit: z.string().regex(/^[a-f0-9]{64}$/u),
});
export type ExhibitionInput = z.infer<typeof exhibitionInputSchema>;
export type ExhibitionContext = z.infer<typeof exhibitionContextSchema>;
export type Topic = Omit<ExhibitionInput, "locale">;

export const claimSchema = z.strictObject({ text: z.string(), evidenceIds: z.array(z.string()) });
export type TourClaim = z.infer<typeof claimSchema>;
export const narrativeSchema = z.strictObject({
  status: z.enum(["tour", "insufficient_evidence", "out_of_scope"]),
  title: z.string(),
  introduction: claimSchema,
  stages: z.array(z.strictObject({
    objectId: z.string(),
    heading: z.string(),
    claims: z.array(claimSchema),
    connection: claimSchema.nullable(),
  })),
  conclusion: claimSchema,
  limitation: z.string(),
});
export type Narrative = z.infer<typeof narrativeSchema>;

export type Tour = {
  title: string;
  shortened?: boolean;
  introduction: TourClaim;
  stages: (Narrative["stages"][number] & { object: CatalogObject })[];
  conclusion: TourClaim;
  limitation: string;
  references: Reference[];
};

export type ExhibitionResult = {
  visit?: string;
  tour?: Tour;
  limitation?: string;
  selection: CatalogObject[];
  state: "tour" | "translation" | "insufficient_evidence" | "out_of_scope" | "invalid_context"
    | "unavailable" | "busy" | "budget" | "generation_unavailable";
  technical: DiscoveryResult["technical"];
};
