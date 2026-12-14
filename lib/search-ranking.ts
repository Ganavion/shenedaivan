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
  const ranks = {
    sh: fieldRank(entry.sh, query, [0, 10, 30, 50]),
    falsevion: fieldRank(entry.falsevion, query, [1, 11, 31, 51]),
    it: fieldRank(entry.it, query, [2, 20, 40, 60]),
    en: fieldRank(entry.en, query, [3, 21, 41, 61]),
    pinji: fieldRank(entry.pinji, query, [4, 45, 65, 70]),
  };
  const preferred = ranks[searchIn];
  const fallback = Math.min(...Object.entries(ranks)
    .filter(([field]) => field !== searchIn)
    .map(([, rank]) => rank));
  return Math.min(preferred, fallback + 100);
}

export function phraseRank(entry: SearchEntry, query: string): number {
  return Math.min(
    fieldRank(entry.sh, query, [0, 10, 30, 50]),
    fieldRank(entry.it, query, [1, 20, 40, 60]),
    fieldRank(entry.en, query, [2, 21, 41, 61]),
    fieldRank(entry.pinji, query, [3, 45, 65, 70]),
  );
}
