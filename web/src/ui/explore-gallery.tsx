"use client";

import { ArrowLeft, ArrowRight, Search, SlidersHorizontal } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { facets, filterPath, filterSchema, museums, natures, periods, subjects, type Filters } from "@/catalog/filters";
import type { DiscoveryResult } from "@/discovery/contracts";
import type { GalleryResults } from "@/catalog/types";
import { getPathname, Link, usePathname, useRouter } from "@/i18n/navigation";
import { CatalogSearch, rememberCatalogQuery, takeCatalogQuery } from "./catalog-search";
import { DiscoveryDetails } from "./discovery-details";
import { DiscoveryNotes } from "./discovery-notes";
import { ObjectCard } from "./object-card";
import { RandomObject } from "./random-object";

const choices = { category: subjects, museum: museums, period: periods, nature: natures };
const galleryStartId = "gallery-start";

export function ExploreGallery({ initial, filters, introduction }: {
  initial: GalleryResults | null; filters: Filters; introduction: { title: string; text: string };
}) {
  const t = useTranslations("Catalog");
  const discovery = useTranslations("Discovery");
  const locale = useLocale();
  const router = useRouter();
  const galleryStart = useRef<HTMLDivElement>(null);
  const requestedPage = useRef<number | null>(null);
  const pathname = usePathname();
  const filterUrl = filterPath(filters);
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [mode, setMode] = useState<"auto" | "catalog" | "cached">("auto");
  const [attempt, setAttempt] = useState(0);
  const [response, setResponse] = useState<{ key: string; result: DiscoveryResult | null }>();
  const requestKey = JSON.stringify([locale, filterUrl, query, mode, attempt]);
  const searching = Boolean(query);
  const pending = searching && response?.key !== requestKey;
  const result = pending ? undefined : searching ? response?.result : undefined;
  const results = searching ? (result ? result.gallery : result) : initial;

  // Search results can arrive after the new page URL is committed.
  useLayoutEffect(() => {
    if (!results || requestedPage.current !== filters.page) return;
    requestedPage.current = null;
    galleryStart.current?.scrollIntoView();
    galleryStart.current?.focus({ preventScroll: true });
  }, [filters.page, results]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const next = takeCatalogQuery();
      const term = next?.term ?? "";
      rememberCatalogQuery(term);
      setQuery(term);
      setDraft(term);
      setMode(next?.mode ?? "auto");
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const [requestLocale, path, term, requestMode] = JSON.parse(requestKey) as [string, string, string, string];
    if (!term) return;
    const params = new URL(path, "http://localhost").searchParams;
    const controller = new AbortController();
    fetch("/api/discovery", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale: requestLocale, filters: Object.fromEntries(params), query: term, mode: requestMode }),
      signal: controller.signal,
    }).then(async (reply) => {
      if (!reply.ok) throw new Error("Discovery request failed.");
      const result: DiscoveryResult = await reply.json();
      if (!controller.signal.aborted) setResponse({ key: requestKey, result });
    }).catch(() => {
      if (!controller.signal.aborted) setResponse({ key: requestKey, result: null });
    });
    return () => controller.abort();
  }, [requestKey]);

  function search(term: string) {
    setQuery(term);
    setDraft(term);
    setMode("auto");
    rememberCatalogQuery(term);
    if (filters.page > 1) router.replace(filterPath({ ...filters, page: 1 }), { scroll: false });
  }

  function switchMode(next: "catalog" | "auto") {
    setMode(next);
    setAttempt((previous) => previous + 1);
    if (filters.page > 1) router.replace(filterPath({ ...filters, page: 1 }), { scroll: false });
  }

  const filtering = facets.some((facet) => filters[facet]);
  const pages = results ? Math.ceil(results.total / results.pageSize) : 0;
  const pageHref = (page: number) => `${filterPath({ ...filters, page })}#${galleryStartId}`;

  function requestPage(page: number) {
    requestedPage.current = page;
  }

  function pageControls(position: "top" | "bottom") {
    if (pages <= 1 || filters.page > pages) return null;
    return (
      <nav className={`gallery-pagination gallery-pagination-${position}`} aria-label={t(position === "top" ? "paginationTop" : "pagination")}>
        {filters.page > 1 && <Link className="museum-button" href={pageHref(filters.page - 1)} scroll={false} onNavigate={() => requestPage(filters.page - 1)}>
          <ArrowLeft size={16} aria-hidden />{t("previous")}
        </Link>}
        <span className="object-meta">{t("page", { page: filters.page, pages })}</span>
        {filters.page < pages && <Link className="museum-button" href={pageHref(filters.page + 1)} scroll={false} onNavigate={() => requestPage(filters.page + 1)}>
          {t("next")}<ArrowRight size={16} aria-hidden />
        </Link>}
      </nav>
    );
  }

  return (
    <>
      {!searching && <header className="wrap gallery-intro">
        <h1>{introduction.title}</h1>
        <p className="page-intro">{introduction.text}</p>
      </header>}
      <div className="explore-toolbar">
        <div className="wrap">
          <CatalogSearch value={draft} onChange={setDraft} onSearch={search}
            suggestions={searching ? [] : [discovery("suggestion1"), discovery("suggestion2"), discovery("suggestion3")]} />
          <p>{t("searchHelp")}</p>
        </div>
      </div>
      <div className="wrap explore-layout" id="results">
        <aside className="museum-filters">
          <div className="filter-title"><SlidersHorizontal size={19} aria-hidden /><h2>{t("filters")}</h2></div>
          <form action={getPathname({ href: pathname, locale })} key={filterUrl} onSubmit={(event) => {
            event.preventDefault();
            const next = filterSchema.parse(Object.fromEntries(new FormData(event.currentTarget)));
            router.push(filterPath(next), { scroll: false });
          }}>
            <div className="facet-grid">
              {facets.map((facet) => (
                <label key={facet}>
                  <span>{t(`facets.${facet}`)}</span>
                  <select name={facet} defaultValue={filters[facet] ?? ""}>
                    <option value="">{t("all")}</option>
                    {choices[facet].map((option) => (
                      <option key={option} value={option}>{t(`choices.${option}`)}</option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            <div className="filter-actions">
              <button className="museum-button" type="submit">{t("applyFilters")}</button>
              {filtering && <Link className="text-link" href="/explore" scroll={false}>{t("clearFilters")}</Link>}
            </div>
          </form>
        </aside>
        <section className="museum-results" aria-labelledby="results-title" aria-busy={pending}>
          <div className="results-heading">
            <div>
              {searching ? <h1 id="results-title">{discovery("results")}</h1> : <h2 id="results-title">{t("collection")}</h2>}
              {result && <p className="discovery-strategy">{discovery(`strategies.${result.strategy}`)}</p>}
            </div>
            <div className="results-actions">
              <p className="object-meta" role="status">{pending ? discovery("loading") : results && t("count", { count: results.total })}</p>
              {results && results.total > 0 && <RandomObject key={requestKey} filters={filters} query={query}
                exact={result?.strategy === "exact"}
                visible={result?.strategy === "grounded" || result?.strategy === "semantic" ? result.gallery.objects : undefined} />}
            </div>
          </div>
          {result && <DiscoveryNotes result={result} query={query} search={search} searchCatalog={() => switchMode("catalog")}
            retry={() => switchMode("auto")} browse={() => search("")} />}
          {results === null && <p className="empty-gallery" role="status">{t("unavailable")}</p>}
          {result && <DiscoveryDetails result={result} />}
          {result && (result.strategy === "semantic" || result.strategy === "grounded") && !result.state && (!result.answer || (result.answer.status === "answered" || result.answer.status === "partial")) && (
            <button type="button" className="text-link discovery-catalog-switch" onClick={() => switchMode("catalog")}>{discovery("useCatalog")}</button>
          )}
          <div id={galleryStartId} ref={galleryStart} tabIndex={-1}>{pageControls("top")}</div>
          {results && (results.objects.length ? (
            <div className="museum-grid">
              {results.objects.map((object, index) => <ObjectCard key={object.id} object={object} priority={index < 3} eager={searching} />)}
            </div>
          ) : (!result?.answer || result.answer.status === "insufficient_evidence") && (
            <div className="empty-gallery">
              <Search size={25} aria-hidden />
              <h3>{results.total ? t("pageMissing") : t("noMatches")}</h3>
              {!results.total && <p>{t("emptyHelp")}</p>}
              {filters.page > 1 && <Link className="text-link" href={pageHref(1)} scroll={false} onNavigate={() => requestPage(1)}>{t("firstPage")}</Link>}
            </div>
          ))}
          {pageControls("bottom")}
        </section>
      </div>
    </>
  );
}
