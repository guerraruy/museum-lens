import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { SiteBrand } from "./site-brand";

export function SiteFooter() {
  const t = useTranslations("Site");
  return (
    <footer className="site-footer">
      <div className="wrap footer-inner">
        <SiteBrand />
        <p>{t("independent")}</p>
        <nav className="credit-links" aria-label={t("footerNavigation")}>
          <Link className="text-link" href="/sources">{t("sources")}</Link>
          <Link className="text-link" href="/architecture">{t("architecture")}</Link>
          <Link className="text-link" href="/privacy">{t("privacy")}</Link>
        </nav>
      </div>
    </footer>
  );
}
