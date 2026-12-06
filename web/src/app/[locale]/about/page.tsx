import { ExternalLink } from "@/ui/external-link";
import { ArrowUpRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { pageMetadata } from "@/config/metadata";
import { Link } from "@/i18n/navigation";
import { setLocaleFromParams } from "@/i18n/set-locale";

export async function generateMetadata({ params }: PageProps<"/[locale]/about">) {
  const locale = await setLocaleFromParams(params);
  const t = await getTranslations({ locale, namespace: "About" });
  return pageMetadata(locale, "/about", t("title"), t("intro"));
}

export default async function AboutPage({ params }: PageProps<"/[locale]/about">) {
  await setLocaleFromParams(params);
  const t = await getTranslations("About");
  const site = await getTranslations("Site");

  return (
    <div className="wrap content-section">
      <h1>{t("title")}</h1>
      <p className="page-intro">{t("intro")}</p>
      <nav className="credit-links" aria-label={site("footerNavigation")}>
        <Link className="text-link" href="/architecture">{site("architecture")}</Link>
        <Link className="text-link" href="/privacy">{site("privacy")}</Link>
        <Link className="text-link" href="/sources">{site("sources")}</Link>
      </nav>
      <section id="credits" className="credits">
        <h2>{site("sources")}</h2>
        <p>{t("credits")}</p>
        <div className="credit-links">
          <ExternalLink className="text-link" href="https://www.si.edu/openaccess">Smithsonian Open Access <ArrowUpRight size={16} aria-hidden /></ExternalLink>
          <ExternalLink className="text-link" href="https://doi.org/10.5281/zenodo.23390321">Deutsches Museum Object Collection Metadata <ArrowUpRight size={16} aria-hidden /></ExternalLink>
        </div>
      </section>
    </div>
  );
}
