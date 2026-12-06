import { getTranslations } from "next-intl/server";
import { reportCatalogError, searchCatalog } from "@/catalog/catalog";
import { filterSchema } from "@/catalog/filters";
import { pageMetadata } from "@/config/metadata";
import { setLocaleFromParams } from "@/i18n/set-locale";
import { ExploreGallery } from "@/ui/explore-gallery";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params, searchParams }: PageProps<"/[locale]/explore">) {
  const locale = await setLocaleFromParams(params);
  const [site, t, filters] = await Promise.all([
    getTranslations({ locale, namespace: "Site" }), getTranslations({ locale, namespace: "Explore" }), searchParams,
  ]);
  const metadata = pageMetadata(locale, "/explore", site("explore"), t("intro"));
  if (Object.keys(filters).length) metadata.robots = { index: false, follow: true };
  return metadata;
}

export default async function ExplorePage({ params, searchParams }: PageProps<"/[locale]/explore">) {
  const locale = await setLocaleFromParams(params);
  const filters = filterSchema.parse(await searchParams);
  const [t, initial] = await Promise.all([
    getTranslations("Explore"), searchCatalog(locale, filters).catch(reportCatalogError),
  ]);

  return <ExploreGallery initial={initial} filters={filters} introduction={{ title: t("title"), text: t("intro") }} />;
}
