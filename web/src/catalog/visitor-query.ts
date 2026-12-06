export function isMuseumQuery(text: string) {
  return !/[\p{Cc}]|[^\s@]+@[^\s@]+\.[^\s@]+|https?:\/\/|(?:\+\d[\d ().-]{7,}\d|\b\d{3}[-. ]\d{3}[-. ]\d{4}\b)/iu.test(text);
}
