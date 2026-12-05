"use client";

import { Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { queryLimit } from "@/catalog/filters";

// The search text is passed between visitor pages in memory for explicit navigation.
let pendingQuery: { term: string; mode: "auto" | "cached" } | undefined;
let activeQuery = "";

export function takeCatalogQuery() {
  const query = pendingQuery;
  pendingQuery = undefined;
  return query;
}

export function rememberCatalogQuery(query: string) {
  activeQuery = query;
}

export function carryCatalogQuery() {
  pendingQuery = { term: activeQuery, mode: "cached" };
}

export function CatalogSearch({
  value, onChange, onSearch, suggestions = [],
}: {
  value?: string;
  onChange?: (value: string) => void;
  onSearch?: (query: string) => void;
  suggestions?: string[];
}) {
  const t = useTranslations("Catalog");
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState("");
  const text = value ?? draft;

  function change(next: string) {
    if (onChange) onChange(next);
    else setDraft(next);
  }

  function clear() {
    change("");
    onSearch?.("");
    inputRef.current?.focus();
  }

  function submit(query: string) {
    if (onSearch) {
      onSearch(query);
    } else {
      pendingQuery = { term: query, mode: "auto" };
      router.push("/explore");
    }
  }

  return (
    <div className="catalog-search">
      <form className="search-form" role="search" onSubmit={(event) => {
        event.preventDefault();
        submit(text.trim().slice(0, queryLimit));
      }}>
        <Search size={20} aria-hidden />
        <input ref={inputRef} name="catalog" type="search" aria-label={t("searchLabel")} value={text}
          placeholder={t("searchPlaceholder")} maxLength={queryLimit} autoComplete="off"
          onChange={(event) => change(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && text) {
              event.preventDefault();
              clear();
            }
          }} />
        <button type="button" className="search-clear" disabled={!text}
          aria-label={t("clearSearch")} onClick={clear}><X size={18} aria-hidden /></button>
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
