import "server-only";
import { cache } from "react";
import { getPool } from "@/data/pool";
import type { Locale } from "@/i18n/routing";
import { subjects, type Filters, type Subject } from "./filters";
import type { CatalogObject, GalleryResults, ObjectDetails, Photo, SubjectCover } from "./types";

const pageSize = 12;
export const activeRelease = cache(async () => {
  const { rows } = await getPool().query<{ release_id: string }>("SELECT release_id FROM active_release");
  return rows[0]?.release_id;
});

function objectSlug(id: string) {
  return id.startsWith("deutsches-museum:") ? id.replace("deutsches-museum:", "dm-") : id.split(":")[1];
}

function recordId(slug: string) {
  if (/^dm-\d+$/.test(slug)) return slug.replace("dm-", "deutsches-museum:");
  if (/^(nmah|nasm)_[A-Za-z0-9._-]+$/.test(slug)) return `smithsonian:${slug}`;
  return null;
}

export function normalizeQuery(value: string) {
  return value.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, " ").trim();
}

function mapObject(row: Omit<CatalogObject, "slug">): CatalogObject {
  return { ...row, slug: objectSlug(row.id), photo: hostedPhoto(row.photo) };
}

function hostedPhoto(photo: Photo): Photo {
  const base = URL.parse(process.env.MUSEUMLENS_MEDIA_BASE_URL ?? "");
  if (!base || base.protocol !== "https:" || base.username || base.password || base.search || base.hash) {
    if (process.env.VERCEL && photo.compact.url.startsWith("/catalog-media/")) {
      throw new Error("Set MUSEUMLENS_MEDIA_BASE_URL to the HTTPS public photo directory.");
    }
    return photo;
  }
  if (!base.pathname.endsWith("/")) base.pathname += "/";
  const resolve = (variant: Photo["compact"]) => variant.url.startsWith("/catalog-media/")
    ? { ...variant, url: new URL(variant.url.slice(1), base).href }
    : variant;
  return { ...photo, compact: resolve(photo.compact), large: resolve(photo.large) };
}

const photoSql = `jsonb_build_object(
  'id', a.id, 'alt', alt.alt_text, 'credit', a.credit, 'license', a.license_code,
  'licenseUrl', a.license_url, 'source', coalesce(a.license_evidence->>'input_url', a.original_url)
) || (SELECT jsonb_object_agg(v.variant, jsonb_build_object(
  'url', '/' || v.public_key, 'width', v.width, 'height', v.height
)) FROM media_variants v WHERE v.asset_id = a.id)`;

const objectsSql = `
  SELECT e.record_id AS id, p.title, p.summary, p.technical_fields->>'date' AS date, e.nature,
         i.official_name AS museum, i.code AS "museumCode", ct.name AS "categoryName",
         e.primary_category_id AS category, photo.value AS photo
  FROM release_entries e
  JOIN presentations p USING (release_id, record_id)
  JOIN records r ON r.id = e.record_id
  JOIN institutions i ON i.id = r.institution_id
  JOIN category_translations ct ON ct.category_id = e.primary_category_id AND ct.locale = p.locale
  JOIN LATERAL (
    SELECT ${photoSql} AS value
    FROM entry_media em JOIN media_assets a ON a.id = em.asset_id
    JOIN media_alts alt USING (release_id, record_id, asset_id)
    WHERE em.release_id = e.release_id AND em.record_id = e.record_id AND em.is_cover AND alt.locale = p.locale
  ) photo ON true
  WHERE e.release_id = $1 AND p.locale = $2 AND e.role = 'visual' AND e.record_id = ANY($3::text[])
  ORDER BY array_position($3::text[], e.record_id)`;

export async function objectsById(release: string, locale: Locale, ids: string[]) {
  if (!ids.length) return [];
  const { rows } = await getPool().query<Omit<CatalogObject, "slug">>(objectsSql, [release, locale, ids]);
  return rows.map(mapObject);
}

export async function filteredObjectsById(release: string, locale: Locale, ids: string[], filters: Filters) {
  const { rows } = await getPool().query<{ id: string }>(
    `SELECT e.record_id AS id FROM release_entries e
     JOIN records r ON r.id = e.record_id JOIN institutions i ON i.id = r.institution_id
     WHERE e.release_id = $1 AND e.record_id = ANY($2::text[]) AND e.role = 'visual'
       AND ${objectFacetSql(3)} ORDER BY array_position($2::text[], e.record_id)`,
    [release, ids, ...facetParameters(filters)],
  );
  return objectsById(release, locale, rows.map(({ id }) => id));
}

export const getHomeCollection = cache(async (locale: Locale) => {
  const release = await activeRelease();
  if (!release) return { featured: [], themes: [], total: 0 };
  const { rows: [home] } = await getPool().query<{
    total: number;
    featured: string[];
    first: string | null;
    covers: Partial<Record<Subject, string>> | null;
  }>(
    `WITH visual AS (
       SELECT record_id, primary_category_id, feature_rank FROM release_entries
       WHERE release_id = $1 AND role = 'visual'
     ), theme_covers AS (
       SELECT DISTINCT ON (primary_category_id) primary_category_id, record_id
       FROM visual WHERE primary_category_id IS NOT NULL
       ORDER BY primary_category_id, feature_rank NULLS LAST, record_id
     )
     SELECT count(*)::int AS total, min(record_id) AS first,
       ARRAY(SELECT record_id FROM visual WHERE feature_rank IS NOT NULL ORDER BY feature_rank, record_id) AS featured,
       (SELECT jsonb_object_agg(primary_category_id, record_id) FROM theme_covers) AS covers
     FROM visual`, [release],
  );
  const featureIds = home.featured.length || !home.first ? home.featured : [home.first];
  const themeIds = subjects.flatMap((id) => {
    const cover = home.covers?.[id];
    return cover ? [cover] : [];
  });
  const objects = await objectsById(release, locale, [...new Set([...featureIds, ...themeIds])]);
  const featured = featureIds.flatMap((id) => objects.find((object) => object.id === id) ?? []);
  const themes = themeIds.flatMap((id): SubjectCover[] => {
    const cover = objects.find((object) => object.id === id);
    return cover ? [{ id: cover.category, name: cover.categoryName, photo: cover.photo }] : [];
  });
  return { featured, themes, total: home.total };
});

// Keep catalog and semantic filters identical, including institution families and date ranges.
export function objectFacetSql(first: number) {
  const [category, museum, period, nature] = [first, first + 1, first + 2, first + 3].map((n) => `$${n}`);
  return `(${category}::text IS NULL OR EXISTS (SELECT 1 FROM entry_categories c
           WHERE c.release_id = e.release_id AND c.record_id = e.record_id AND c.category_id = ${category}))
    AND (${museum}::text IS NULL OR coalesce(i.parent_id, i.id) = ${museum})
    AND (${period}::text IS NULL OR
      CASE WHEN ${period} = 'undated' THEN e.period_start_year IS NULL
           ELSE e.period_start_year <= ${period}::int + 99 AND e.period_end_year >= ${period}::int END)
    AND (${nature}::text IS NULL OR coalesce(e.nature, 'unknown') = ${nature})`;
}

export function facetParameters(filters: Filters) {
  return [filters.category, filters.museum, filters.period, filters.nature];
}

const lexicalMatches = `
  WITH exact_terms AS (
    SELECT DISTINCT rt.record_id FROM record_terms rt
    JOIN release_entries e USING (release_id, record_id)
    WHERE rt.release_id = $1 AND e.role = 'visual' AND (rt.locale IS NULL OR rt.locale = $2)
      AND (rt.normalized_term = $3 OR (
        rt.term_type = 'title' AND $3 ~ '^[a-z][a-z0-9]*( [a-z0-9]+){0,4}$' AND $3 ~ '[0-9]'
        AND position(' ' || $3 || ' ' IN ' ' || rt.normalized_term || ' ') > 0
      ))
  ), catalog AS (
    SELECT e.record_id, e.feature_rank, p.title,
           EXISTS (SELECT 1 FROM exact_terms t WHERE t.record_id = e.record_id) AS exact,
           CASE WHEN $3 <> '' THEN to_tsvector(
             'simple', translate(lower(concat_ws(' ', p.title, p.summary, p.historical_context, terms.words)),
               'àáâãäèéêëìíîïòóôõöùúûüçñ', 'aaaaaeeeeiiiiooooouuuucn')
           ) END AS keywords
    FROM release_entries e JOIN presentations p USING (release_id, record_id)
    JOIN records r ON r.id = e.record_id JOIN institutions i ON i.id = r.institution_id
    LEFT JOIN LATERAL (
      SELECT string_agg(rt.normalized_term, ' ') AS words FROM record_terms rt
      WHERE $3 <> '' AND rt.release_id = e.release_id AND rt.record_id = e.record_id
        AND (rt.locale IS NULL OR rt.locale = p.locale)
    ) terms ON true
    WHERE e.release_id = $1 AND p.locale = $2 AND e.role = 'visual'
      AND ${objectFacetSql(4)}
  ), matches AS (
    SELECT *, CASE WHEN $3 <> '' THEN ts_rank(keywords, plainto_tsquery('simple', $3)) ELSE 0 END AS rank
    FROM catalog
    WHERE ($3 = '' AND NOT $8::boolean) OR exact OR keywords @@ plainto_tsquery('simple', $3)
  )`;

function matchParameters(release: string, locale: Locale, filters: Filters, query: string) {
  const normalized = normalizeQuery(query.replace(/^dm-(\d+)$/iu, "deutsches-museum:$1"));
  return [
    release, locale, normalized, ...facetParameters(filters),
    Boolean(query.trim() && !normalized),
  ];
}

const pagedMatches = `${lexicalMatches}, selection AS (
    SELECT * FROM matches
    WHERE NOT ($11::boolean AND EXISTS (SELECT 1 FROM exact_terms)) OR exact
  )
  SELECT (SELECT count(*) FROM selection)::int AS total,
    EXISTS (SELECT 1 FROM exact_terms) AS exact, ARRAY(
    SELECT record_id FROM selection ORDER BY exact DESC, rank DESC, feature_rank NULLS LAST, title, record_id
    LIMIT $9 OFFSET $10
  ) AS ids`;

export async function findCatalogMatches(release: string, locale: Locale, filters: Filters, query: string, preferExact = false) {
  const { rows: [match] } = await getPool().query<{ total: number; ids: string[]; exact: boolean }>(
    pagedMatches,
    [...matchParameters(release, locale, filters, query), pageSize, (filters.page - 1) * pageSize, preferExact],
  );
  return { ...match, pageSize };
}

export async function searchCatalog(locale: Locale, filters: Filters, query = ""): Promise<GalleryResults> {
  const release = await activeRelease();
  if (!release) return { objects: [], total: 0, pageSize };
  const { ids, total } = await findCatalogMatches(release, locale, filters, query);
  return { objects: await objectsById(release, locale, ids), total, pageSize };
}

export async function getRandomObject(locale: Locale, filters: Filters, query: string, exactOnly = false) {
  const release = await activeRelease();
  if (!release) return { slug: null };
  const { rows } = await getPool().query<{ record_id: string }>(
    `${lexicalMatches} SELECT record_id FROM matches WHERE NOT $9::boolean OR exact ORDER BY random() LIMIT 1`,
    [...matchParameters(release, locale, filters, query), exactOnly],
  );
  return { slug: rows[0] ? objectSlug(rows[0].record_id) : null };
}

export const getObject = cache(async (locale: Locale, slug: string): Promise<ObjectDetails | undefined> => {
  const id = recordId(slug);
  if (!id) return;
  const release = await activeRelease();
  if (!release) return;
  const [object] = await objectsById(release, locale, [id]);
  if (!object) return;
  const { rows: [details] } = await getPool().query<Omit<ObjectDetails, keyof CatalogObject>>(
    `SELECT r.inventory_id AS inventory, r.source_record_id AS "sourceId",
            s.original_fields->'projection'->>'title' AS "sourceTitle", e.source_type AS "sourceType",
            s.original_language AS "sourceLanguage", s.citation_url AS "sourceUrl", s.credit AS "sourceCredit",
            s.license_code AS "sourceLicense", s.license_url AS "sourceLicenseUrl", s.source_snapshot AS "sourceSnapshot",
            ARRAY(SELECT ${photoSql} FROM entry_media em JOIN media_assets a ON a.id = em.asset_id
                  JOIN media_alts alt USING (release_id, record_id, asset_id)
                  WHERE em.release_id = e.release_id AND em.record_id = e.record_id
                    AND alt.locale = $2 AND a.kind = 'image' ORDER BY em.position) AS photos,
            ARRAY(SELECT jsonb_build_object('url', a.original_url, 'credit', a.credit,
                   'license', a.license_code, 'licenseUrl', a.license_url)
                  FROM entry_media em JOIN media_assets a ON a.id = em.asset_id
                  WHERE em.release_id = e.release_id AND em.record_id = e.record_id
                    AND a.kind = 'external_3d' ORDER BY em.position) AS viewers
     FROM release_entries e JOIN records r ON r.id = e.record_id
     JOIN source_revisions s ON s.id = e.source_revision_id
     WHERE e.release_id = $1 AND e.record_id = $3 AND e.role = 'visual'`, [release, locale, id],
  );
  return { ...object, ...details, photos: details.photos.map(hostedPhoto) };
});

export async function publishedObjectSlugs() {
  const release = await activeRelease();
  if (!release) return [];
  const { rows } = await getPool().query<{ record_id: string }>(
    "SELECT record_id FROM release_entries WHERE release_id = $1 AND role = 'visual' ORDER BY record_id", [release],
  );
  return rows.map(({ record_id }) => objectSlug(record_id));
}

export async function getRelatedObjects(locale: Locale, object: CatalogObject) {
  const release = await activeRelease();
  if (!release) return [];
  const { rows } = await getPool().query<{ record_id: string }>(
    `SELECT e.record_id FROM release_entries e
     WHERE e.release_id = $1 AND e.role = 'visual' AND e.primary_category_id = $2 AND e.record_id <> $3
     ORDER BY e.feature_rank NULLS LAST, e.record_id LIMIT 3`, [release, object.category, object.id],
  );
  return objectsById(release, locale, rows.map((row) => row.record_id));
}

export function reportCatalogError(error: unknown) {
  const code = error instanceof Error && "code" in error ? error.code : "unknown";
  console.error("Catalog read failed.", code);
  return null;
}

export type { Photo };
