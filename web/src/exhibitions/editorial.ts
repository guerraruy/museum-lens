import "server-only";
import { activeRelease, objectsById } from "@/catalog/catalog";
import { resolveReferences, type Passage } from "@/discovery/grounding";
import { sourceRecords } from "@/discovery/retrieval";
import type { Locale } from "@/i18n/routing";
import type { Tour, TourClaim } from "./contracts";
import content from "./editorial-content.json";

const index: Record<Locale, number> = { en: 0, it: 1, "pt-br": 2 };
const recordId = (id: string) => `smithsonian:${id}`;
type Draft = (typeof content.tours)[number];
type Claim = Draft["introduction"];

export async function editorialExhibitions(locale: Locale) {
  const release = await activeRelease();
  if (!release) return [];
  const ids = Object.keys(content.revisions).map(recordId);
  const [objects, sources] = await Promise.all([objectsById(release, locale, ids), sourceRecords(release, ids, locale)]);
  const objectMap = new Map(objects.map((object) => [object.id, object]));
  const sourceMap = new Map(sources.map((source) => [source.recordId, source]));
  const language = index[locale];

  return content.tours.flatMap((draft) => {
    const cover = objectMap.get(recordId(draft.cover));
    if (!cover || draft.stages.some(({ id }) => !objectMap.has(recordId(id))
      || sourceMap.get(recordId(id))?.revisionHash !== content.revisions[id as keyof typeof content.revisions])) return [];

    const passages = new Map<string, Passage>();
    function localize({ text, evidence }: Claim): TourClaim {
      const evidenceIds = evidence.map((locator) => {
        const [id, note] = locator.split(":");
        const source = sourceMap.get(recordId(id));
        const section = source?.sections?.find((section) => section.note === Number(note) && section.paragraph === 0);
        const date = note === "date" && source?.originalText.split("\n").find((line) => line.startsWith("Dates:"));
        if (!source || (!section && !date)) throw new Error("Editorial evidence locator is missing.");
        if (!passages.has(locator)) passages.set(locator, {
          id: locator, recordId: source.recordId, field: section ? `${section.field} · ${section.note + 1}.${section.paragraph + 1}` : "Dates",
          text: section?.text || String(date),
        });
        return locator;
      });
      return { text: text[language], evidenceIds };
    }

    const introduction = localize(draft.introduction);
    const conclusion = localize(draft.conclusion);
    const stages = draft.stages.map((stage) => ({
      objectId: recordId(stage.id),
      object: objectMap.get(recordId(stage.id))!,
      heading: stage.heading[language],
      claims: stage.claims.map(localize),
      connection: stage.connection ? localize(stage.connection) : null,
    }));
    const references = resolveReferences([...passages.values()], sources);
    if (!references) return [];
    const tour: Tour = { title: draft.title[language], introduction, stages, conclusion, limitation: "", references };
    return [{ slug: draft.slug, cover, tour }];
  });
}
