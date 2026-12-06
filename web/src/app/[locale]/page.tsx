import { ArrowDown, ArrowRight, Atom, Binoculars, BookOpen, Calculator, Compass, HeartPulse, Plane, Radio, Zap } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { getHomeCollection, reportCatalogError } from "@/catalog/catalog";
import { pageMetadata } from "@/config/metadata";
import { Link } from "@/i18n/navigation";
import { setLocaleFromParams } from "@/i18n/set-locale";
import { CatalogPhoto } from "@/ui/catalog-photo";
import { CatalogSearch } from "@/ui/catalog-search";
import { RandomObject } from "@/ui/random-object";
import { ObjectCard, objectHref } from "@/ui/object-card";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[locale]">) {
  const locale = await setLocaleFromParams(params);
  const [t, collection] = await Promise.all([
    getTranslations({ locale, namespace: "Home" }), getHomeCollection(locale).catch(reportCatalogError),
  ]);
  return pageMetadata(locale, "", "MuseumLens AI", t("intro"), collection?.featured[0]?.photo);
}

const themeIcons = {
  space: Binoculars, physics: Atom, medicine: HeartPulse, communication: Radio,
  computing: Calculator, transport: Plane, navigation: Compass, energy: Zap,
};

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const locale = await setLocaleFromParams(params);
  const [t, catalog, discovery, collection] = await Promise.all([
    getTranslations("Home"), getTranslations("Catalog"), getTranslations("Discovery"), getHomeCollection(locale).catch(reportCatalogError),
  ]);
  const [hero, spotlight, ...highlights] = collection?.featured ?? [];

  return (
    <>
      <section className="home-hero">
        <div className="wrap hero-inner">
          <div className="hero-copy">
            <p className="eyebrow">{t("scope")}</p>
            <h1>{t("heading")}<br /><em>{t("emphasis")}</em></h1>
            <p className="hero-intro">{t("intro")}</p>
            {hero && <CatalogSearch suggestions={[t("suggestion1"), t("suggestion2"), t("suggestion3"), discovery("suggestion1")]} />}
            <div className="home-actions">
              <Link href="/explore" className="button-primary">
                {t("explore")} <ArrowRight size={18} aria-hidden />
              </Link>
              {hero && <RandomObject />}
            </div>
          </div>
          {hero && (
            <figure className="hero-figure">
              <div className="hero-photo">
                <CatalogPhoto photo={hero.photo} sizes="(max-width: 700px) 60vw, 42vw" compactBelow="700px" priority />
              </div>
              <figcaption className="hero-caption">
                <Link href={objectHref(hero.slug)}>
                  <span>{hero.title}</span>
                  <small>{hero.museumCode} · {hero.photo.license}</small>
                </Link>
              </figcaption>
            </figure>
          )}
        </div>
      </section>
      <div className="collection-bar">
        <div className="wrap collection-bar-inner">
          <Link className="text-link" href="/sources"><BookOpen size={17} aria-hidden />{t("sources")}</Link>
          {collection && collection.total > 0 && <span className="object-meta">{catalog("count", { count: collection.total })}</span>}
          {spotlight && <a className="text-link" href="#featured" aria-label={t("featured")}><ArrowDown size={18} aria-hidden /></a>}
        </div>
      </div>
      <div className="wrap home-collection">
        {spotlight && (
          <section className="object-preview spotlight" id="featured">
            <div className="preview-photo">
              <CatalogPhoto photo={spotlight.photo} sizes="(max-width: 700px) 92vw, 45vw" />
            </div>
            <div className="preview-copy">
              <p className="eyebrow">{t("featured")}</p>
              <h2>{spotlight.title}</h2>
              <p>{spotlight.summary}</p>
              <p className="object-meta">{spotlight.date ? `${spotlight.date} · ` : ""}{spotlight.museumCode}</p>
              <Link className="button-primary" href={objectHref(spotlight.slug)}>{catalog("viewObject")}<ArrowRight size={17} aria-hidden /></Link>
            </div>
          </section>
        )}
        {collection && collection.themes.length > 0 && (
          <section className="home-catalog-section">
            <div className="section-heading">
              <h2>{t("themes")}</h2>
              <Link className="text-link" href="/explore">{t("explore")}<ArrowRight size={17} aria-hidden /></Link>
            </div>
            <div className="subject-grid">
              {collection.themes.map((theme) => {
                const Icon = themeIcons[theme.id];
                return (
                  <Link key={theme.id} href={`/explore?category=${theme.id}`} className="subject-card">
                    <CatalogPhoto photo={theme.photo} sizes="(max-width: 600px) 45vw, 280px" decorative />
                    <div><Icon size={20} aria-hidden /><span>{theme.name}</span></div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
        {highlights.length > 0 && (
          <section className="home-catalog-section">
            <div className="section-heading"><h2>{t("highlights")}</h2></div>
            <div className="museum-grid home-highlights">
              {highlights.map((object) => <ObjectCard key={object.id} object={object} />)}
            </div>
          </section>
        )}
        {!hero && <p className="empty-gallery">{catalog("unavailable")}</p>}
      </div>
    </>
  );
}
