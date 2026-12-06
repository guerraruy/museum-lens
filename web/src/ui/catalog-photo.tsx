"use client";

import { ImageOff } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { Photo } from "@/catalog/types";

export function CatalogPhoto({
  photo, sizes, priority = false, eager = false, largeOnly = false, decorative = false, compactBelow,
}: {
  photo: Photo;
  sizes: string;
  priority?: boolean;
  eager?: boolean;
  largeOnly?: boolean;
  decorative?: boolean;
  compactBelow?: string;
}) {
  const t = useTranslations("Catalog");
  const [recovery, setRecovery] = useState<{ id: string; variant: "large" | "compact" | "unavailable" }>();
  const { compact, large } = photo;
  const retry = recovery?.id === photo.id ? recovery.variant : undefined;
  if (retry === "unavailable") {
    return <span className="catalog-photo-unavailable"><ImageOff size={20} aria-hidden />{t("photoUnavailable")}</span>;
  }
  const variant = retry === "compact" ? compact : large;
  return (
    <picture>
      {!retry && !largeOnly && compact.width !== large.width && (
        compactBelow
          ? <source media={`(max-width: ${compactBelow})`} srcSet={compact.url} />
          : <source srcSet={`${compact.url} ${compact.width}w, ${large.url} ${large.width}w`} sizes={sizes} />
      )}
      <Image
        src={variant.url}
        alt={decorative ? "" : photo.alt}
        width={variant.width}
        height={variant.height}
        unoptimized
        loading={priority || eager || retry ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : eager ? "low" : "auto"}
        onError={({ currentTarget }) => {
          const attempted = new URL(currentTarget.currentSrc || currentTarget.src).pathname;
          const next = retry || compact.url === large.url ? "unavailable" : attempted === compact.url ? "large" : "compact";
          setRecovery({ id: photo.id, variant: next });
        }}
      />
    </picture>
  );
}
