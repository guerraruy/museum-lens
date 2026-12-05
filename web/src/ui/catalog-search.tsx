"use client";

import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { queryLimit } from "@/catalog/filters";

// The search text is passed between visitor pages in memory for explicit navigation.
let pendingQuery = "";
let activeQuery = "";

export function takeCatalogQuery() {
  const query = pendingQuery;
  pendingQuery = "";
  return query;
}

export function rememberCatalogQuery(query: string) {
  activeQuery = query;
}

export function carryCatalogQuery() {
  pendingQuery = activeQuery;
}

export function CatalogSearch({
  initial = "", onSearch, suggestions = [],
}: {
  initial?: string;
  onSearch?: (query: string) => void;
  suggestions?: string[];
}) {
  const t = useTranslations("Catalog");
  const router = useRouter();

  function submit(query: string) {
    if (onSearch) {
      onSearch(query);
    } else {
      pendingQuery = query;
      router.push("/explore");
    }
  }

  return (
    <div className="catalog-search">
      <form className="search-form" role="search" onSubmit={(event) => {
        event.preventDefault();
        const value = new FormData(event.currentTarget).get("catalog");
        if (typeof value === "string") submit(value.trim().slice(0, queryLimit));
      }}>
        <Search size={20} aria-hidden />
        <input name="catalog" type="search" aria-label={t("searchLabel")} defaultValue={initial}
          placeholder={t("searchPlaceholder")} maxLength={queryLimit} autoComplete="off" />
        <button type="submit" className="button-primary">{t("search")}</button>
      </form>
      {suggestions.length > 0 && (
        <div className="search-suggestions">
          {suggestions.map((suggestion) => (
            <button type="button" className="museum-chip" key={suggestion} onClick={() => submit(suggestion)}>{suggestion}</button>
          ))}
        </div>
      )}
    </div>
  );
}
