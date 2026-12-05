import { ChevronRight } from "lucide-react";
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
        <Link className="text-link" href="/about#credits">
          {t("sources")} <ChevronRight size={16} aria-hidden />
        </Link>
      </div>
    </footer>
  );
}
