import { BookOpen } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { activeRelease, objectsById, reportCatalogError } from "@/catalog/catalog";
import { pageMetadata } from "@/config/metadata";
import { editorialExhibitions } from "@/exhibitions/editorial";
import { setLocaleFromParams } from "@/i18n/set-locale";
import { ExhibitionBuilder, ExhibitionCatalog } from "@/ui/exhibition-builder";

export const dynamic = "force-dynamic";

const artworkIds = [
  "smithsonian:nmah_846994",
  "smithsonian:nmah_997195",
  "smithsonian:nasm_A19810317000",
  "smithsonian:nasm_A19640615000",
  "smithsonian:nasm_A19740670000",
];

export async function generateMetadata({ params }: PageProps<"/[locale]/exhibitions">) {
  const locale = await setLocaleFromParams(params);
  const t = await getTranslations({ locale, namespace: "Exhibitions" });
  return pageMetadata(locale, "/exhibitions", t("title"), t("intro"));
}

export default async function ExhibitionsPage({ params }: PageProps<"/[locale]/exhibitions">) {
  const locale = await setLocaleFromParams(params);
  const t = await getTranslations({ locale, namespace: "Exhibitions" });
  const [exhibitions, artworkObjects] = await Promise.all([
    editorialExhibitions(locale).catch(reportCatalogError),
    activeRelease().then((release) => release ? objectsById(release, locale, artworkIds) : []).catch(reportCatalogError),
  ]);
  const cards = (exhibitions ?? []).map(({ slug, cover, tour }) => ({
    slug, cover, title: tour.title, intro: tour.introduction.text, count: tour.stages.length,
  }));
  const artwork = artworkObjects?.map(({ photo }) => photo) ?? [];

  return <div className="wrap exhibitions-page">
    <header className="exhibitions-intro">
      <div>
        <p className="exhibition-eyebrow">{t("title")}</p>
        <h1>{t("headline")}</h1>
        <p>{t("intro")}</p>
      </div>
      {cards.length > 0 && <a className="museum-button" href="#editorial-exhibitions"><BookOpen size={17} aria-hidden />{t("browse")}</a>}
    </header>
    <ExhibitionBuilder artwork={artwork} />
    <ExhibitionCatalog exhibitions={cards} />
  </div>;
}
