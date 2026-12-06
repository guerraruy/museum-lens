"use client";

import { ChevronDown, Workflow } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { facets } from "@/catalog/filters";
import type { DiscoveryResult, ExecutionRecord, Metrics, Stage } from "@/discovery/contracts";

const stages: Stage[] = ["catalog", "cache", "vector_cache", "embedding", "visual", "evidence", "generation", "validation"];

function measuredStages(metrics: Metrics) {
  return stages.flatMap((stage) => {
    const duration = metrics.latency[stage];
    return duration === undefined ? [] : [{ stage, duration }];
  });
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return <div><dt>{label}</dt><dd>{children}</dd></div>;
}

function ExecutionStages({ metrics, exhibition }: { metrics: Metrics; exhibition: boolean }) {
  const t = useTranslations("Discovery");
  const measured = measuredStages(metrics);
  if (!measured.length) return null;
  const longest = Math.max(...measured.map(({ duration }) => duration));
  return (
    <div className="rag-stages">
      <section className="rag-section">
        <h4>{t("panel.pipeline")}</h4>
        <ol className="rag-flow" role="list">
          {measured.map(({ stage, duration }) => (
            <li key={stage}>
              <span className="rag-stage-node" aria-hidden />
              <div><strong>{t(`stages.${stage}`)}</strong><p>{t(exhibition && stage === "generation" ? "panel.exhibitionGeneration" : `panel.steps.${stage}`)}</p></div>
              <span className="rag-number">{t("milliseconds", { count: duration })}</span>
            </li>
          ))}
        </ol>
      </section>
      <section className="rag-section">
        <h4>{t("panel.performance")}</h4>
        <p className="rag-caption">{t("panel.performanceNote")}</p>
        <dl className="rag-bars">
          {measured.map(({ stage, duration }) => (
            <div key={stage}>
              <dt>{t(`stages.${stage}`)}</dt>
              <dd>
                <span className="rag-bar-track" aria-hidden>
                  <span className="rag-bar" style={{ inlineSize: longest ? `${duration / longest * 100}%` : 0 }} />
                </span>
                <span className="rag-number">{t("milliseconds", { count: duration })}</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}

function TokenUsage({ usage }: { usage: Metrics["usage"] }) {
  const t = useTranslations("Discovery.panel");
  const format = useFormatter();
  const { embedding, generation } = usage;
  if (!embedding && !generation) return null;
  const tokenRows = [
    { label: t("embeddingInput"), value: embedding?.input },
    { label: t("generationInput"), value: generation?.input },
    { label: t("generationOutput"), value: generation?.output },
    { label: t("cachedInput"), value: generation?.cachedInput },
    { label: t("cacheWrites"), value: generation?.cacheWriteInput },
  ];
  return (
    <section className="rag-section">
      <h4>{t("tokens")}</h4>
      <dl className="rag-facts rag-tokens">
        {tokenRows.map(({ label, value }) => value !== undefined && (
          <Fact key={label} label={label}><span className="rag-number">{format.number(value)}</span></Fact>
        ))}
      </dl>
      {(generation?.cachedInput !== undefined || generation?.cacheWriteInput !== undefined) &&
        <p className="rag-caption">{t("tokenCacheNote")}</p>}
    </section>
  );
}

type RecordRow = { recordId: string; rank?: number; similarity?: number; passages?: string[] };

function RetrievalRecords({ metrics, records }: { metrics: Metrics; records?: Record<string, ExecutionRecord> }) {
  const t = useTranslations("Discovery");
  const format = useFormatter();
  const citations = new Map<string, string[]>();
  for (const { id, recordId } of metrics.cited ?? []) {
    citations.set(recordId, [...(citations.get(recordId) ?? []), id]);
  }
  const evidence = metrics.evidence?.map((row, index) => ({ ...row, rank: index + 1 }));
  const evidenceById = new Map(evidence?.map((row) => [row.recordId, row]));
  const groups: { label: string; rows?: RecordRow[] }[] = [
    { label: t("catalogObjects"), rows: metrics.catalogIds?.map((recordId, index) => ({ recordId, rank: index + 1 })) },
    { label: t("retrievedVisual"), rows: metrics.visual?.map((row, index) => ({ ...row, rank: index + 1 })) },
    { label: t("retrievedObjectEvidence"), rows: evidence?.filter(({ role }) => role === "visual") },
    { label: t("retrievedComplementary"), rows: evidence?.filter(({ role }) => role === "evidence_only") },
    { label: t("citedEvidence"), rows: metrics.cited && [...citations].map(([recordId, passages]) =>
      ({ ...evidenceById.get(recordId), recordId, passages })) },
  ];
  if (!groups.some(({ rows }) => rows)) return null;
  return (
    <section className="rag-section rag-records">
      <h4>{t("panel.records")}</h4>
      {(metrics.visual || metrics.evidence) && <p className="rag-caption">{t("panel.similarityNote")}</p>}
      <div className="rag-record-groups">
        {groups.map(({ label, rows }) => rows && (
          <details className="rag-record-group" key={label}>
            <summary><span>{label}</span><span className="rag-group-count rag-number">{format.number(rows.length)}</span>
              <ChevronDown size={16} aria-hidden />
            </summary>
            {rows.length ? (
              <ol className="rag-record-list" role="list" aria-label={label}>
                {rows.map(({ recordId, rank, similarity, passages }) => {
                  const record = records?.[recordId];
                  const title = record?.localizedTitle || record?.originalTitle;
                  const original = Boolean(record?.originalTitle && !record.localizedTitle);
                  const cited = citations.has(recordId);
                  return (
                    <li key={recordId}>
                      <div className="rag-rank rag-number">
                        {rank !== undefined && <><span className="sr-only">{t("panel.rank", { rank })}</span><span aria-hidden>{rank}</span></>}
                      </div>
                      <div className="rag-record-title">
                        <strong lang={original ? record?.originalLanguage : undefined}>{title || recordId}</strong>
                        {record && <small>{record.institution}{original && ` · ${t("panel.originalTitleFallback")}`}</small>}
                        {title && <code>{recordId}</code>}
                        {passages && <small>{t("panel.passageIds", { ids: passages.join(" · ") })}</small>}
                      </div>
                      <div className="rag-record-values">
                        {similarity !== undefined && (
                          <span className="rag-number">
                            <span className="sr-only">{t("panel.cosine")}</span>
                            {format.number(similarity, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                          </span>
                        )}
                        {metrics.cited !== undefined && <small className={cited ? "rag-cited" : undefined}>
                          {t(cited ? "panel.cited" : "panel.uncited")}
                        </small>}
                      </div>
                    </li>
                  );
                })}
              </ol>
            ) : <p className="rag-empty">{t("none")}</p>}
          </details>
        ))}
      </div>
    </section>
  );
}

export function DiscoveryDetails({ result, exhibition }: {
  result: Pick<DiscoveryResult, "technical"> & Partial<Pick<DiscoveryResult, "strategy" | "answer" | "state">>;
  exhibition?: { title: string; response: string };
}) {
  const t = useTranslations("Discovery");
  const catalog = useTranslations("Catalog");
  const format = useFormatter();
  const { technical, strategy, answer, state } = result;
  const { historical, current } = technical;
  const metrics = historical?.metrics ?? current;
  const currentSteps = historical ? measuredStages(current) : [];
  const filters = facets.flatMap((facet) => {
    const value = technical.filters[facet];
    return value ? `${catalog(`facets.${facet}`)} · ${catalog(`choices.${value}`)}` : [];
  });
  const response = exhibition?.response ?? (state ? t(`states.${state}.title`) : answer ? t(`answers.${answer.status}.title`)
    : t(strategy === "semantic" ? "panel.visualResponse" : "panel.catalogResponse"));

  return (
    <details className="discovery-technical">
      <summary className="rag-toggle">
        <span className="rag-toggle-icon"><Workflow size={19} aria-hidden /></span>
        <span><strong>{exhibition?.title ?? t(strategy === "grounded" ? "technical" : "panel.searchTitle")}</strong>
          <small>{t("panel.subtitle")}</small></span>
        <ChevronDown size={18} className="rag-chevron" aria-hidden />
      </summary>
      <div className="rag-body">
        <dl className="rag-facts">
          {strategy && <Fact label={t("strategy")}>{t(`strategies.${strategy}`)}</Fact>}
          <Fact label={t("panel.response")}>{response}</Fact>
          <Fact label={t("cache")}>{technical.cache ? t(`cacheState.${technical.cache}`) : t("panel.cacheNotChecked")}</Fact>
        </dl>
        {filters.length > 0 && <p className="rag-caption"><strong>{t("appliedFilters")}</strong> {filters.join(" / ")}</p>}
        {currentSteps.length > 0 && (
          <section className="rag-current">
            <h3>{t("panel.currentLookup")}</h3>
            <dl>{currentSteps.map(({ stage, duration }) => (
              <Fact key={stage} label={t(`stages.${stage}`)}><span className="rag-number">{t("milliseconds", { count: duration })}</span></Fact>
            ))}</dl>
          </section>
        )}
        <div className="rag-execution">
          <h3>{historical ? t("cachedMetrics", { date: format.dateTime(new Date(historical.createdAt), { dateStyle: "medium", timeStyle: "short" }) })
            : t("currentMetrics")}</h3>
          {(metrics.embedding || metrics.generation || metrics.validation) && (
            <dl className="rag-facts">
              {metrics.embedding && <Fact label={t("embeddingModel")}>
                <code>{metrics.embedding.model}</code><small>{t("dimensions", { count: metrics.embedding.dimensions })}</small>
                {metrics.embedding.reused && <small>{t("panel.vectorReused")}</small>}
              </Fact>}
              {metrics.generation && <Fact label={t("generativeModel")}><code>{metrics.generation.model}</code></Fact>}
              {metrics.validation && <Fact label={t("referenceValidation")}>{t(`panel.validation.${metrics.validation}`)}</Fact>}
            </dl>
          )}
          {metrics.validation && <p className="rag-caption rag-validation">{t(metrics.validation)}</p>}
          <ExecutionStages metrics={metrics} exhibition={Boolean(exhibition)} />
          <TokenUsage usage={metrics.usage} />
          <RetrievalRecords metrics={metrics} records={technical.records} />
        </div>
      </div>
    </details>
  );
}
