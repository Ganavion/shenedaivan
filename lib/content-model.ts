export const contentLocales = ["it", "en", "de", "es", "ru", "ar", "ja"] as const;
export type ContentLocale = (typeof contentLocales)[number];
export type TranslationStatus = "draft" | "reviewed" | "missing";
export type LocalizedValue = { text: string | null; status: TranslationStatus };
export type LocalizedText = Partial<Record<ContentLocale, LocalizedValue>>;
export type EditorialStatus = "draft" | "reviewed";
export type ReviewFlag = "clear" | "needs_review";
export type Timestamps = { createdAt: string | null; updatedAt: string | null };

export type LexicalExample = {
  id: string;
  shenedaivan: string;
  translations: LocalizedText;
  notes?: LocalizedText;
};

export type LexicalReference = {
  type: "phrase";
  targetId: string | null;
  legacyNumber?: number;
};

export type LexicalSense = {
  id: string;
  categories: string[];
  labels: string[];
  translations: LocalizedText;
  examples: LexicalExample[];
  notes: LocalizedText;
  legacyNotes?: string;
  references: LexicalReference[];
  legacyCategoryCodes?: string[];
};

export type LexicalVariant = { id: string; text: string; kind: "legacy_unclassified" | "orthographic" | "phonetic" | "inflected" };

export type VocabularyEntry = {
  schemaVersion: 2;
  id: string;
  legacyId: string;
  lemma: { languageId: "shenedaivan"; text: string };
  variants: LexicalVariant[];
  senses: LexicalSense[];
  status: EditorialStatus;
  review: { flag: ReviewFlag; note: string | null; lastReviewedAt: string | null };
  timestamps: Timestamps;
  provenance: { sourceFile: string; sourceRecordId: string };
};

export type PhraseEntry = {
  schemaVersion: 2;
  id: string;
  legacyId: string;
  shenedaivan: string;
  pronunciation: string | null;
  translations: LocalizedText;
  status: EditorialStatus;
  review: { flag: ReviewFlag; note: string | null; lastReviewedAt: string | null };
  timestamps: Timestamps;
  provenance: { sourceFile: string; sourceRecordId: string };
};

export type ArticleGroup = "grammatica" | "approfondimenti" | "racconti";
export type ArticleEntry = {
  schemaVersion: 2;
  id: string;
  slug: string;
  group: ArticleGroup;
  title: LocalizedText;
  body: LocalizedText;
  status: EditorialStatus;
  review: { flag: ReviewFlag; note: string | null; lastReviewedAt: string | null };
  timestamps: Timestamps;
  provenance: { sourceFile: string };
};

export function localizedText(value: LocalizedText | undefined, locale: string, fallback: ContentLocale[] = ["en", "it"]): string {
  const candidates = [locale, ...fallback].filter((item, index, list) => list.indexOf(item) === index);
  for (const candidate of candidates) {
    const text = value?.[candidate as ContentLocale]?.text?.trim();
    if (text) return text;
  }
  return "";
}

export function senseTranslation(entry: VocabularyEntry, locale: string): string {
  for (const sense of entry.senses) {
    const value = localizedText(sense.translations, locale);
    if (value) return value;
  }
  return "";
}

export function legacyNotes(entry: VocabularyEntry): string {
  return entry.senses.map((sense) => sense.legacyNotes?.trim()).filter(Boolean).join("\n\n");
}

export function categoryIds(entry: VocabularyEntry): string[] {
  return [...new Set(entry.senses.flatMap((sense) => sense.categories))];
}

export function entryTranslation(entry: VocabularyEntry, locale: string): string {
  return senseTranslation(entry, locale);
}

export function entryVariants(entry: VocabularyEntry): string {
  return entry.variants.map((variant) => variant.text).filter(Boolean).join(", ");
}

export function entryLegacyNotes(entry: VocabularyEntry): string {
  return legacyNotes(entry);
}

export function normalizeContentSearch(value: string, locale = "it"): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase(locale).trim().replace(/\s+/g, " ");
}
