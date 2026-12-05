import { ArrowRight, BookOpen } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { setLocaleFromParams } from "@/i18n/set-locale";
import { FeaturedPhoto } from "@/ui/featured-object";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  await setLocaleFromParams(params);
  const t = await getTranslations("Home");
  const object = await getTranslations("Object");

  return (
    <>
      <section className="home-hero">
        <div className="wrap hero-inner">
          <div className="hero-copy">
            <p className="eyebrow">{t("scope")}</p>
            <h1>{t("heading")}<br /><em>{t("emphasis")}</em></h1>
            <p className="hero-intro">{t("intro")}</p>
            <Link href="/explore" className="button-primary">
              {t("explore")} <ArrowRight size={18} aria-hidden />
            </Link>
          </div>
          <figure className="hero-figure">
            <div className="hero-photo"><FeaturedPhoto priority /></div>
            <figcaption className="hero-caption">
              <Link href="/explore#hubble">
                <span>{object("title")}</span>
                <small>NASM · CC0</small>
              </Link>
            </figcaption>
          </figure>
        </div>
      </section>
      <div className="collection-bar">
        <div className="wrap">
          <a className="text-link" href="https://www.si.edu/openaccess">
            <BookOpen size={17} aria-hidden /> {t("source")}
          </a>
        </div>
      </div>
    </>
  );
}
