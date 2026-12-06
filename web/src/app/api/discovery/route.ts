import { NextResponse } from "next/server";
import { z } from "zod";
import { reportCatalogError } from "@/catalog/catalog";
import { filterSchema, queryLimit } from "@/catalog/filters";
import { loopback } from "@/discovery/config";
import { executionRecords } from "@/discovery/retrieval";
import { discover } from "@/discovery/service";
import { issueContext } from "@/exhibitions/context";
import { routing } from "@/i18n/routing";

const schema = z.strictObject({
  locale: z.enum(routing.locales),
  filters: filterSchema,
  query: z.string().trim().min(1).max(queryLimit),
  mode: z.enum(["auto", "catalog", "cached"]).default("auto"),
});
const headers = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  const internalUrl = new URL(request.url);
  // Next.js can resolve the local request with localhost in place of its original Host.
  const host = request.headers.get("host") ?? internalUrl.host;
  const site = URL.parse(`${internalUrl.protocol}//${host}`);
  const origin = request.headers.get("origin");
  if (origin && site?.origin !== origin) {
    return NextResponse.json({ error: "invalid_origin" }, { status: 403, headers });
  }
  const input = schema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "invalid_input" }, { status: 400, headers });
  const { locale, filters, query, mode } = input.data;
  const localRequest = site && loopback.has(site.hostname) && loopback.has(internalUrl.hostname);
  const result = await discover(locale, filters, query, localRequest ? mode : "catalog").catch(reportCatalogError);
  if (!result) return NextResponse.json({ error: "catalog_unavailable" }, { status: 503, headers });
  const { release, historical, current } = result.technical;
  if (release && localRequest && (result.strategy === "semantic" || result.strategy === "grounded")
    && result.answer?.status !== "out_of_scope" && result.answer?.status !== "clarification") {
    result.exhibitionContext = issueContext(release, query, filters, result.gallery.objects.map(({ id }) => id));
  }
  if (release) {
    result.technical.records = await executionRecords(release, locale, historical?.metrics ?? current)
      .catch(reportCatalogError) ?? undefined;
  }
  return NextResponse.json(result, { headers });
}
