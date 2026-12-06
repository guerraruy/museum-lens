import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import type { ReactNode } from "react";
import { languages, routing } from "@/i18n/routing";
import { setLocaleFromParams } from "@/i18n/set-locale";
import { SiteFooter } from "@/ui/site-footer";
import { SiteHeader } from "@/ui/site-header";
import { initializeTheme } from "@/ui/theme";
import "../globals.css";

export const metadata: Metadata = {
  title: { default: "MuseumLens AI", template: "%s · MuseumLens AI" },
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const locale = await setLocaleFromParams(params);
  const { Catalog, Discovery, Exhibitions, Site } = await getMessages();

  return (
    <html lang={languages[locale].lang} data-theme="dark" suppressHydrationWarning>
      <head>
        {/* Run before paint, including on server-rendered pages. */}
        <script dangerouslySetInnerHTML={{ __html: initializeTheme }} />
      </head>
      <body>
        <NextIntlClientProvider locale={locale} messages={{ Catalog, Discovery, Exhibitions, Site }}>
          <SiteHeader />
          <main id="main" tabIndex={-1}>{children}</main>
          <SiteFooter />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
