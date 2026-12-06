import { ArrowUpRight } from "lucide-react";
import type { CatalogObject } from "@/catalog/types";
import { Link } from "@/i18n/navigation";
import { CatalogPhoto } from "./catalog-photo";

export function objectHref(slug: string) {
  return `/objects/${slug}` as const;
}

export function ObjectCard({ object, priority = false, eager = false }: {
  object: CatalogObject; priority?: boolean; eager?: boolean;
}) {
  return (
    <article className="museum-card">
      <Link href={objectHref(object.slug)} aria-label={object.title}>
        <div className="museum-card-photo">
          <CatalogPhoto photo={object.photo} sizes="(max-width: 640px) 92vw, (max-width: 1220px) 40vw, 340px"
            priority={priority} eager={eager} />
        </div>
        <div className="museum-card-copy">
          <p className="object-meta">{object.date ? `${object.date} · ` : ""}{object.museumCode}</p>
          <div className="museum-card-title"><h3>{object.title}</h3><ArrowUpRight size={17} aria-hidden /></div>
          <p className="museum-card-summary">{object.summary}</p>
        </div>
      </Link>
    </article>
  );
}
