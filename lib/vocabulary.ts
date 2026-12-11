import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

export type VocabularyEntry = {
  id: string;
  sh: string;
  it: string;
  en: string;
  faukon: number[];
  pinji: string;
  falsevion: string;
  grammarTypes: string[];
  source: string;
};

const vocabularyPath = path.join(process.cwd(), "content", "vocabulary");
let cachedEntries: VocabularyEntry[] | undefined;

export function getVocabulary(): VocabularyEntry[] {
  if (cachedEntries) return cachedEntries;

  const files = readdirSync(vocabularyPath)
    .filter((file) => file.endsWith(".json"))
    .sort((left, right) => left.localeCompare(right, "it"));

  cachedEntries = files.flatMap((file) =>
    JSON.parse(readFileSync(path.join(vocabularyPath, file), "utf8")) as VocabularyEntry[],
  );
  return cachedEntries;
}

export function normalizeForSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("it")
    .trim();
}

function fieldRank(value: string, query: string, weights: {
  exact: number;
  prefix: number;
  wordStart: number;
  contains: number;
}): number {
  const normalized = normalizeForSearch(value);
  if (!normalized) return Number.POSITIVE_INFINITY;
  if (normalized === query) return weights.exact;
  if (normalized.startsWith(query)) return weights.prefix;
  if (!query.includes(" ") && normalized.split(/[^\p{L}\p{N}]+/u).some((word) => word.startsWith(query))) {
    return weights.wordStart;
  }
  if (normalized.includes(query)) return weights.contains;
  return Number.POSITIVE_INFINITY;
}

function vocabularyRank(entry: VocabularyEntry, query: string): number {
  return Math.min(
    fieldRank(entry.sh, query, { exact: 0, prefix: 10, wordStart: 30, contains: 50 }),
    fieldRank(entry.falsevion, query, { exact: 1, prefix: 11, wordStart: 31, contains: 51 }),
    fieldRank(entry.it, query, { exact: 2, prefix: 20, wordStart: 40, contains: 60 }),
    fieldRank(entry.en, query, { exact: 3, prefix: 21, wordStart: 41, contains: 61 }),
    fieldRank(entry.pinji, query, { exact: 4, prefix: 45, wordStart: 65, contains: 70 }),
  );
}

export function searchVocabulary(options: {
  query: string;
  letter?: string;
  grammarType?: string;
  limit?: number;
  offset?: number;
}): { total: number; entries: VocabularyEntry[] } {
  const query = normalizeForSearch(options.query);
  const letter = options.letter ? normalizeForSearch(options.letter) : "";
  const grammarType = options.grammarType?.trim() ?? "";
  const matching = getVocabulary().filter((entry) => {
    if (letter && !normalizeForSearch(entry.sh).startsWith(letter)) return false;
    if (grammarType && !entry.grammarTypes.includes(grammarType)) return false;
    if (!query) return true;

    return [entry.sh, entry.it, entry.en, entry.pinji, entry.falsevion]
      .some((value) => normalizeForSearch(value).includes(query));
  });

  matching.sort((left, right) => {
    if (query) {
      const relevanceDifference = vocabularyRank(left, query) - vocabularyRank(right, query);
      if (relevanceDifference !== 0) return relevanceDifference;
    }
    return left.sh.localeCompare(right.sh, "it") || left.it.localeCompare(right.it, "it");
  });
  const limit = Math.max(1, Math.min(options.limit ?? 60, 120));
  const offset = Math.max(0, options.offset ?? 0);
  return { total: matching.length, entries: matching.slice(offset, offset + limit) };
}

export function getGrammarTypes(): string[] {
  return [...new Set(getVocabulary().flatMap((entry) => entry.grammarTypes))].sort();
}
