import "server-only";
import type { Metadata } from "next";
import type { Photo } from "@/catalog/types";
import { productionDeployment, publicOrigin } from "@/discovery/config";
import { languages, routing, type Locale } from "@/i18n/routing";

export function indexableOrigin() {
  return productionDeployment() ? publicOrigin() : undefined;
}

export function localizedLinks(origin: string, path: string) {
  return Object.fromEntries([
    ...routing.locales.map((locale) => [languages[locale].lang, `${origin}/${locale}${path}`]),
    ["x-default", `${origin}/en${path}`],
  ]);
}

export function pageMetadata(locale: Locale, path: string, title: string, description: string, photo?: Photo): Metadata {
  const origin = indexableOrigin();
  if (!origin) return { title, description, robots: { index: false, follow: false } };
  const canonical = `${origin}/${locale}${path}`;
  const ogLocale = { en: "en_US", it: "it_IT", "pt-br": "pt_BR" };
  return {
    title, description,
    alternates: { canonical, languages: localizedLinks(origin, path) },
    openGraph: {
      type: "website", siteName: "MuseumLens AI", title, description, url: canonical,
      locale: ogLocale[locale],
      alternateLocale: routing.locales.filter((other) => other !== locale).map((other) => ogLocale[other]),
      images: photo && [{ ...photo.large, url: new URL(photo.large.url, origin), alt: photo.alt }],
    },
  };
}
