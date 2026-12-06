import { defineRouting } from "next-intl/routing";

export const localeCookie = "museumlens_locale";
export const preferenceMaxAge = 60 * 60 * 24 * 365;

export const routing = defineRouting({
  locales: ["en", "it", "pt-br"],
  defaultLocale: "en",
  localePrefix: "always",
  localeDetection: false,
  localeCookie: false,
  alternateLinks: false,
});

export type Locale = (typeof routing.locales)[number];

export const languages = {
  en: { lang: "en", label: "English", flag: "us" },
  it: { lang: "it", label: "Italiano", flag: "it" },
  "pt-br": { lang: "pt-BR", label: "Português (Brasil)", flag: "br" },
} satisfies Record<Locale, { lang: string; label: string; flag: string }>;
