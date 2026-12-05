import { NextResponse } from "next/server";
import { z } from "zod";
import { getRandomObject, reportCatalogError, searchCatalog } from "@/catalog/catalog";
import { filterSchema, queryLimit } from "@/catalog/filters";
import { routing } from "@/i18n/routing";

const schema = z.object({
  locale: z.enum(routing.locales),
  filters: filterSchema,
  query: z.string().trim().max(queryLimit),
  operation: z.enum(["search", "random"]).default("search"),
  exact: z.boolean().optional(),
}).refine(({ operation, query }) => operation === "random" || query.length > 0);
const headers = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  const input = schema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "invalid_input" }, { status: 400, headers });
  const { locale, filters, query, operation, exact } = input.data;
  const read = operation === "random" ? getRandomObject(locale, filters, query, exact) : searchCatalog(locale, filters, query);
  const result = await read.catch(reportCatalogError);
  if (!result) return NextResponse.json({ error: "catalog_unavailable" }, { status: 503, headers });
  return NextResponse.json(result, { headers });
}
