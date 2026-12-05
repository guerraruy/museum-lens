import { getTranslations } from "next-intl/server";
import { reportCatalogError, searchCatalog } from "@/catalog/catalog";
import { filterSchema } from "@/catalog/filters";
import { setLocaleFromParams } from "@/i18n/set-locale";
import { ExploreGallery } from "@/ui/explore-gallery";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[locale]/explore">) {
  const locale = await setLocaleFromParams(params);
  const t = await getTranslations({ locale, namespace: "Site" });
  return { title: t("explore") };
}

export default async function ExplorePage({ params, searchParams }: PageProps<"/[locale]/explore">) {
  const locale = await setLocaleFromParams(params);
  const filters = filterSchema.parse(await searchParams);
  const [t, initial] = await Promise.all([
    getTranslations("Explore"), searchCatalog(locale, filters).catch(reportCatalogError),
  ]);

  return (
    <>
      <header className="wrap gallery-intro">
        <h1>{t("title")}</h1>
        <p className="page-intro">{t("intro")}</p>
      </header>
      <ExploreGallery initial={initial} filters={filters} />
    </>
  );
}
