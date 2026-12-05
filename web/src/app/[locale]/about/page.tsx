import { ArrowUpRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { setLocaleFromParams } from "@/i18n/set-locale";
import { originalRecord, photoLicense } from "@/ui/featured-object";

export async function generateMetadata({ params }: PageProps<"/[locale]/about">) {
  const locale = await setLocaleFromParams(params);
  const t = await getTranslations({ locale, namespace: "Site" });
  return { title: t("about") };
}

export default async function AboutPage({ params }: PageProps<"/[locale]/about">) {
  await setLocaleFromParams(params);
  const t = await getTranslations("About");
  const site = await getTranslations("Site");
  const object = await getTranslations("Object");

  return (
    <div className="wrap content-section">
      <h1>{t("title")}</h1>
      <p className="page-intro">{t("intro")}</p>
      <section id="credits" className="credits">
        <h2>{site("sources")}</h2>
        <p>{t("credits")}</p>
        <div className="credit-links">
          <a className="text-link" href={originalRecord}>
            {object("source")} <ArrowUpRight size={16} aria-hidden />
          </a>
          <a className="text-link" href={photoLicense}>
            {t("license")} <ArrowUpRight size={16} aria-hidden />
          </a>
        </div>
      </section>
    </div>
  );
}
