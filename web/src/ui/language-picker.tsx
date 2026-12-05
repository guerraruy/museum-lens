"use client";

import { ChevronDown } from "lucide-react";
import Image from "next/image";
import { hasLocale, useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { carryCatalogQuery } from "./catalog-search";
import { languages, localeCookie, preferenceMaxAge, routing, type Locale } from "@/i18n/routing";

function Flag({ locale }: { locale: Locale }) {
  return (
    <Image
      className="language-flag"
      src={`/flags/${languages[locale].flag}.svg`}
      alt=""
      width={28}
      height={19}
      unoptimized
    />
  );
}

function saveLanguage(locale: Locale) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${localeCookie}=${locale}; Path=/; Max-Age=${preferenceMaxAge}; SameSite=Lax${secure}`;
}

export function LanguagePicker() {
  const t = useTranslations("Site");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  function chooseLanguage(next: Locale) {
    saveLanguage(next);

    if (next !== locale) {
      if (pathname === "/explore") carryCatalogQuery();
      router.replace(pathname + window.location.search + window.location.hash, { locale: next, scroll: false });
    }
  }

  return (
    <>
      <div className="desktop-languages" role="group" aria-label={t("language")}>
        {routing.locales.map((option) => (
          <button
            key={option}
            type="button"
            lang={languages[option].lang}
            title={languages[option].label}
            aria-label={languages[option].label}
            aria-pressed={option === locale}
            onClick={() => chooseLanguage(option)}
          >
            <Flag locale={option} />
          </button>
        ))}
      </div>
      <label className="mobile-language">
        <span aria-hidden="true"><Flag locale={locale} /><ChevronDown size={12} /></span>
        <select
          aria-label={t("language")}
          value={locale}
          onChange={(event) => {
            const value = event.currentTarget.value;
            if (hasLocale(routing.locales, value)) chooseLanguage(value);
          }}
        >
          {routing.locales.map((option) => (
            <option key={option} value={option} lang={languages[option].lang}>
              {languages[option].label}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
