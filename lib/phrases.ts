import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { ContentLocale, PhraseEntry } from "@/lib/content-model";
import { localizedText } from "@/lib/content-model";
import { normalizeForSearch } from "@/lib/vocabulary";

export type { PhraseEntry } from "@/lib/content-model";
const phrasesPath = path.join(process.cwd(), "content", "phrases");
let cachedPhrases: PhraseEntry[] | undefined;

export function getPhrases(): PhraseEntry[] {
  if (cachedPhrases) return cachedPhrases;
  const files = readdirSync(phrasesPath).filter((file) => file.endsWith(".json") && file !== "index.json").sort();
  cachedPhrases = files.flatMap((file) => JSON.parse(readFileSync(path.join(phrasesPath, file), "utf8")) as PhraseEntry[]);
  return cachedPhrases;
}

export function getPublishedPhrases(): PhraseEntry[] {
  return getPhrases().filter((entry) => entry.status === "reviewed");
}

export function getPhraseTranslation(entry: PhraseEntry, locale: string): string {
  return localizedText(entry.translations, locale);
}

export function phraseRank(entry: PhraseEntry, query: string, locale: ContentLocale = "en"): number {
  const normalized = normalizeForSearch(query, locale);
  const fields = [entry.shenedaivan, getPhraseTranslation(entry, locale), entry.pronunciation ?? ""]
    .map((value) => normalizeForSearch(value, locale));
  const scores = fields.map((value, index) => {
    if (!value) return Number.POSITIVE_INFINITY;
    if (value === normalized) return index;
    if (value.startsWith(normalized)) return 10 + index;
    if (!normalized.includes(" ") && value.split(/[^\p{L}\p{N}]+/u).some((word) => word.startsWith(normalized))) return 30 + index;
    if (value.includes(normalized)) return 50 + index;
    return Number.POSITIVE_INFINITY;
  });
  return Math.min(...scores);
}

export function searchPhrases(query: string, limit = 60, offset = 0, locale: ContentLocale = "en") {
  const normalized = normalizeForSearch(query, locale);
  const entries = getPublishedPhrases().filter((entry) => !normalized || [entry.shenedaivan, getPhraseTranslation(entry, locale)]
    .some((value) => normalizeForSearch(value, locale).includes(normalized)));
  if (normalized) entries.sort((left, right) => phraseRank(left, normalized, locale) - phraseRank(right, normalized, locale) || left.shenedaivan.localeCompare(right.shenedaivan, locale));
  return { total: entries.length, entries: entries.slice(offset, offset + Math.min(120, Math.max(1, limit))) };
}
