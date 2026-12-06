import "server-only";
import { createHmac } from "node:crypto";
import { activeRelease, findCatalogMatches, normalizeQuery, objectsById } from "@/catalog/catalog";
import { facets, type Filters } from "@/catalog/filters";
import type { Locale } from "@/i18n/routing";
import { dimensions, discoveryConfig, embeddingModel, generationModel, promptVersion, schemaVersion, searchVersion } from "./config";
import type { Answer, CachedDiscovery, DiscoveryResult, Metrics, Stage } from "./contracts";
import { resolveReferences, selectPassages, validateAnswer, visitorLanguage } from "./grounding";
import { closeRun, openRun, readCache, reserveAttempt, settleAttempt, writeCache, type Receipt } from "./ledger";
import { discoveryProvider, prepareGeneration, queryFits, type DiscoveryProvider } from "./provider";
import { anchorsForQuery, retrieveEvidence, retrieveVisual, sourceRecords } from "./retrieval";

type Options = { config?: ReturnType<typeof discoveryConfig>; provider?: DiscoveryProvider };
const explanatory = /\b(?:how|why|when|who|where|explain|compare|comparison|difference|differences|versus|vs|come|perche|quando|chi|dove|spiega|confronta|confronto|differenza|differenze|como|por que|quando|quem|onde|explique|compare|comparacao|diferenca|diferencas|funcionava|funciona|inventou)\b/u;
const visualRequest = /^(?:show me|find|browse|search for|what are some|mostrami|cerca|trova|quali oggetti|encontre|mostre|procure|buscar|quais objetos)\b/u;
const timeOrIdentifier = /\d|\b(?:before|after|until|prior|antes|depois|prima|dopo|precede)\b/u;
const genericTitlePrefixes = new Set(["instrum", "tecnolo", "technol", "technic", "diferen", "differe", "compara", "evoluci", "histori", "inventi", "invenco"]);

function relatedTitlePrefixes(query: string) {
  if (timeOrIdentifier.test(query)) return new Set<string>();
  return new Set(query.split(" ").filter((word) => word.length >= 7)
    .map((word) => word.slice(0, 7)).filter((prefix) => !genericTitlePrefixes.has(prefix)));
}

export function discoveryIntent(query: string) {
  const normalized = normalizeQuery(query);
  if (!normalized) return "catalog";
  const request = normalized.match(visualRequest);
  if (request && !normalized.slice(request[0].length).trimStart().match(/^(?:how|why|who|when|where|come|perche|como|por que|quem|quando|onde)\b/u)) return "visual";
  if (query.endsWith("?") || explanatory.test(normalized) || /^(?:did|does|do|is|was|were|can|could|e vero|foi|era|pode)\b/u.test(normalized)) return "grounding";
  return normalized.split(" ").length <= 3 ? "catalog" : "visual";
}

function reportFailure(error: unknown) {
  // Report only a bounded status code. Provider errors can include the original request.
  const status = error && typeof error === "object" && "status" in error && typeof error.status === "number" ? error.status : "unknown";
  const code = error && typeof error === "object" && "code" in error && typeof error.code === "string"
    && /^[A-Z0-9]{5}$/u.test(error.code) ? error.code : status;
  console.warn("Discovery step unavailable.", code);
}

export async function discover(locale: Locale, filters: Filters, input: string, mode: "auto" | "catalog" | "cached", options: Options = {}): Promise<DiscoveryResult> {
  const query = input.normalize("NFC").trim().replace(/\s+/gu, " ");
  const applied = Object.fromEntries(facets.flatMap((facet) => filters[facet] ? [[facet, filters[facet]]] : []));
  const release = await activeRelease() ?? null;
  const metrics: Metrics = { latency: {}, usage: {} };
  const technical: DiscoveryResult["technical"] = { filters: applied, release, current: metrics };
  async function measure<T>(stage: Stage, action: () => T | Promise<T>) {
    const start = performance.now();
    try { return await action(); }
    finally { metrics.latency[stage] = (metrics.latency[stage] ?? 0) + Math.round(performance.now() - start); }
  }
  if (!release) return { strategy: "catalog", gallery: { objects: [], total: 0, pageSize: 12 }, technical };
  const matches = await measure("catalog", () => findCatalogMatches(release, locale, filters, query, mode !== "catalog"));

  async function catalog(state?: DiscoveryResult["state"]): Promise<DiscoveryResult> {
    const objects = await measure("catalog", () => objectsById(release!, locale, matches.ids));
    metrics.catalogIds = objects.map(({ id }) => id);
    return { strategy: mode !== "catalog" && matches.exact ? "exact" : "catalog", state, technical,
      gallery: { objects, total: matches.total, pageSize: matches.pageSize } };
  }

  const intent = discoveryIntent(query);
  const exactIdentifierShape = /^(?:(?:smithsonian:)?(?:nasm|nmah)_[a-z0-9._-]+|(?:deutsches-museum:|dm-)\d+|\d+)$/iu.test(query);
  if (mode === "catalog" || matches.exact || exactIdentifierShape || !normalizeQuery(query)
    || (intent === "catalog" && matches.total > 0) || !queryFits(query)) return catalog();

  const config = options.config ?? discoveryConfig();
  if (!config.cacheSecret) return catalog("unavailable");

  // Keep the existing visual-only cache keys because their retrieval and payload are unchanged.
  const versions = intent === "grounding" ? [promptVersion, schemaVersion] : ["museum-grounding-v3", "discovery-v2"];
  const key = createHmac("sha256", config.cacheSecret).update(JSON.stringify([
    release, locale, applied, query, searchVersion, embeddingModel, dimensions, generationModel, ...versions,
  ])).digest("hex");

  async function semanticResult(value: CachedDiscovery, answer?: Answer, state?: DiscoveryResult["state"]): Promise<DiscoveryResult> {
    // Historical runs retain the full retrieved ranking even if they stored a filtered gallery.
    const rankedIds = value.metrics.visual?.map(({ recordId }) => recordId) ?? value.visualIds;
    const excluded = new Set(answer?.excludedObjectIds);
    const topic = excluded.size ? relatedTitlePrefixes(normalizeQuery(query)) : new Set<string>();
    const objects = answer?.status === "out_of_scope" ? [] : (
      await objectsById(release!, locale, rankedIds)
    ).filter(({ id, title }) => !excluded.has(id)
      || normalizeQuery(title).split(" ").some((word) => topic.has(word.slice(0, 7))));
    return { strategy: value.strategy, state, answer, technical,
      gallery: { objects, total: objects.length, pageSize: matches.pageSize } };
  }

  async function cachedResult() {
    const hit = await measure("cache", () => readCache(key));
    if (!hit) {
      technical.cache = "miss";
      return;
    }
    const value = hit.payload;
    let answer: Answer | undefined;
    if (value.answer) {
      const passages = value.passages ?? [];
      const references = resolveReferences(passages, await sourceRecords(release!, passages.map(({ recordId }) => recordId), locale));
      if (!references) return;
      answer = { ...value.answer, references };
    }
    technical.cache = "hit";
    technical.historical = { createdAt: hit.createdAt.toISOString(), metrics: value.metrics };
    return semanticResult(value, answer);
  }

  try {
    const hit = await cachedResult();
    if (hit) return hit;
    if (!config.enabled) return catalog("unavailable");
    if (mode === "cached") return catalog("ready");
    const run = await openRun(key);
    if (!run) return (await cachedResult()) ?? catalog("busy");
    try {
      // A prior run may have populated the cache between the read and acquisition.
      const completed = await cachedResult();
      if (completed) return completed;

      const provider = options.provider ?? discoveryProvider(config.apiKey);
      async function paid<T>(step: "embedding" | "generation", invoke: (observe: (receipt: Receipt) => void) => Promise<T>) {
        const attempt = await reserveAttempt(run!, step, config.ceiling);
        if (!attempt) return { admitted: false as const };
        let receipt: Receipt = {};
        try {
          const value = await measure(step, () => invoke((observed) => { receipt = observed; }));
          return { admitted: true as const, value };
        } finally {
          if (receipt.usage) metrics.usage[step] = receipt.usage;
          await settleAttempt(attempt, step, receipt);
        }
      }

      const anchor = await anchorsForQuery(release, locale, filters, query);
      const embedding = await paid("embedding", (observe) => {
        metrics.embedding = { model: embeddingModel, dimensions };
        return provider.embed(query, observe);
      });
      if (!embedding.admitted) return catalog("budget");
      const vector = embedding.value;
      if (vector.length !== dimensions || !vector.every(Number.isFinite) || !vector.some(Boolean)) return catalog("unavailable");

      const retrieval = { release, locale, filters, vector, ...anchor };
      const visual = await measure("visual", () => retrieveVisual.invoke(retrieval));
      metrics.visual = visual;
      const visualIds = visual.map(({ recordId }) => recordId);
      const value: CachedDiscovery = { strategy: "semantic", visualIds, metrics };
      if (intent !== "grounding") {
        await writeCache(run, release, value);
        return semanticResult(value);
      }

      const evidence = await measure("evidence", () => retrieveEvidence.invoke(retrieval));
      metrics.evidence = evidence.ranks;
      const candidates = selectPassages(evidence.documents, query);
      if (!candidates.length) {
        const empty: Answer = { status: "insufficient_evidence", claims: [], alternatives: [], excludedObjectIds: [], limitation: "", references: [] };
        return semanticResult(value, empty);
      }

      const visualObjects = await objectsById(release, locale, visualIds);
      try {
        const grounded = await prepareGeneration({
          language: visitorLanguage(locale), query, objects: visualObjects,
        }, candidates);
        if (!grounded) return semanticResult(value, undefined, "generation_unavailable");
        const generation = await paid("generation", (observe) => {
          metrics.generation = { model: generationModel };
          return provider.generate(grounded, observe);
        });
        if (!generation.admitted) return semanticResult(value, undefined, "budget");
        const validated = await measure("validation", () => validateAnswer(
          generation.value, grounded.passages, visualIds, evidence.documents.map(({ metadata }) => metadata),
        ));
        metrics.validation = validated ? (validated.claimsOmitted ? "claims_omitted" : "passed") : "rejected";
        if (!validated) return semanticResult(value, undefined, "generation_unavailable");

        const { answer } = validated;
        const { references, ...output } = answer;
        metrics.cited = references.map(({ id, recordId }) => ({ id, recordId }));
        const complete: CachedDiscovery = { strategy: "grounded", visualIds, answer: output, metrics,
          passages: references.map(({ id, recordId, field, excerpt }) => ({ id, recordId, field, text: excerpt })) };
        await writeCache(run, release, complete);
        return semanticResult(complete, answer);
      } catch (error) {
        reportFailure(error);
        return semanticResult(value, undefined, "generation_unavailable");
      }
    } finally {
      await closeRun(run).catch(reportFailure);
    }
  } catch (error) {
    reportFailure(error);
    return catalog("unavailable");
  }
}
