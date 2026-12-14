type SearchEntry = { sh: string; it: string; en: string; pinji: string };
type VocabularySearchEntry = SearchEntry & { falsevion: string };

export function normalizeForSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("it")
    .trim();
}

function fieldRank(value: string, query: string, weights: [number, number, number, number]): number {
  const normalized = normalizeForSearch(value);
  if (!normalized) return Number.POSITIVE_INFINITY;
  if (normalized === query) return weights[0];
  if (normalized.startsWith(query)) return weights[1];
  if (!query.includes(" ") && normalized.split(/[^\p{L}\p{N}]+/u).some((word) => word.startsWith(query))) return weights[2];
  if (normalized.includes(query)) return weights[3];
  return Number.POSITIVE_INFINITY;
}

export function vocabularyRank(entry: VocabularySearchEntry, query: string, searchIn: "sh" | "it" | "en" = "sh"): number {
  if (searchIn === "sh") {
    return Math.min(
      fieldRank(entry.sh, query, [0, 10, 30, 50]),
      fieldRank(entry.falsevion, query, [1, 11, 31, 51]),
    );
  }
  return Math.min(
    fieldRank(entry.sh, query, [0, 10, 30, 50]),
    fieldRank(searchIn === "it" ? entry.it : entry.en, query, [1, 11, 31, 51]),
    fieldRank(entry.falsevion, query, [1, 11, 31, 51]),
  );
}

export function phraseRank(entry: SearchEntry, query: string, searchIn: "it" | "en" = "en"): number {
  const preferred = fieldRank(searchIn === "it" ? entry.it : entry.en, query, [1, 11, 31, 51]);
  const shenedaivan = fieldRank(entry.sh, query, [0, 10, 30, 50]);
  return Math.min(preferred, shenedaivan);
}
