"use client";

import { BookOpen, ChevronDown, ExternalLink as ExternalIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { queryLimit } from "@/catalog/filters";
import type { DiscoveryResult, Reference } from "@/discovery/contracts";
import { Link } from "@/i18n/navigation";
import { ExternalLink } from "./external-link";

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

export function ClaimSources({ references, evidenceIds }: { references: Reference[]; evidenceIds: string[] }) {
  const t = useTranslations("Discovery");
  const groups = new Map<string, Reference[]>();
  for (const id of evidenceIds) {
    const reference = references.find((source) => source.id === id);
    if (!reference) continue;
    groups.set(reference.recordId, [...(groups.get(reference.recordId) ?? []), reference]);
  }
  if (!groups.size) return null;
  return <ul className="discovery-sources" aria-label={t("sources")} role="list">
    {[...groups].map(([recordId, passages]) =>
      <li key={recordId}><ClaimSource references={passages} /></li>)}
  </ul>;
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
          {answer.claims.map((claim, index) => (
            <li key={index}>
              <p>{claim.text}</p>
              <ClaimSources references={answer.references} evidenceIds={claim.evidenceIds} />
            </li>
          ))}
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
