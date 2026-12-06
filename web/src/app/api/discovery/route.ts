import type { NextRequest } from "next/server";
import { z } from "zod";
import { reportCatalogError } from "@/catalog/catalog";
import { filterSchema, queryLimit } from "@/catalog/filters";
import { discoveryConfig } from "@/discovery/config";
import { publicPost } from "@/discovery/public-request";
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

export const maxDuration = 80;

export async function POST(request: NextRequest) {
  const deadline = Date.now() + 72_000;
  const access = await publicPost(request);
  if (access.error) return access.error;
  const { input, reply, site, visitor, admission } = access;
  const parsed = schema.safeParse(input);
  if (!parsed.success) return reply({ error: "invalid_input" }, 400);
  const { locale, filters, query, mode } = parsed.data;
  const config = discoveryConfig(site.local);
  const cacheAllowed = admission === "allowed" || (!config.enabled && !config.cacheSecret);
  const result = await discover(locale, filters, query, mode, { config, visitor, cacheAllowed, deadline }).catch(reportCatalogError);
  if (!result) return reply({ error: "catalog_unavailable" }, 503);
  const { release, historical, current } = result.technical;
  if (release && (result.strategy === "semantic" || result.strategy === "grounded")
    && result.answer?.status !== "out_of_scope" && result.answer?.status !== "clarification") {
    result.exhibitionContext = issueContext(release, query, filters, result.gallery.objects.map(({ id }) => id), config.cacheSecret);
  }
  if (release) {
    result.technical.records = await executionRecords(release, locale, historical?.metrics ?? current)
      .catch(reportCatalogError) ?? undefined;
  }
  return reply(result);
}
