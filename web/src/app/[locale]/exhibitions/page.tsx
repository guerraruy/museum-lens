import { BookOpen } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { reportCatalogError } from "@/catalog/catalog";
import { editorialExhibitions } from "@/exhibitions/editorial";
import { setLocaleFromParams } from "@/i18n/set-locale";
import { ExhibitionBuilder, ExhibitionCatalog } from "@/ui/exhibition-builder";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[locale]/exhibitions">) {
  const locale = await setLocaleFromParams(params);
  const t = await getTranslations({ locale, namespace: "Exhibitions" });
  return { title: t("title"), description: t("intro") };
}

export default async function ExhibitionsPage({ params }: PageProps<"/[locale]/exhibitions">) {
  const locale = await setLocaleFromParams(params);
  const t = await getTranslations({ locale, namespace: "Exhibitions" });
  const exhibitions = await editorialExhibitions(locale).catch(reportCatalogError) ?? [];
  const cards = exhibitions.map(({ slug, cover, tour }) => ({
    slug, cover, title: tour.title, intro: tour.introduction.text, count: tour.stages.length,
  }));
  const covers = ["learning-to-fly", "electric-message", "art-of-calculation"].flatMap((slug) =>
    cards.find((card) => card.slug === slug)?.cover ?? []);

  return <div className="wrap exhibitions-page">
    <header className="exhibitions-intro">
      <div>
        <p className="exhibition-eyebrow">{t("title")}</p>
        <h1>{t("headline")}</h1>
        <p>{t("intro")}</p>
      </div>
      {cards.length > 0 && <a className="museum-button" href="#editorial-exhibitions"><BookOpen size={17} aria-hidden />{t("browse")}</a>}
    </header>
    <ExhibitionBuilder covers={covers} />
    <ExhibitionCatalog exhibitions={cards} />
  </div>;
}
