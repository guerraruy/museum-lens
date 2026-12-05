import { z } from "zod";

export const subjects = ["space", "physics", "medicine", "communication", "computing", "transport", "navigation", "energy"] as const;
export type Subject = (typeof subjects)[number];
export const periods = ["1700", "1800", "1900", "2000", "undated"] as const;
export const natures = ["original", "model", "patent_model", "prototype", "replica", "unknown"] as const;
export const museums = ["smithsonian", "deutsches-museum"] as const;

export const facets = ["category", "museum", "period", "nature"] as const;
export const filterSchema = z.object({
  category: z.enum(subjects).optional().catch(undefined),
  museum: z.enum(museums).optional().catch(undefined),
  period: z.enum(periods).optional().catch(undefined),
  nature: z.enum(natures).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(1_000).catch(1),
});
export type Filters = z.infer<typeof filterSchema>;
export const queryLimit = 160;

export function filterPath(filters: Filters) {
  const values = new URLSearchParams();
  for (const key of facets) {
    const value = filters[key];
    if (value) values.set(key, value);
  }
  if (filters.page > 1) values.set("page", String(filters.page));
  return "/explore" + (values.size ? `?${values}` : "");
}
