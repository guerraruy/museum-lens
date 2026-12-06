import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { facetParameters } from "@/catalog/catalog";
import type { Filters } from "@/catalog/filters";
import { discoveryConfig } from "@/discovery/config";
import { canonicalQuery } from "@/discovery/query-embedding";
import type { ExhibitionContext } from "./contracts";

function sign(secret: string, release: string, topic: string, filters: Filters, ids: string[]) {
  return createHmac("sha256", secret).update(JSON.stringify([
    "discovery-to-exhibition-v1", release, canonicalQuery(topic), facetParameters(filters), ids,
  ])).digest("hex");
}

export function issueContext(release: string, query: string, filters: Filters, ids: string[],
  cacheSecret = discoveryConfig().cacheSecret) {
  if (!cacheSecret || !ids.length) return;
  return { ids, signature: sign(cacheSecret, release, query, filters, ids) };
}

export function verifyContext(secret: string, release: string, topic: string, filters: Filters, context: ExhibitionContext) {
  return Boolean(secret) && timingSafeEqual(Buffer.from(context.signature, "hex"),
    Buffer.from(sign(secret, release, topic, filters, context.ids), "hex"));
}
