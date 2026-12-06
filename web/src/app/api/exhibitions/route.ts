import type { NextRequest } from "next/server";
import { reportCatalogError } from "@/catalog/catalog";
import { discoveryConfig } from "@/discovery/config";
import { publicPost } from "@/discovery/public-request";
import { exhibitionInputSchema, translationInputSchema } from "@/exhibitions/contracts";
import { createExhibition, exhibitionMetrics, translateExhibition } from "@/exhibitions/service";

export const maxDuration = 80;

export async function POST(request: NextRequest) {
  const deadline = Date.now() + 72_000;
  const access = await publicPost(request);
  if (access.error) return access.error;
  const { input, reply, site, visitor, admission } = access;
  const parsed = exhibitionInputSchema.or(translationInputSchema).safeParse(input);
  if (!parsed.success) return reply({ error: "invalid_input" }, 400);
  const config = discoveryConfig(site.local);
  const options = { config, visitor, deadline, cacheAllowed: admission === "allowed" || (!config.enabled && !config.cacheSecret) };
  const result = await ("visit" in parsed.data ? translateExhibition(parsed.data.visit, parsed.data.locale, options)
    : createExhibition(parsed.data, options)).catch(reportCatalogError);
  if (!result) return reply({ error: "unavailable" }, 503);
  await exhibitionMetrics(result, parsed.data.locale).catch(reportCatalogError);
  return reply(result);
}
