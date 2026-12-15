import { getEntryNoteMap, getEntryTranslation, type VocabularyEntry } from "@/lib/vocabulary";

export type SeasonalPeriod = "spring" | "summer" | "autumn" | "winter" | "christmas";
export type FeaturedWord = { id: string; sh: string; it: string; en: string; notes: import("@/lib/content-model").LocalizedText };

const seasonalIds: Record<SeasonalPeriod, string[]> = {
  spring: ["daivanF-00266", "daivanF-00267", "daivanF-00274", "daivanF-00294", "daivanF-00295", "daivanM-00280", "daivanP-00094"],
  summer: ["daivanE-00354", "daivanK-00951", "daivanL-00052", "daivanU-00073", "daivanM-00291", "daivanM-00293", "daivanD-00222", "daivanN-00290", "daivanU-00082", "daivanM-00294"],
  autumn: ["daivanG-00191", "daivanG-00192", "daivanD-00440", "daivanD-00442", "daivanC-00072", "daivanC-00073"],
  winter: ["daivanS2-00348", "daivanS2-00349", "daivanD-00282", "daivanD-00286", "daivanS2-00345", "daivanS2-00351", "daivanS2-00353"],
  christmas: ["daivanA-00096", "daivanP-00640", "daivanV-00476", "daivanP-00700", "daivanM-00216", "daivanB-00071", "daivanD-00282", "daivanL-00052"],
};

export function getSeasonalWordSets(vocabulary: VocabularyEntry[]): Record<SeasonalPeriod, FeaturedWord[]> {
  const entries = new Map(vocabulary.map((entry) => [entry.legacyId, entry]));
  return Object.fromEntries(Object.entries(seasonalIds).map(([period, ids]) => [
    period,
    ids.map((id) => entries.get(id)).filter((entry): entry is VocabularyEntry => Boolean(entry && entry.lemma.text && (getEntryTranslation(entry, "it") || getEntryTranslation(entry, "en"))))
      .map((entry) => ({ id: entry.legacyId, sh: entry.lemma.text, it: getEntryTranslation(entry, "it"), en: getEntryTranslation(entry, "en"), notes: getEntryNoteMap(entry) })),
  ])) as Record<SeasonalPeriod, FeaturedWord[]>;
}
