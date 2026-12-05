"use client";

import { ArrowLeft, ArrowRight, Search, SlidersHorizontal } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { facets, filterPath, filterSchema, museums, natures, periods, subjects, type Filters } from "@/catalog/filters";
import type { GalleryResults } from "@/catalog/types";
import { getPathname, Link, usePathname, useRouter } from "@/i18n/navigation";
import { CatalogSearch, rememberCatalogQuery, takeCatalogQuery } from "./catalog-search";
import { ObjectCard } from "./object-card";
import { RandomObject } from "./random-object";

const choices = { category: subjects, museum: museums, period: periods, nature: natures };

export function ExploreGallery({ initial, filters }: { initial: GalleryResults | null; filters: Filters }) {
  const t = useTranslations("Catalog");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const filterUrl = filterPath(filters);
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [response, setResponse] = useState<{ key: string; result: GalleryResults | null }>();
  const requestKey = JSON.stringify([locale, filterUrl, query]);
  const searching = Boolean(query);
  const pending = searching && response?.key !== requestKey;
  const results = searching ? (pending ? undefined : response?.result) : initial;

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const term = takeCatalogQuery();
      rememberCatalogQuery(term);
      setQuery(term);
      setDraft(term);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const [requestLocale, path, term] = JSON.parse(requestKey) as [string, string, string];
    if (!term) return;
    const params = new URL(path, "http://localhost").searchParams;
    const controller = new AbortController();
    fetch("/api/catalog/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale: requestLocale, filters: Object.fromEntries(params), query: term }),
      signal: controller.signal,
    }).then(async (reply) => {
      if (!reply.ok) throw new Error("Catalog request failed.");
      const result: GalleryResults = await reply.json();
      if (!controller.signal.aborted) setResponse({ key: requestKey, result });
    }).catch(() => {
      if (!controller.signal.aborted) setResponse({ key: requestKey, result: null });
    });
    return () => controller.abort();
  }, [requestKey]);

  function search(term: string) {
    setQuery(term);
    setDraft(term);
    rememberCatalogQuery(term);
    if (filters.page > 1) router.replace(filterPath({ ...filters, page: 1 }), { scroll: false });
  }

  const filtering = facets.some((facet) => filters[facet]);
  const pages = results ? Math.ceil(results.total / results.pageSize) : 0;
  const pagination = (page: number) => filterPath({ ...filters, page }) + "#results";

  return (
    <>
      <div className="explore-toolbar">
        <div className="wrap">
          <CatalogSearch value={draft} onChange={setDraft} onSearch={search} />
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
              <h2 id="results-title">{searching ? t("searchResults") : t("collection")}</h2>
            </div>
            <div className="results-actions">
              <p className="object-meta" role="status">{pending ? t("loading") : results && t("count", { count: results.total })}</p>
              {results && results.total > 0 && <RandomObject key={requestKey} filters={filters} query={query} />}
            </div>
          </div>
          {results === null && <p className="empty-gallery" role="status">{t("unavailable")}</p>}
          {results && (results.objects.length ? (
            <div className="museum-grid">
              {results.objects.map((object, index) => <ObjectCard key={object.id} object={object} priority={index < 3} />)}
            </div>
          ) : (
            <div className="empty-gallery">
              <Search size={25} aria-hidden />
              <h3>{results.total ? t("pageMissing") : t("noMatches")}</h3>
              {!results.total && <p>{t("emptyHelp")}</p>}
              {filters.page > 1 && <Link className="text-link" href={pagination(1)}>{t("firstPage")}</Link>}
            </div>
          ))}
          {pages > 1 && filters.page <= pages && (
            <nav className="gallery-pagination" aria-label={t("pagination")}>
              {filters.page > 1 && <Link className="museum-button" href={pagination(filters.page - 1)}><ArrowLeft size={16} aria-hidden />{t("previous")}</Link>}
              <span className="object-meta">{t("page", { page: filters.page, pages })}</span>
              {filters.page < pages && <Link className="museum-button" href={pagination(filters.page + 1)}>{t("next")}<ArrowRight size={16} aria-hidden /></Link>}
            </nav>
          )}
        </section>
      </div>
    </>
  );
}
