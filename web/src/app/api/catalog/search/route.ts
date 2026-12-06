import type { NextRequest } from "next/server";
import { z } from "zod";
import { getRandomObject, reportCatalogError, searchCatalog } from "@/catalog/catalog";
import { filterSchema, queryLimit } from "@/catalog/filters";
import { publicPost } from "@/discovery/public-request";
import { routing } from "@/i18n/routing";

const schema = z.object({
  locale: z.enum(routing.locales),
  filters: filterSchema,
  query: z.string().trim().max(queryLimit),
  operation: z.enum(["search", "random"]).default("search"),
  exact: z.boolean().optional(),
}).refine(({ operation, query }) => operation === "random" || query.length > 0);

export async function POST(request: NextRequest) {
  const access = await publicPost(request);
  if (access.error) return access.error;
  const { reply } = access;
  const input = schema.safeParse(access.input);
  if (!input.success) return reply({ error: "invalid_input" }, 400);
  const { locale, filters, query, operation, exact } = input.data;
  const read = operation === "random" ? getRandomObject(locale, filters, query, exact) : searchCatalog(locale, filters, query);
  const result = await read.catch(reportCatalogError);
  if (!result) return reply({ error: "catalog_unavailable" }, 503);
  return reply(result);
}
