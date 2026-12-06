import { notFound } from "next/navigation";
import { cache } from "react";
import { reportCatalogError } from "@/catalog/catalog";
import { pageMetadata } from "@/config/metadata";
import { editorialExhibitions } from "@/exhibitions/editorial";
import { setLocaleFromParams } from "@/i18n/set-locale";
import { ExhibitionVisit } from "@/ui/exhibition-visit";

export const dynamic = "force-dynamic";
const shows = cache(editorialExhibitions);

export async function generateMetadata({ params }: PageProps<"/[locale]/exhibitions/[slug]">) {
  const locale = await setLocaleFromParams(params);
  const { slug } = await params;
  const exhibition = (await shows(locale).catch(reportCatalogError))?.find((show) => show.slug === slug);
  return exhibition ? pageMetadata(locale, `/exhibitions/${slug}`, exhibition.tour.title,
    exhibition.tour.introduction.text, exhibition.cover.photo) : {};
}

export default async function EditorialExhibition({ params }: PageProps<"/[locale]/exhibitions/[slug]">) {
  const locale = await setLocaleFromParams(params);
  const { slug } = await params;
  const exhibitions = await shows(locale).catch(reportCatalogError) ?? [];
  const exhibition = exhibitions.find((show) => show.slug === slug);
  if (!exhibition) notFound();
  const connected = slug === "learning-to-fly" ? "navigation-measurement" : slug === "navigation-measurement" ? "learning-to-fly" : undefined;
  const related = exhibitions.filter((show) => show.slug === connected).map(({ slug, tour }) => ({ slug, title: tour.title }));

  return <ExhibitionVisit tour={exhibition.tour} cover={exhibition.cover} related={related} />;
}
