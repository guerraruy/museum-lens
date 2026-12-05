import type { Subject } from "./filters";

export type PhotoVariant = { url: string; width: number; height: number };
export type Photo = {
  id: string;
  alt: string;
  compact: PhotoVariant;
  large: PhotoVariant;
  credit: string;
  license: string;
  licenseUrl: string;
  source: string;
};

export type CatalogObject = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  date: string | null;
  nature: string | null;
  museum: string;
  museumCode: string;
  category: Subject;
  categoryName: string;
  photo: Photo;
};

export type ObjectDetails = CatalogObject & {
  inventory: string | null;
  sourceId: string;
  sourceTitle: string | null;
  sourceType: string | null;
  sourceLanguage: "en" | "de";
  sourceUrl: string;
  sourceCredit: string | null;
  sourceLicense: string;
  sourceLicenseUrl: string;
  sourceSnapshot: string;
  photos: Photo[];
  viewers: { url: string; credit: string; license: string; licenseUrl: string }[];
};

export type GalleryResults = { objects: CatalogObject[]; total: number; pageSize: number };
export type SubjectCover = { id: Subject; name: string; photo: Photo };
