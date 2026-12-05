"use client";

import { Menu } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { LanguagePicker } from "./language-picker";
import { SiteBrand } from "./site-brand";
import { ThemeToggle } from "./theme-toggle";

const links = [
  { href: "/", message: "home" },
  { href: "/explore", message: "explore" },
  { href: "/exhibitions", message: "exhibitions" },
  { href: "/about", message: "about" },
] as const;

export function SiteHeader() {
  const t = useTranslations("Site");
  const pathname = usePathname();

  function renderNavigation() {
    return (
      <nav aria-label={t("navigation")}>
        {links.map(({ href, message }) => (
          <Link
            key={href}
            href={href}
            onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")}
            aria-current={pathname === href ? "page" : undefined}
          >
            {t(message)}
          </Link>
        ))}
      </nav>
    );
  }

  return (
    <header className="site-header">
      <a className="skip-link" href="#main">{t("skip")}</a>
      <div className="wrap header-inner">
        <SiteBrand />
        <div className="desktop-navigation">{renderNavigation()}</div>
        <div className="header-controls">
          <ThemeToggle />
          <LanguagePicker />
          <details
            className="mobile-navigation"
            onKeyDown={(event) => {
              if (event.key === "Escape" && event.currentTarget.open) {
                event.currentTarget.open = false;
                event.currentTarget.querySelector("summary")?.focus();
              }
            }}
          >
            <summary aria-label={t("menu")}><Menu size={23} aria-hidden /></summary>
            {renderNavigation()}
          </details>
        </div>
      </div>
    </header>
  );
}
