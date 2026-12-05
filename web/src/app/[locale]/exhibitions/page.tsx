import { ArrowRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { setLocaleFromParams } from "@/i18n/set-locale";
import { Link } from "@/i18n/navigation";

export async function generateMetadata({ params }: PageProps<"/[locale]/exhibitions">) {
  const locale = await setLocaleFromParams(params);
  const t = await getTranslations({ locale, namespace: "Site" });
  return { title: t("exhibitions") };
}

export default async function ExhibitionsPage({ params }: PageProps<"/[locale]/exhibitions">) {
  await setLocaleFromParams(params);
  const t = await getTranslations("Exhibitions");
  const home = await getTranslations("Home");

  return (
    <section className="wrap content-section">
      <h1>{t("title")}</h1>
      <p className="page-intro">{t("intro")}</p>
      <Link href="/explore" className="button-primary">
        {home("explore")} <ArrowRight size={18} aria-hidden />
      </Link>
    </section>
  );
}
