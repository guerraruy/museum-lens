import "server-only";
import { Document } from "@langchain/core/documents";
import { RunnableLambda } from "@langchain/core/runnables";
import pgvector from "pgvector";
import { facetParameters, normalizeQuery, objectFacetSql } from "@/catalog/catalog";
import type { Filters } from "@/catalog/filters";
import { getPool } from "@/data/pool";
import type { Locale } from "@/i18n/routing";
import { dimensions, embeddingModel } from "./config";
import type { ExecutionRecord, Metrics } from "./contracts";

type Role = "visual" | "evidence_only";
export type SourceSection = { field: string; note: number; paragraph: number; text: string };
export type SourceMetadata = {
  recordId: string;
  revisionId: string;
  revisionHash: string;
  role: Role;
  similarity: number;
  title: string;
  localizedTitle: string | null;
  sourceId: string;
  snapshot: string;
  nature: string | null;
  sourceType: string | null;
  institution: string;
  language: "en" | "de";
  url: string;
  license: string;
  licenseUrl: string;
  credit: string | null;
  sections: SourceSection[];
};
export type RankedRecord = { recordId: string; similarity: number; role: Role };
type RetrievalInput = {
  release: string;
  locale: Locale;
  filters: Filters;
  vector: number[];
  anchors: string[];
  identifiers: string[];
};
const sharedJoins = `FROM release_entries e JOIN records r ON r.id = e.record_id
  JOIN institutions i ON i.id = r.institution_id JOIN source_revisions s ON s.id = e.source_revision_id`;

export async function executionRecords(release: string, locale: Locale, metrics: Metrics) {
  const ids = [...new Set([
    ...(metrics.catalogIds ?? []),
    ...[metrics.visual, metrics.evidence, metrics.cited].flatMap((records) => records?.map(({ recordId }) => recordId) ?? []),
  ])];
  if (!ids.length) return;
  const { rows } = await getPool().query<ExecutionRecord & { recordId: string }>(
    `SELECT e.record_id AS "recordId", p.title AS "localizedTitle",
       s.original_fields->'projection'->>'title' AS "originalTitle",
       s.original_language AS "originalLanguage", i.official_name AS institution
     ${sharedJoins}
     LEFT JOIN presentations p ON p.release_id = e.release_id AND p.record_id = e.record_id AND p.locale = $2
     WHERE e.release_id = $1 AND e.record_id = ANY($3::text[])`, [release, locale, ids],
  );
  return Object.fromEntries(rows.map(({ recordId, ...record }) => [recordId, record]));
}

export async function anchorsForQuery(release: string, locale: Locale, filters: Filters, query: string) {
  const { rows } = await getPool().query<{ recordId: string; term: string; identifier: boolean }>(
    `SELECT e.record_id AS "recordId", t.normalized_term AS term, t.term_type = 'identifier' AS identifier
     FROM record_terms t JOIN release_entries e USING (release_id, record_id)
     JOIN records r ON r.id = e.record_id JOIN institutions i ON i.id = r.institution_id
     WHERE t.release_id = $1 AND (t.locale IS NULL OR t.locale = $2) AND e.role = 'visual'
       AND ${objectFacetSql(3)}
       AND (t.term_type = 'identifier' AND (t.normalized_term ~ '[a-z].*[0-9]|[0-9].*[a-z]'
            OR t.normalized_term ~ '^[0-9]{5,}$'
            OR $7 ~ (' (?:inventory|inventario) (?:number |numero )?' || t.normalized_term || ' '))
          OR t.term_type IN ('title', 'alias') AND position(' ' IN t.normalized_term) > 0
          OR t.term_type = 'model')
       AND position(' ' || t.normalized_term || ' ' IN $7) > 0
     GROUP BY e.record_id, t.normalized_term, t.term_type = 'identifier'
     ORDER BY identifier DESC, length(t.normalized_term) DESC, e.record_id LIMIT 32`,
    [release, locale, ...facetParameters(filters), ` ${normalizeQuery(query)} `],
  );
  // Prefer complete names over shorter terms nested within them.
  const longest = rows.filter(({ term, identifier }) =>
    identifier || !rows.some((other) => other.term !== term && ` ${other.term} `.includes(` ${term} `)));
  return {
    anchors: [...new Set(longest.map((row) => row.recordId))].slice(0, 8),
    identifiers: [...new Set(rows.filter((row) => row.identifier).map((row) => row.recordId))].slice(0, 8),
  };
}

function rankRecords(purpose: "visual" | "grounding") {
  return RunnableLambda.from(async (input: RetrievalInput) => {
    const { rows } = await getPool().query<RankedRecord>(
      `SELECT e.record_id AS "recordId", e.role, 1 - (v.embedding <=> $2::vector) AS similarity
       ${sharedJoins}
       JOIN embeddings v ON (v.model, v.dimensions, v.text_sha256) = ($3, $4, s.text_sha256)
       WHERE e.release_id = $1 AND ${objectFacetSql(5)}
         AND (NOT $9::boolean OR e.role = 'visual')
         AND (NOT $9::boolean OR cardinality($11::text[]) = 0 OR e.record_id = ANY($11::text[]))
       ORDER BY e.record_id = ANY($10::text[]) DESC, v.embedding <=> $2::vector, e.record_id
       LIMIT $12`,
      [input.release, pgvector.toSql(input.vector.map(Math.fround)), embeddingModel, dimensions,
        ...facetParameters(input.filters), purpose === "visual", input.anchors, input.identifiers,
        purpose === "visual" ? 12 : 18],
    );
    return { release: input.release, locale: input.locale, ranks: rows };
  });
}

export const retrieveVisual = rankRecords("visual").pipe(RunnableLambda.from(({ ranks }) => ranks));

type SourceRow = Omit<SourceMetadata, "similarity"> & { originalText: string };

export async function sourceRecords(release: string, ids: string[], locale?: Locale) {
  if (!ids.length) return [];
  const { rows } = await getPool().query<SourceRow>(
    `SELECT e.record_id AS "recordId", e.role, e.nature, e.source_type AS "sourceType",
       s.id AS "revisionId", s.revision_hash AS "revisionHash", s.original_text AS "originalText",
       coalesce(s.original_fields->'projection'->>'title', r.source_record_id) AS title,
       s.original_fields->'sections' AS sections, i.official_name AS institution, s.original_language AS language,
       s.citation_url AS url, s.credit, s.license_code AS license, s.license_url AS "licenseUrl",
       r.source_record_id AS "sourceId", s.source_snapshot AS snapshot, p.title AS "localizedTitle"
     ${sharedJoins}
     LEFT JOIN presentations p ON p.release_id = e.release_id AND p.record_id = e.record_id AND p.locale = $3
     WHERE e.release_id = $1 AND e.record_id = ANY($2::text[])
     ORDER BY array_position($2::text[], e.record_id)`, [release, ids, locale],
  );
  return rows;
}

const rankEvidence = rankRecords("grounding");
export const retrieveEvidence = rankEvidence.pipe(RunnableLambda.from(async ({ release, locale, ranks }) => {
  const rows = await sourceRecords(release, ranks.map(({ recordId }) => recordId), locale);
  const similarities = new Map(ranks.map(({ recordId, similarity }) => [recordId, similarity]));
  const documents = rows.map(({ originalText, ...metadata }) => new Document<SourceMetadata>({
    id: metadata.revisionId, pageContent: originalText,
    metadata: { ...metadata, similarity: similarities.get(metadata.recordId)! },
  }));
  return { documents, ranks };
}));
