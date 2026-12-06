import { ExternalLink } from "@/ui/external-link";
import { ArrowUpRight, Box, CalendarDays, Landmark, Tag } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { getObject, getRelatedObjects, reportCatalogError } from "@/catalog/catalog";
import { natures } from "@/catalog/filters";
import { pageMetadata } from "@/config/metadata";
import { Link } from "@/i18n/navigation";
import { setLocaleFromParams } from "@/i18n/set-locale";
import { ObjectCard } from "@/ui/object-card";
import { PhotoGallery } from "@/ui/photo-gallery";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[locale]/objects/[slug]">) {
  const locale = await setLocaleFromParams(params);
  const { slug } = await params;
  const object = await getObject(locale, slug).catch(reportCatalogError);
  return object ? pageMetadata(locale, `/objects/${slug}`, object.title, object.summary, object.photo)
    : { robots: { index: false, follow: false } };
}

export default async function ObjectPage({ params }: PageProps<"/[locale]/objects/[slug]">) {
  const locale = await setLocaleFromParams(params);
  const { slug } = await params;
  const [object, t, site] = await Promise.all([
    getObject(locale, slug).catch(reportCatalogError), getTranslations("Catalog"), getTranslations("Site"),
  ]);
  if (object === null) return <p className="wrap content-section">{t("unavailable")}</p>;
  if (!object) notFound();
  const related = await getRelatedObjects(locale, object).catch(reportCatalogError);
  const theme = `/explore?category=${object.category}`;
  const nature = natures.find((value) => value === object.nature) ?? "unknown";
  const recordCredit = object.sourceLanguage === "de"
    ? object.sourceCredit?.replace(` (${object.sourceLicense})`, "") ?? object.museum
    : [object.sourceCredit, object.museum].filter(Boolean).join(" · ");

  return (
    <article className="wrap object-detail">
      <nav className="object-breadcrumb" aria-label={t("breadcrumb")}>
        <Link className="text-link" href="/explore">{site("explore")}</Link>
        <span aria-hidden>/</span>
        <Link className="text-link" href={theme}>{object.categoryName}</Link>
      </nav>
      <div className="object-detail-layout">
        <PhotoGallery key={object.id} title={object.title} photos={object.photos} />
        <header className="object-detail-copy">
          <p className="eyebrow">{object.categoryName}</p>
          <h1>{object.title}</h1>
          <p className="detail-summary">{object.summary}</p>
          <dl className="detail-facts">
            <div><dt><CalendarDays size={16} aria-hidden />{t("date")}</dt><dd>{object.date || t("choices.undated")}</dd></div>
            <div><dt><Tag size={16} aria-hidden />{t("facets.nature")}</dt><dd>{t(`choices.${nature}`)}</dd></div>
            <div><dt><Landmark size={16} aria-hidden />{t("facets.museum")}</dt><dd>{object.museum}</dd></div>
            {object.inventory && <div><dt>{t("inventory")}</dt><dd>{object.inventory}</dd></div>}
          </dl>
          <div className="detail-actions">
            <ExternalLink className="button-primary" href={object.sourceUrl}>{t("original")}<ArrowUpRight size={17} aria-hidden /></ExternalLink>
            {object.viewers.map((viewer) => (
              <ExternalLink className="museum-button" href={viewer.url} key={viewer.url}><Box size={17} aria-hidden />{t("open3d")}<ArrowUpRight size={15} aria-hidden /></ExternalLink>
            ))}
          </div>
        </header>
      </div>
      <section className="detail-sources">
        <h2>{site("sources")}</h2>
        <p>
          {recordCredit} ·{" "}
          <ExternalLink className="text-link" href={object.sourceLicenseUrl}>{object.sourceLicense}</ExternalLink>
        </p>
        <p>{t("adaptation", { license: object.sourceLicense })}</p>
        {object.sourceLanguage === "de" && (
          <ExternalLink className="text-link" href={object.sourceSnapshot}>Deutsches Museum Object Collection Metadata · 2026Q2 <ArrowUpRight size={15} aria-hidden /></ExternalLink>
        )}
        {object.viewers.map((viewer) => (
          <p key={viewer.url}>{viewer.credit} · <ExternalLink className="text-link" href={viewer.licenseUrl}>{viewer.license}</ExternalLink></p>
        ))}
        <details className="original-metadata">
          <summary>{t("originalMetadata")}</summary>
          <dl>
            {object.sourceTitle && <div><dt>{t("sourceTitle")}</dt><dd lang={object.sourceLanguage}>{object.sourceTitle}</dd></div>}
            {object.sourceType && <div><dt>{t("sourceType")}</dt><dd lang={object.sourceLanguage}>{object.sourceType}</dd></div>}
            <div><dt>{t("sourceId")}</dt><dd>{object.sourceId}</dd></div>
            <div><dt>{t("sourceLanguage")}</dt><dd>{t(`choices.${object.sourceLanguage}`)}</dd></div>
          </dl>
        </details>
      </section>
      {related && related.length > 0 && (
        <section className="home-catalog-section">
          <div className="section-heading">
            <h2>{t("related")}</h2>
            <Link className="text-link" href={theme}>{object.categoryName}<ArrowUpRight size={16} aria-hidden /></Link>
          </div>
          <div className="museum-grid">
            {related.map((item) => <ObjectCard key={item.id} object={item} />)}
          </div>
        </section>
      )}
    </article>
  );
}
