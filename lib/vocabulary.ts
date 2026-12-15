import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { ContentLocale, VocabularyEntry } from "@/lib/content-model";
import { categoryIds, entryNoteMap, entryNotes, localizedText, senseTranslation } from "@/lib/content-model";

export type { VocabularyEntry } from "@/lib/content-model";
const vocabularyPath = path.join(process.cwd(), "content", "vocabulary");
let cachedEntries: VocabularyEntry[] | undefined;

export function getVocabulary(): VocabularyEntry[] {
  if (cachedEntries) return cachedEntries;
  const files = readdirSync(vocabularyPath)
    .filter((file) => file.endsWith(".json"))
    .sort((left, right) => left.localeCompare(right, "it"));
  cachedEntries = files.flatMap((file) => JSON.parse(readFileSync(path.join(vocabularyPath, file), "utf8")) as VocabularyEntry[]);
  return cachedEntries;
}

export function getPublishedVocabulary(): VocabularyEntry[] {
  return getVocabulary().filter((entry) => entry.status === "reviewed");
}

export function normalizeForSearch(value: string, locale = "it"): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase(locale).trim().replace(/\s+/g, " ");
}

type SearchEntry = VocabularyEntry;

function searchFields(entry: SearchEntry, locale: string): string[] {
  const translations = entry.senses.flatMap((sense) => Object.values(sense.translations).map((value) => value?.text ?? ""));
  const categories = categoryIds(entry);
  return [
    entry.lemma.text,
    ...entry.variants.map((variant) => variant.text),
    ...translations,
    ...entry.senses.flatMap((sense) => [...sense.examples.map((example) => example.shenedaivan), ...Object.values(sense.notes).map((note) => note?.text ?? "")]),
    ...categories,
    ...entry.senses.flatMap((sense) => sense.labels),
  ].map((value) => normalizeForSearch(value, locale));
}

function rankField(value: string, query: string, weights: [number, number, number, number]): number {
  if (!value) return Number.POSITIVE_INFINITY;
  if (value === query) return weights[0];
  if (value.startsWith(query)) return weights[1];
  if (!query.includes(" ") && value.split(/[^\p{L}\p{N}]+/u).some((word) => word.startsWith(query))) return weights[2];
  if (value.includes(query)) return weights[3];
  return Number.POSITIVE_INFINITY;
}

export function vocabularyRank(entry: SearchEntry, query: string, locale: string): number {
  const normalized = normalizeForSearch(query, locale);
  const fields = searchFields(entry, locale);
  return Math.min(...fields.map((field, index) => rankField(field, normalized, index === 0 ? [0, 10, 30, 50] : [1 + index, 15 + index, 35 + index, 55 + index])));
}

export function searchVocabulary(options: {
  query: string;
  letter?: string;
  grammarType?: string;
  limit?: number;
  offset?: number;
  locale?: ContentLocale;
}): { total: number; entries: VocabularyEntry[] } {
  const locale = options.locale ?? "en";
  const query = normalizeForSearch(options.query, locale);
  const letter = options.letter ? normalizeForSearch(options.letter, locale) : "";
  const grammarType = options.grammarType?.trim() ?? "";
  const matching = getPublishedVocabulary().filter((entry) => {
    if (letter && !normalizeForSearch(entry.lemma.text, locale).startsWith(letter)) return false;
    if (grammarType && !categoryIds(entry).includes(grammarType)) return false;
    if (!query) return true;
    return searchFields(entry, locale).some((field) => field.includes(query));
  });
  matching.sort((left, right) => {
    if (query) {
      const scoreDifference = vocabularyRank(left, query, locale) - vocabularyRank(right, query, locale);
      if (scoreDifference !== 0) return scoreDifference;
    }
    return left.lemma.text.localeCompare(right.lemma.text, locale);
  });
  const limit = Math.max(1, Math.min(options.limit ?? 60, 120));
  const offset = Math.max(0, options.offset ?? 0);
  return { total: matching.length, entries: matching.slice(offset, offset + limit) };
}

export function getGrammarTypes(): string[] {
  return [...new Set(getPublishedVocabulary().flatMap(categoryIds))].sort();
}

export function getEntryTranslation(entry: VocabularyEntry, locale: string): string {
  return senseTranslation(entry, locale);
}

export function getEntryVariantText(entry: VocabularyEntry): string {
  return entry.variants.map((variant) => variant.text).filter(Boolean).join(", ");
}

export function getEntryNotes(entry: VocabularyEntry, locale: string): string {
  return entryNotes(entry, locale);
}

export function getEntryNoteMap(entry: VocabularyEntry) {
  return entryNoteMap(entry);
}

export function getLocalizedValue(value: import("@/lib/content-model").LocalizedText | undefined, locale: string): string {
  return localizedText(value, locale);
}
