import type { MetadataRoute } from "next";
import { publishedObjectSlugs } from "@/catalog/catalog";
import { indexableOrigin, localizedLinks } from "@/config/metadata";
import { editorialExhibitions } from "@/exhibitions/editorial";
import { routing } from "@/i18n/routing";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = indexableOrigin();
  if (!origin) return [];
  const [objects, exhibitions] = await Promise.all([publishedObjectSlugs(), editorialExhibitions("en")]);
  const paths = [
    "", "/explore", "/exhibitions", "/about", "/architecture", "/privacy", "/sources",
    ...objects.map((slug) => `/objects/${slug}`),
    ...exhibitions.map(({ slug }) => `/exhibitions/${slug}`),
  ];
  return paths.flatMap((path) => {
    const languages = localizedLinks(origin, path);
    return routing.locales.map((locale) => ({ url: `${origin}/${locale}${path}`, alternates: { languages } }));
  });
}
