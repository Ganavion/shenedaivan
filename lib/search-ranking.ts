import type { ContentLocale, PhraseEntry, VocabularyEntry } from "@/lib/content-model";
import { categoryIds, entryLegacyNotes, entryTranslation, entryVariants, normalizeContentSearch } from "@/lib/content-model";

export const normalizeForSearch = normalizeContentSearch;

export function vocabularyRank(entry: VocabularyEntry, query: string, locale: string) {
  const q = normalizeForSearch(query, locale);
  const fields = [entry.lemma.text, entryVariants(entry), entryTranslation(entry, locale), entryLegacyNotes(entry), ...categoryIds(entry)];
  const scores = fields.map((field, index) => {
    const value = normalizeForSearch(field, locale);
    if (!value) return Number.POSITIVE_INFINITY;
    if (value === q) return index === 0 ? 0 : 1 + index;
    if (value.startsWith(q)) return 10 + index;
    if (!q.includes(" ") && value.split(/[^\p{L}\p{N}]+/u).some((word) => word.startsWith(q))) return 30 + index;
    if (value.includes(q)) return 50 + index;
    return Number.POSITIVE_INFINITY;
  });
  return Math.min(...scores);
}

export function phraseRank(entry: PhraseEntry, query: string, locale: ContentLocale = "en") {
  const q = normalizeForSearch(query, locale);
  const localized = entry.translations[locale]?.text ?? entry.translations.en?.text ?? entry.translations.it?.text ?? "";
  const fields = [entry.shenedaivan, localized, entry.pronunciation ?? ""];
  return Math.min(...fields.map((field, index) => {
    const value = normalizeForSearch(field, locale);
    if (!value) return Number.POSITIVE_INFINITY;
    if (value === q) return index;
    if (value.startsWith(q)) return 10 + index;
    if (!q.includes(" ") && value.split(/[^\p{L}\p{N}]+/u).some((word) => word.startsWith(q))) return 30 + index;
    return value.includes(q) ? 50 + index : Number.POSITIVE_INFINITY;
  }));
}
