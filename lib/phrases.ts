import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { normalizeForSearch } from "@/lib/vocabulary";

export type PhraseEntry = {
  id: string;
  sh: string;
  it: string;
  en: string;
  pinji: string;
  source: string;
};

const phrasesPath = path.join(process.cwd(), "content", "phrases");
let cachedPhrases: PhraseEntry[] | undefined;

function phraseRank(entry: PhraseEntry, query: string): number {
  const rank = (value: string, weights: [number, number, number, number]) => {
    const normalized = normalizeForSearch(value);
    if (!normalized) return Number.POSITIVE_INFINITY;
    if (normalized === query) return weights[0];
    if (normalized.startsWith(query)) return weights[1];
    if (!query.includes(" ") && normalized.split(/[^\p{L}\p{N}]+/u).some((word) => word.startsWith(query))) return weights[2];
    if (normalized.includes(query)) return weights[3];
    return Number.POSITIVE_INFINITY;
  };

  return Math.min(
    rank(entry.sh, [0, 10, 30, 50]),
    rank(entry.it, [1, 20, 40, 60]),
    rank(entry.en, [2, 21, 41, 61]),
    rank(entry.pinji, [3, 45, 65, 70]),
  );
}

export function getPhrases(): PhraseEntry[] {
  if (cachedPhrases) return cachedPhrases;
  const files = readdirSync(phrasesPath).filter((file) => file.endsWith(".json")).sort();
  cachedPhrases = files.flatMap((file) =>
    JSON.parse(readFileSync(path.join(phrasesPath, file), "utf8")) as PhraseEntry[],
  );
  return cachedPhrases;
}

export function searchPhrases(query: string, limit = 60, offset = 0) {
  const normalized = normalizeForSearch(query);
  const entries = getPhrases().filter((entry) =>
    !normalized || [entry.sh, entry.it, entry.en, entry.pinji]
      .some((value) => normalizeForSearch(value).includes(normalized)),
  );
  if (normalized) {
    entries.sort((left, right) =>
      phraseRank(left, normalized) - phraseRank(right, normalized) ||
      left.sh.localeCompare(right.sh, "it") ||
      left.it.localeCompare(right.it, "it"),
    );
  }
  return {
    total: entries.length,
    entries: entries.slice(offset, offset + Math.min(120, Math.max(1, limit))),
  };
}
