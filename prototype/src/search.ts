import { objects, types, type MuseumObject } from './data/objects';

const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const tokens = (text: string) => normalize(text).match(/[a-z0-9]+/g) ?? [];
const ignored = new Set(tokens(
  'a an and the or for of to in on by from with why how which who when what where do does did was were is are can could would used use early first work show tell me about find era came between ' +
  'o a os as um uma de do da dos das no na nos nas e ou para por com sem em que qual quais como quando quem onde sobre foi foram eram ser funciona funcionava funcionavam usava usavam primeiros primeiras eram mande mandava enviava me encontre ' +
  'il la le lo gli i un una di del dei della delle da dal dallo al alla nel nella nei nelle e o per con come quanto quale quali quando chi dove che era erano funzionava funzionavano primi prime usato usati trovare trovavano inviava',
));
const queryTerms = (query: string) => [...new Set(tokens(query))].filter(term => !ignored.has(term) && term.length > 1);

const indexes = objects.map(object => ({
  object,
  title: new Set(tokens([...object.title, object.originalTitle].join(' '))),
  subject: new Set(tokens([object.aliases, ...object.category.title, ...object.catalogTypes, ...types[object.type], object.id].join(' '))),
  context: new Set(tokens([...object.summary, ...object.date, object.museumName, object.museum].join(' '))),
}));

function match(words: Set<string>, term: string) {
  if (words.has(term)) return true;
  if (term.length < 5 || /^\d/.test(term)) return false;
  return [...words].some(word => word.length >= 5 &&
    (word.startsWith(term) && word.length - term.length <= 2 ||
      term.startsWith(word) && term.length - word.length <= 2));
}

export function search(query: string): MuseumObject[] {
  if (!query.trim()) return objects;
  const terms = queryTerms(query);
  if (!terms.length) return [];
  const scored = indexes.map(({ object, title, subject, context }) => {
    const score = terms.reduce((sum, term) =>
      sum + (match(title, term) ? 8 : match(subject, term) ? 5 : match(context, term) ? 2 : 0), 0);
    return { object, score };
  });
  const best = Math.max(...scored.map(hit => hit.score));
  return scored.filter(hit => hit.score >= Math.max(2, best * .4))
    .sort((a, b) => b.score - a.score).map(hit => hit.object);
}

export const collectionFacets = ['category', 'period', 'type', 'museum'] as const;
export type CollectionFacet = typeof collectionFacets[number];

export function matchFacet(object: MuseumObject, facet: CollectionFacet, value: string) {
  if (!value) return true;
  if (facet === 'category') return object.category.id === value;
  if (facet === 'period') {
    if (value === 'unknown') return !object.years.length;
    const start = Number(value);
    return object.years.some(year => year >= start && year < start + 100);
  }
  return object[facet] === value;
}

export function filterCollection(hits: MuseumObject[], params: URLSearchParams) {
  return hits.filter(object => collectionFacets.every(facet => matchFacet(object, facet, params.get(facet) ?? '')));
}

export function exhibitionTopicParams(topic: string, collection?: URLSearchParams) {
  const params = new URLSearchParams({ topic });
  if (collection) {
    params.set('from', 'explore');
    for (const facet of collectionFacets) {
      const value = collection.get(facet);
      if (value) params.set(facet, value);
    }
  }
  return params;
}

export function matchesEditorialQuestion(query: string, questions: readonly string[]) {
  const terms = queryTerms(query);
  const editorialTerms = new Set(questions.flatMap(queryTerms));
  const matches = terms.filter(term => match(editorialTerms, term)).length;
  return terms.length > 0 && matches >= Math.ceil(terms.length * 0.6);
}

export function outsideScope(query: string) {
  const pattern = /\b(fashion|moda|haute couture|calcio|football|soccer|futebol|baseball|painting|paintings|pintura|quadro|dipinto|monalisa|mona lisa|recipe|recipes|ricetta|ricette|receita|culinaria|politics|politica|novel|poesia|celebrity)\b/;
  return pattern.test(normalize(query));
}
