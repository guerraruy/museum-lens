"use client";

import { BookOpen, ChevronDown, ExternalLink as ExternalIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { facets, queryLimit } from "@/catalog/filters";
import type { DiscoveryResult, Metrics, Reference, Stage } from "@/discovery/contracts";
import { Link } from "@/i18n/navigation";
import { ExternalLink } from "./external-link";

const stages: Stage[] = ["catalog", "cache", "embedding", "visual", "evidence", "generation", "validation"];

function ExecutionMetrics({ metrics }: { metrics: Metrics }) {
  const t = useTranslations("Discovery");
  const format = useFormatter();
  const evidence = metrics.evidence?.filter((item) => item.role === "evidence_only");
  const illustratedEvidence = metrics.evidence?.filter((item) => item.role === "visual");
  function list(label: string, records: { recordId: string; similarity?: number }[]) {
    return (
      <div>
        <dt>{label}</dt>
        <dd>{records.length ? records.map(({ recordId, similarity }) =>
          `${recordId}${similarity === undefined ? "" : ` (${format.number(similarity, { maximumFractionDigits: 3 })})`}`).join(" · ") : t("none")}</dd>
      </div>
    );
  }
  return (
    <dl className="discovery-metrics">
      {metrics.embedding && <div><dt>{t("embeddingModel")}</dt><dd>{metrics.embedding.model} · {t("dimensions", { count: metrics.embedding.dimensions })}</dd></div>}
      {metrics.generation && <div><dt>{t("generativeModel")}</dt><dd>{metrics.generation.model}</dd></div>}
      {metrics.catalogIds && list(t("catalogObjects"), metrics.catalogIds.map((recordId) => ({ recordId })))}
      {metrics.visual && list(t("retrievedVisual"), metrics.visual)}
      {illustratedEvidence && list(t("retrievedObjectEvidence"), illustratedEvidence)}
      {evidence && list(t("retrievedComplementary"), evidence)}
      {metrics.cited && <div><dt>{t("citedEvidence")}</dt><dd>{metrics.cited.length
        ? metrics.cited.map(({ id, recordId }) => `${id} · ${recordId}`).join(" / ") : t("none")}</dd></div>}
      <div><dt>{t("latency")}</dt><dd className="discovery-timings">
        {stages.flatMap((stage) => metrics.latency[stage] === undefined ? [] :
          <span key={stage}>{t(`stages.${stage}`)} {t("milliseconds", { count: metrics.latency[stage] })}</span>)}
      </dd></div>
      {(["embedding", "generation"] as const).map((stage) => {
        const usage = metrics.usage[stage];
        return usage && (
          <div key={stage}><dt>{t("tokenUsage", { stage: t(`stages.${stage}`) })}</dt>
            <dd>{t("tokenInput", { count: usage.input })}
              {usage.output !== undefined && ` · ${t("tokenOutput", { count: usage.output })}`}
              {usage.cachedInput !== undefined && ` · ${t("tokenCached", { count: usage.cachedInput })}`}
              {usage.cacheWriteInput !== undefined && ` · ${t("tokenWritten", { count: usage.cacheWriteInput })}`}
            </dd>
          </div>
        );
      })}
      {metrics.validation && <div><dt>{t("referenceValidation")}</dt><dd>{t(metrics.validation)}</dd></div>}
    </dl>
  );
}

export function DiscoveryDetails({ result }: { result: DiscoveryResult }) {
  const t = useTranslations("Discovery");
  const catalog = useTranslations("Catalog");
  const format = useFormatter();
  const technical = result.technical;
  const filters = facets.flatMap((facet) => {
    const value = technical.filters[facet];
    return value ? `${catalog(`facets.${facet}`)} · ${catalog(`choices.${value}`)}` : [];
  });
  return (
    <details className="discovery-technical">
      <summary><span>{t("technical")}</span><ChevronDown size={16} aria-hidden /></summary>
      <div className="discovery-technical-body">
        <dl className="discovery-metrics">
          <div><dt>{t("strategy")}</dt><dd>{t(`strategies.${result.strategy}`)}</dd></div>
          <div><dt>{t("appliedFilters")}</dt><dd>{filters.join(" / ") || t("none")}</dd></div>
          {technical.cache && <div><dt>{t("cache")}</dt><dd>{t(`cacheState.${technical.cache}`)}</dd></div>}
        </dl>
        <h3>{t("currentMetrics")}</h3>
        <ExecutionMetrics metrics={technical.current} />
        {technical.historical && <>
          <h3>{t("cachedMetrics", { date: format.dateTime(new Date(technical.historical.createdAt), { dateStyle: "medium", timeStyle: "short" }) })}</h3>
          <ExecutionMetrics metrics={technical.historical.metrics} />
        </>}

      </div>
    </details>
  );
}

function ClaimSource({ references }: { references: Reference[] }) {
  const t = useTranslations("Discovery");
  const source = references[0];
  return (
    <details className="discovery-source">
      <summary>
        <span>{source.localizedTitle ?? t("sourceRecord", { id: source.sourceId })}
          <small>{source.institution} · {t(`sourceLanguages.${source.language}`)}</small>
        </span>
        <ChevronDown size={16} aria-hidden />
      </summary>
      <div className="discovery-source-body">
        <p><strong>{t("originalTitle")}</strong> <span lang={source.language}>{source.originalTitle}</span></p>
        <p>{t("sourceRecord", { id: source.sourceId })} · {source.institution} · {t(`sourceLanguages.${source.language}`)}</p>
        {references.map(({ id, excerpt, field }) => (
          <figure key={id}><blockquote lang={source.language}>{excerpt}</blockquote><figcaption>{field}</figcaption></figure>
        ))}
        <p>{source.credit && <>{source.credit} · </>}
          <ExternalLink className="text-link" href={source.licenseUrl}>{source.license}</ExternalLink>
        </p>
        <div className="discovery-actions">
          <ExternalLink className="text-link" href={source.url}>{t("visitSource")}<ExternalIcon size={14} aria-hidden /></ExternalLink>
          {source.datasetDoi && <ExternalLink className="text-link" href={source.datasetDoi}>{t("datasetDoi")}<ExternalIcon size={14} aria-hidden /></ExternalLink>}
        </div>
      </div>
    </details>
  );
}

export function DiscoveryNotes({
  result, query, search, searchCatalog, retry, browse,
}: {
  result: DiscoveryResult;
  query: string;
  search: (term: string) => void;
  searchCatalog: () => void;
  retry: () => void;
  browse: () => void;
}) {
  const t = useTranslations("Discovery");
  const { answer, state } = result;
  const references = new Map(answer?.references.map((reference) => [reference.id, reference]));
  const hasClaims = answer?.status === "answered" || answer?.status === "partial";
  const style = hasClaims ? "discovery-answer" : "discovery-status";
  if (!state && !answer) return null;
  return (
    <section className={style} aria-labelledby="discovery-note-title" aria-live="polite">
      <div className="discovery-note-heading"><BookOpen size={19} aria-hidden />
        <h3 id="discovery-note-title">{state ? t(`states.${state}.title`) : t(`answers.${answer!.status}.title`)}</h3></div>
      {state && <p>{t(`states.${state}.body`)}</p>}
      {answer && hasClaims && (
        <ul className="discovery-claims">
          {answer.claims.map((claim, index) => {
            const sources = new Map<string, Reference[]>();
            for (const id of claim.evidenceIds) {
              const reference = references.get(id);
              if (!reference) continue;
              sources.set(reference.recordId, [...(sources.get(reference.recordId) ?? []), reference]);
            }
            return (
              <li key={index}>
                <p>{claim.text}</p>
                <ul className="discovery-sources" aria-label={t("sources")}>
                  {[...sources].map(([recordId, passages]) =>
                    <li key={recordId}><ClaimSource references={passages} /></li>)}
                </ul>
              </li>
            );
          })}
        </ul>
      )}
      {answer?.status === "partial" && <p className="discovery-limitation">
        <strong>{t("limitations")}</strong> {answer.limitation || t("omittedClaims")}
      </p>}
      {answer && !hasClaims && <p>{t(`answers.${answer.status as "clarification" | "out_of_scope" | "insufficient_evidence"}.body`)}</p>}
      {answer?.status === "clarification" && <div className="discovery-actions">
        {answer.alternatives.map(({ label, recordIds }) => {
          const detail = ` — ${label.slice(0, 85)}`;
          const refinement = query.slice(0, queryLimit - detail.length).trimEnd() + detail;
          return <button type="button" className="museum-chip" key={recordIds.join(",")}
            onClick={() => search(refinement)}>{label}</button>;
        })}
      </div>}
      {(state || (answer && !hasClaims)) && <div className="discovery-actions">
        {(state === "busy" || state === "ready") && <button className="museum-button" type="button" onClick={retry}>{t(state === "ready" ? "runDiscovery" : "retry")}</button>}
        {result.strategy !== "exact" && result.strategy !== "catalog" &&
          <button className="museum-button" type="button" onClick={searchCatalog}>{t("useCatalog")}</button>}
        <Link className="text-link" href="/explore" onClick={browse}>{t("browse")}</Link>
      </div>}
    </section>
  );
}
