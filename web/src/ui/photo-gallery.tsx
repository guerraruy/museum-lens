"use client";

import { ExternalLink } from "@/ui/external-link";
import { Maximize2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import type { Photo } from "@/catalog/types";
import { CatalogPhoto } from "./catalog-photo";

export function PhotoGallery({ photos, title }: { photos: Photo[]; title: string }) {
  const t = useTranslations("Catalog");
  const [index, setIndex] = useState(0);
  const [enlarged, setEnlarged] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const photo = photos[index];
  if (!photo) return null;
  const credit = photo.credit.endsWith(photo.license)
    ? photo.credit.slice(0, -photo.license.length)
    : `${photo.credit} · `;

  return (
    <figure className="object-photography">
      <button ref={trigger} className="object-photo-frame" type="button"
        aria-label={t("enlarge")} onClick={() => {
          setEnlarged(true);
          dialog.current?.showModal();
        }}>
        <CatalogPhoto photo={photo} sizes="(max-width: 820px) 92vw, 54vw" priority />
        <span className="enlarge-button"><Maximize2 size={20} aria-hidden /></span>
      </button>
      {photos.length > 1 && (
        <div className="photo-thumbnails" role="group" aria-label={t("photographs")}>
          {photos.map((view, position) => (
            <button type="button" key={view.id} aria-pressed={position === index}
              aria-label={t("viewNumber", { number: position + 1 })} onClick={() => setIndex(position)}>
              <CatalogPhoto photo={view} sizes="105px" decorative />
            </button>
          ))}
        </div>
      )}
      <figcaption className="photo-credit">
        <span>{credit}<ExternalLink href={photo.licenseUrl}>{photo.license}</ExternalLink></span>
        <ExternalLink href={photo.source}>{t("imageSource")}</ExternalLink>
        <span>{t("imageChanges")}</span>
      </figcaption>
      <dialog className="photo-dialog" ref={dialog} aria-label={title} onClose={() => {
        setEnlarged(false);
        trigger.current?.focus();
      }} onClick={(event) => {
        if (event.currentTarget === event.target) dialog.current?.close();
      }}>
        <button className="photo-close" type="button" aria-label={t("closePhoto")} onClick={() => dialog.current?.close()}>
          <X size={25} aria-hidden />
        </button>
        {enlarged && <CatalogPhoto photo={photo} sizes="95vw" largeOnly priority />}
      </dialog>
    </figure>
  );
}
