import { ArrowUpRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { pageMetadata } from "@/config/metadata";
import { Link } from "@/i18n/navigation";
import { setLocaleFromParams } from "@/i18n/set-locale";
import { ExternalLink } from "@/ui/external-link";

const pages = ["architecture", "privacy", "sources"] as const;

export function generateStaticParams() {
  return pages.map((info) => ({ info }));
}

function sectionKey(info: string) {
  const section = pages.find((page) => page === info);
  if (!section) notFound();
  return section;
}

export async function generateMetadata({ params }: PageProps<"/[locale]/[info]">) {
  const locale = await setLocaleFromParams(params);
  const section = sectionKey((await params).info);
  const t = await getTranslations({ locale, namespace: "Institutional" });
  return pageMetadata(locale, `/${section}`, t(`${section}.title`), t(`${section}.intro`));
}

function Reference({ href, children }: { href: string; children: string }) {
  return <ExternalLink className="text-link" href={href}>{children}<ArrowUpRight size={16} aria-hidden /></ExternalLink>;
}

export default async function InstitutionalPage({ params }: PageProps<"/[locale]/[info]">) {
  await setLocaleFromParams(params);
  const section = sectionKey((await params).info);
  const [t, site] = await Promise.all([getTranslations("Institutional"), getTranslations("Site")]);
  const mediaHost = URL.parse(process.env.MUSEUMLENS_MEDIA_BASE_URL ?? "")?.hostname;

  return (
    <article className="wrap content-section">
      <nav className="object-breadcrumb" aria-label={t("navigation")}>
        <Link className="text-link" href="/about">{site("about")}</Link>
        {pages.map((page) => (
          <Link className="text-link" href={`/${page}`} key={page} aria-current={page === section ? "page" : undefined}>
            {site(page)}
          </Link>
        ))}
      </nav>
      <h1>{t(`${section}.title`)}</h1>
      <p className="page-intro">{t(`${section}.intro`)}</p>
      <section className="credits">
        <h2>{t(`${section}.firstTitle`)}</h2>
        <p>{t(`${section}.first`)}</p>
        {section === "sources" && <div className="credit-links">
          <Reference href="https://www.si.edu/openaccess">Smithsonian Open Access</Reference>
          <Reference href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0 Universal</Reference>
        </div>}
      </section>
      <section className="credits">
        <h2>{t(`${section}.secondTitle`)}</h2>
        <p>{t(`${section}.second`)}</p>
        {section === "sources" && <div className="credit-links">
          <Reference href="https://digital.deutsches-museum.de/">Deutsches Museum Digital</Reference>
          <Reference href="https://doi.org/10.5281/zenodo.23390321">Deutsches Museum Object Collection Metadata · 2026Q2</Reference>
          <Reference href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</Reference>
        </div>}
        {section === "architecture" && <div className="credit-links">
          <Reference href="https://github.com/pgvector/pgvector">pgvector</Reference>
          <Reference href="https://developers.openai.com/api/docs/models/text-embedding-3-large">text-embedding-3-large</Reference>
        </div>}
      </section>
      <section className="credits">
        <h2>{t(`${section}.thirdTitle`)}</h2>
        <p>{t(`${section}.third`)}</p>
      </section>
      {section === "privacy" && <>
        {process.env.VERCEL === "1" && <section className="credits">
          <h2>{t("privacy.hostingTitle")}</h2>
          <p>{t("privacy.hosting")}</p>
          {mediaHost?.endsWith(".neon.tech") && <p>{t("privacy.media", { provider: "Neon" })}</p>}
          {mediaHost?.endsWith(".pages.dev") && <p>{t("privacy.media", { provider: "Cloudflare Pages" })}</p>}
        </section>}
        <section className="credits">
          <h2>{t("privacy.fourthTitle")}</h2>
          <p>{t("privacy.fourth")}</p>
          <div className="credit-links">
            <Reference href="https://developers.openai.com/api/docs/guides/your-data">{t("privacy.providerLink")}</Reference>
          </div>
        </section>
        <section className="credits">
          <h2>{t("privacy.fifthTitle")}</h2>
          <p>{t("privacy.fifth")}</p>
          <div className="credit-links">
            <Reference href="https://github.com/guerraruy/museum-lens">{t("privacy.contactLink")}</Reference>
          </div>
        </section>
      </>}
    </article>
  );
}
