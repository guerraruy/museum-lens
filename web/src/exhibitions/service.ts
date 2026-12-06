import "server-only";
import { createHmac } from "node:crypto";
import { activeRelease, facetParameters, filteredObjectsById, findCatalogMatches, objectsById } from "@/catalog/catalog";
import { facets, type Filters } from "@/catalog/filters";
import type { CatalogObject } from "@/catalog/types";
import { dimensions, discoveryConfig, embeddingModel, exhibitionLimits, generationModel, searchVersion } from "@/discovery/config";
import type { Metrics } from "@/discovery/contracts";
import { resolveReferences, visitorLanguage, type Passage } from "@/discovery/grounding";
import { closeRun, measureRun, openRun, paidStep, readCache, readVisit, writeCache, type Payment } from "@/discovery/ledger";
import { discoveryProvider, queryFits, type DiscoveryOptions } from "@/discovery/provider";
import { canonicalQuery, queryEmbedding } from "@/discovery/query-embedding";
import { anchorsForQuery, executionRecords, retrieveEvidence, retrieveVisual, sourceRecords } from "@/discovery/retrieval";
import type { Locale } from "@/i18n/routing";
import { verifyContext } from "./context";
import type { ExhibitionInput, ExhibitionResult, Narrative } from "./contracts";
import { assembleTour, compatibleExhibitionPromptVersion, exhibitionPromptVersion, exhibitionSchemaVersion, prepareExhibition, prepareTranslation, validateExhibition } from "./generation";

type CachedExhibition = {
  narrative: Narrative;
  shortened?: boolean;
  ids: string[];
  passages: Passage[];
  metrics: Metrics;
  filters: Omit<Filters, "page">;
};

export const exhibitionReservation = exhibitionLimits.input * 138 + exhibitionLimits.output * 550;

function digest(secret: string, data: unknown[]) {
  return createHmac("sha256", secret).update(JSON.stringify(data)).digest("hex");
}

function narrativeKey(secret: string, visit: string, locale: Locale) {
  return digest(secret, ["exhibition-narrative", visit, locale]);
}

function keys(
  secret: string, release: string, input: ExhibitionInput, ids: string[], narrowContext: boolean,
  promptVersion = exhibitionPromptVersion,
) {
  const visit = digest(secret, ["personalized-exhibition", release, facetParameters({ ...input.filters, page: 1 }), input.topic, ids,
    searchVersion, embeddingModel, dimensions, generationModel, promptVersion, exhibitionSchemaVersion,
    ...(narrowContext ? ["focused-evidence-v2"] : [])]);
  return { visit, key: narrativeKey(secret, visit, input.locale) };
}

async function restore(release: string, locale: Locale, value: CachedExhibition, technical: ExhibitionResult["technical"]) {
  const selection = await objectsById(release, locale, value.ids);
  const references = resolveReferences(value.passages,
    await sourceRecords(release, value.passages.map(({ recordId }) => recordId), locale));
  if (!references || selection.length !== value.ids.length) return;
  const tour = assembleTour(value.narrative, selection, references, value.shortened);
  if (!tour && value.narrative.status === "tour") return;
  return { state: value.narrative.status, tour, selection, technical, limitation: value.narrative.limitation };
}

export async function exhibitionMetrics(result: ExhibitionResult, locale: Locale) {
  const { release, historical, current } = result.technical;
  if (release) result.technical.records = await executionRecords(release, locale, historical?.metrics ?? current);
  return result;
}

export async function getPersonalVisit(
  visit: string, locale: Locale, { cacheSecret } = discoveryConfig(),
): Promise<ExhibitionResult | undefined> {
  if (!cacheSecret || !/^[a-f0-9]{64}$/u.test(visit)) return;
  const release = await activeRelease();
  if (!release) return;
  const current: Metrics = { latency: {}, usage: {} };
  const entries = await measureRun(current)("cache", () => readVisit<CachedExhibition>(visit, release));
  const localized = entries.find((entry) => entry.locale === locale && entry.payload.narrative.status === "tour");
  const entry = localized ?? entries.find(({ payload }) => payload.narrative.status === "tour");
  if (!entry) return;
  const technical: ExhibitionResult["technical"] = {
    release, current, filters: entry.payload.filters, cache: localized ? "hit" : "miss",
  };
  if (localized) {
    technical.historical = { createdAt: entry.createdAt.toISOString(), metrics: entry.payload.metrics };
    const result = await restore(release, locale, entry.payload, technical);
    return result && exhibitionMetrics({ ...result, visit }, locale);
  }
  const selection = await objectsById(release, locale, entry.payload.narrative.stages.map(({ objectId }) => objectId));
  const passages = entry.payload.passages;
  const references = resolveReferences(passages, await sourceRecords(release, passages.map(({ recordId }) => recordId), locale));
  if (!references || selection.length !== entry.payload.narrative.stages.length) return;
  return { visit, state: "translation", selection, technical };
}

export async function createExhibition(input: ExhibitionInput, options: DiscoveryOptions = {}): Promise<ExhibitionResult> {
  const { locale, context } = input;
  const topic = canonicalQuery(input.topic);
  const filters = { ...input.filters, page: 1 };
  const applied = Object.fromEntries(facets.flatMap((facet) => filters[facet] ? [[facet, filters[facet]]] : []));
  const release = await activeRelease() ?? null;
  const current: Metrics = { latency: {}, usage: {} };
  const technical: ExhibitionResult["technical"] = { release, filters: applied, current };
  const measure = measureRun(current);
  let selection: CatalogObject[] = [];
  const fallback = (state: ExhibitionResult["state"]): ExhibitionResult => ({ state, selection, technical });
  if (!release) return fallback("unavailable");

  const config = options.config ?? discoveryConfig();
  if (context) {
    if (!verifyContext(config.cacheSecret, release, topic, filters, context)) return fallback("invalid_context");
    selection = await measure("catalog", () => filteredObjectsById(release, locale, context.ids, filters));
    if (selection.length !== context.ids.length) return fallback("invalid_context");
    current.catalogIds = selection.map(({ id }) => id);
  }
  const narrowContext = Boolean(context && context.ids.length <= 3);
  const { visit, key } = keys(config.cacheSecret, release, { ...input, topic }, context?.ids ?? [], narrowContext);
  async function cached(includeCompatible = false): Promise<ExhibitionResult | undefined> {
    let savedVisit = visit;
    let entry = await measure("cache", () => readCache<CachedExhibition>(key));
    if (!entry && includeCompatible) {
      const prior = keys(config.cacheSecret, release!, { ...input, topic }, context?.ids ?? [],
        narrowContext, compatibleExhibitionPromptVersion);
      entry = await measure("cache", () => readCache<CachedExhibition>(prior.key));
      savedVisit = prior.visit;
    }
    technical.cache = entry ? "hit" : "miss";
    if (!entry) return;
    technical.historical = { createdAt: entry.createdAt.toISOString(), metrics: entry.payload.metrics };
    const restored = await restore(release!, locale, entry.payload, technical);
    if (restored) return { ...restored, visit: restored.tour ? savedVisit : undefined };
    technical.cache = "miss";
    delete technical.historical;
  }

  async function catalogFallback(state: ExhibitionResult["state"]) {
    if (!selection.length) {
      selection = await measure("catalog", async () => {
        const matches = await findCatalogMatches(release!, locale, filters, topic, true);
        return objectsById(release!, locale, matches.ids);
      });
      current.catalogIds = selection.map(({ id }) => id);
    }
    return fallback(state);
  }

  try {
    if (options.cacheAllowed === false) return catalogFallback("unavailable");
    if (config.cacheSecret) {
      const hit = await cached(true);
      if (hit) return hit;
    }
    if (!config.enabled) return catalogFallback("disabled");
    if (!queryFits(topic)) return catalogFallback("insufficient_evidence");
    const run = await openRun(key, config.scope);
    if (!run) return await cached() ?? catalogFallback("busy");

    try {
      const completed = await cached();
      if (completed) return completed;
      const provider = options.provider ?? discoveryProvider(config.apiKey);
      const payment: Payment = { config, operation: run, kind: "exhibition", visitor: options.visitor, deadline: options.deadline };
      const embedding = await queryEmbedding(release, topic, payment, provider, current, exhibitionReservation);
      if ("state" in embedding) return catalogFallback(embedding.state);
      const anchor = await anchorsForQuery(release, locale, filters, topic);
      const retrieval = { release, locale, filters, vector: embedding.vector, ...anchor };
      const visual = await measure("visual", () => retrieveVisual.invoke(retrieval));
      current.visual = visual;
      const carried = selection.map(({ id }) => id);
      const ids = [...new Set([...carried, ...visual.map(({ recordId }) => recordId)])].slice(0, 12);
      selection = await objectsById(release, locale, ids);
      if (selection.length < 2) return fallback("insufficient_evidence");
      const evidence = await measure("evidence", () => retrieveEvidence.invoke(retrieval));
      current.evidence = evidence.ranks;
      const prepared = await prepareExhibition(topic, visitorLanguage(locale), selection, evidence.documents, narrowContext);
      if (!prepared) return fallback("insufficient_evidence");
      const generation = await paidStep(run, "generation", payment, current, (observe) => {
        current.generation = { model: generationModel };
        return provider.generate({ ...prepared, name: "museum_exhibition", outputLimit: exhibitionLimits.output }, observe);
      }, exhibitionReservation);
      if (!generation.admitted) return fallback(generation.state);
      const checked = await measure("validation", () => validateExhibition(
        generation.value, prepared.passages, prepared.objectIds, evidence.documents.map(({ metadata }) => metadata), true,
      ));
      current.validation = checked ? (checked.shortened ? "claims_omitted" : "passed") : "rejected";
      if (!checked) return fallback("generation_unavailable");
      const { narrative, references, shortened } = checked;
      current.cited = references.map(({ id, recordId }) => ({ id, recordId }));
      if (narrative.status === "out_of_scope") selection = [];
      const citedIds = new Set(references.map(({ id }) => id));
      const tour = assembleTour(narrative, selection, references, shortened);
      const value: CachedExhibition = {
        narrative, shortened, ids: selection.map(({ id }) => id), metrics: current, filters: applied,
        passages: prepared.passages.filter(({ id }) => citedIds.has(id)).map(({ id, recordId, field, text }) =>
          ({ id, recordId, field, text })),
      };
      const saved = await writeCache(run, release, value, tour ? 7 : 1, { digest: visit, locale });
      return { ...fallback(narrative.status), tour, visit: saved && tour ? visit : undefined, limitation: narrative.limitation };
    } finally {
      await closeRun(run);
    }
  } catch (error) {
    const status = error && typeof error === "object" && "status" in error && typeof error.status === "number" ? error.status : "unknown";
    console.warn("Exhibition step unavailable.", status);
    return catalogFallback(current.generation ? "generation_unavailable" : "unavailable");
  }
}

export async function translateExhibition(visit: string, locale: Locale, options: DiscoveryOptions = {}): Promise<ExhibitionResult> {
  const config = options.config ?? discoveryConfig();
  const prior = options.cacheAllowed !== false && await getPersonalVisit(visit, locale, config);
  const empty: ExhibitionResult = {
    state: "unavailable", selection: [], technical: { release: null, current: { latency: {}, usage: {} }, filters: {} },
  };
  if (!prior || !prior.technical.release) return empty;
  const release = prior.technical.release;
  if (prior.tour) return prior;
  const { technical, selection } = prior;
  const { current } = technical;
  const fallback = (state: ExhibitionResult["state"]): ExhibitionResult => ({ ...prior, state });
  if (!config.enabled) return fallback("disabled");

  const key = narrativeKey(config.cacheSecret, visit, locale);
  const run = await openRun(key, config.scope);
  if (!run) return await getPersonalVisit(visit, locale, config).then((result) => result?.tour ? result : fallback("busy"));
  const measure = measureRun(current);
  try {
    const entries = await measure("cache", () => readVisit<CachedExhibition>(visit, release));
    const localized = entries.find((entry) => entry.locale === locale && entry.payload.narrative.status === "tour");
    if (localized) return await getPersonalVisit(visit, locale, config) ?? fallback("unavailable");
    const original = entries.find(({ payload }) => payload.narrative.status === "tour")?.payload;
    if (!original || selection.length !== original.narrative.stages.length) return fallback("unavailable");
    const records = await sourceRecords(release, original.passages.map(({ recordId }) => recordId), locale);
    const byId = new Map(records.map((record) => [record.recordId, record]));
    const passages = original.passages.flatMap((passage) => {
      const record = byId.get(passage.recordId);
      return record ? [{ ...passage, sourceTitle: record.title, role: record.role }] : [];
    });
    const prepared = await prepareTranslation(visitorLanguage(locale), original.narrative.title, selection, passages);
    if (!prepared) return fallback("generation_unavailable");
    const provider = options.provider ?? discoveryProvider(config.apiKey);
    const payment: Payment = { config, operation: run, kind: "exhibition", visitor: options.visitor, deadline: options.deadline };
    const generation = await paidStep(run, "generation", payment, current, (observe) => {
      current.generation = { model: generationModel };
      return provider.generate({ ...prepared, name: "museum_exhibition", outputLimit: exhibitionLimits.output }, observe);
    }, exhibitionReservation);
    if (!generation.admitted) return fallback(generation.state);
    const ids = selection.map(({ id }) => id);
    const checked = await measure("validation", () => {
      const result = validateExhibition(generation.value, prepared.passages, ids,
        records);
      if (result?.narrative.status === "tour" && result.narrative.stages.length === ids.length
        && result.narrative.stages.every(({ objectId }, index) => ids[index] === objectId)) return result;
    });
    current.validation = checked ? "passed" : "rejected";
    if (!checked) return fallback("generation_unavailable");
    const { narrative, references } = checked;
    const tour = assembleTour(narrative, selection, references);
    current.cited = references.map(({ id, recordId }) => ({ id, recordId }));
    const saved = await writeCache(run, release, { narrative, ids, metrics: current, filters: technical.filters,
      passages: references.map(({ id, recordId, field, excerpt }) => ({ id, recordId, field, text: excerpt })),
    } satisfies CachedExhibition, 7, { digest: visit, locale });
    return { ...fallback("tour"), tour, visit: saved && tour ? visit : undefined };
  } catch {
    return fallback("generation_unavailable");
  } finally {
    await closeRun(run);
  }
}
