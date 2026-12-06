"use client";

import { Shuffle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import type { Filters } from "@/catalog/filters";
import type { CatalogObject } from "@/catalog/types";
import { useRouter } from "@/i18n/navigation";
import { objectHref } from "./object-card";

export function RandomObject({ filters = { page: 1 }, query = "", exact, visible }: {
  filters?: Filters; query?: string; exact?: boolean; visible?: CatalogObject[];
}) {
  const locale = useLocale();
  const t = useTranslations("Catalog");
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<"noMatches" | "unavailable" | "rateLimited">();

  async function pick() {
    if (visible?.length) {
      router.push(objectHref(visible[Math.floor(Math.random() * visible.length)].slug));
      return;
    }
    setPending(true);
    setMessage(undefined);
    try {
      const response = await fetch("/api/catalog/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale, filters, query, exact, operation: "random" }),
      });
      if (response.status === 429) {
        setMessage("rateLimited");
        return;
      }
      if (!response.ok) throw new Error("Random catalog request failed.");
      const { slug }: { slug: string | null } = await response.json();
      if (slug) router.push(objectHref(slug));
      else setMessage("noMatches");
    } catch {
      setMessage("unavailable");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="random-action">
      <button className="museum-button" type="button" disabled={pending} aria-busy={pending} onClick={pick}>
        <Shuffle size={17} aria-hidden />{t("random")}
      </button>
      {message && <p role="status">{t(message)}</p>}
    </div>
  );
}
