import { NextResponse } from "next/server";
import { z } from "zod";
import { reportCatalogError, searchCatalog } from "@/catalog/catalog";
import { filterSchema, queryLimit } from "@/catalog/filters";
import { routing } from "@/i18n/routing";

const schema = z.object({
  locale: z.enum(routing.locales),
  filters: filterSchema,
  query: z.string().trim().min(1).max(queryLimit),
});
const headers = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  const input = schema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "invalid_input" }, { status: 400, headers });
  const result = await searchCatalog(input.data.locale, input.data.filters, input.data.query).catch(reportCatalogError);
  if (!result) return NextResponse.json({ error: "catalog_unavailable" }, { status: 503, headers });
  return NextResponse.json(result, { headers });
}
