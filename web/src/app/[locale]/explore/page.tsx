import { ArrowUpRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { setLocaleFromParams } from "@/i18n/set-locale";
import { FeaturedPhoto, originalRecord } from "@/ui/featured-object";

export async function generateMetadata({ params }: PageProps<"/[locale]/explore">) {
  const locale = await setLocaleFromParams(params);
  const t = await getTranslations({ locale, namespace: "Site" });
  return { title: t("explore") };
}

export default async function ExplorePage({ params }: PageProps<"/[locale]/explore">) {
  await setLocaleFromParams(params);
  const t = await getTranslations("Explore");
  const object = await getTranslations("Object");

  return (
    <section className="wrap content-section">
      <h1>{t("title")}</h1>
      <p className="page-intro">{t("intro")}</p>
      <article id="hubble" className="object-preview">
        <div className="preview-photo"><FeaturedPhoto /></div>
        <div className="preview-copy">
          <p className="object-meta">{object("date")}</p>
          <h2>{object("title")}</h2>
          <p>{object("summary")}</p>
          <p className="object-meta">National Air and Space Museum · CC0</p>
          <a className="text-link" href={originalRecord}>
            {object("source")} <ArrowUpRight size={16} aria-hidden />
          </a>
        </div>
      </article>
    </section>
  );
}
