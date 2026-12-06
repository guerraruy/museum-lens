import { getTranslations } from "next-intl/server";
import { reportCatalogError } from "@/catalog/catalog";
import { getPersonalVisit } from "@/exhibitions/service";
import { Link } from "@/i18n/navigation";
import { setLocaleFromParams } from "@/i18n/set-locale";
import { ExhibitionTechnical, ExhibitionTranslation } from "@/ui/exhibition-builder";
import { ExhibitionVisit } from "@/ui/exhibition-visit";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function PersonalizedExhibition({ params }: PageProps<"/[locale]/exhibitions/custom/[visit]">) {
  const locale = await setLocaleFromParams(params);
  const { visit } = await params;
  const result = await getPersonalVisit(visit, locale).catch(reportCatalogError);
  const t = await getTranslations({ locale, namespace: "Exhibitions" });
  if (!result) return <section className="wrap content-section">
    <h1>{t("expired")}</h1><p>{t("expiredHelp")}</p>
    <Link className="button-primary" href="/exhibitions#exhibition-builder">{t("create")}</Link>
  </section>;
  if (!result.tour) return <ExhibitionTranslation key={locale} result={result} visit={visit} />;
  return <ExhibitionVisit tour={result.tour} cover={result.tour.stages[0].object} personalized>
    <ExhibitionTechnical key={`${locale}-${visit}`} result={result} />
  </ExhibitionVisit>;
}
