"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { VocabularyEntry } from "@/lib/content-model";
import { normalizeForSearch, vocabularyRank } from "@/lib/search-ranking";
import { sitePath } from "@/lib/site-path";
import { useLocale } from "@/components/LocaleProvider";
import { vocabularyLanguage } from "@/lib/i18n";
import { entryLegacyNotes, entryTranslation, entryVariants, categoryIds } from "@/lib/content-model";
import categories from "@/content/taxonomies/lexical-categories.json";

const categoryLabels = new Map(categories.map((category) => [category.id, category.labels]));

type SearchResponse = {
  total: number;
  page: number;
  pageSize: number;
  entries: VocabularyEntry[];
};

type PublicManifest = { vocabulary: string[]; vocabularyByLetter: Record<string, string[]> };
let manifestRequest: Promise<PublicManifest> | undefined;
const vocabularyRequests = new Map<string, Promise<VocabularyEntry[]>>();

function getPublicManifest() {
  manifestRequest ??= fetch(sitePath("/data/manifest.json")).then((response) => {
    if (!response.ok) throw new Error("manifest");
    return response.json() as Promise<PublicManifest>;
  });
  return manifestRequest;
}

function loadVocabularyFile(file: string) {
  let request = vocabularyRequests.get(file);
  if (!request) {
    request = fetch(sitePath(`/data/vocabulary/${encodeURIComponent(file)}`)).then((response) => {
      if (!response.ok) throw new Error("vocabulary");
      return response.json() as Promise<VocabularyEntry[]>;
    });
    vocabularyRequests.set(file, request);
  }
  return request;
}

export function VocabularyBrowser({
  letters,
  grammarTypes,
}: {
  letters: string[];
  grammarTypes: string[];
}) {
  const { locale, t } = useLocale();
  const searchIn = vocabularyLanguage(locale);
  const [query, setQuery] = useState("");
  const [letter, setLetter] = useState("");
  const [grammarType, setGrammarType] = useState("");
  const [response, setResponse] = useState<SearchResponse | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlQuery = params.get("q");
    if (urlQuery) setQuery(urlQuery);
  }, []);

  useEffect(() => {
    let active = true;
    const timeout = window.setTimeout(async () => {
      setLoading(true);
      setError("");

      if (!query.trim() && !letter && !grammarType) {
        setResponse({ total: 0, page, pageSize: 60, entries: [] });
        setLoading(false);
        return;
      }

      try {
        const manifest = await getPublicManifest();
        const files = query.trim() || grammarType
          ? manifest.vocabulary
          : manifest.vocabularyByLetter[letter] ?? [];
        const chunks = await Promise.all(files.map(loadVocabularyFile));
        if (!active) return;

        const normalizedQuery = normalizeForSearch(query);
        const normalizedLetter = normalizeForSearch(letter);
        const matching = chunks.flat().filter((entry) => {
          if (normalizedLetter && !normalizeForSearch(entry.lemma.text).startsWith(normalizedLetter)) return false;
          if (grammarType && !categoryIds(entry).includes(grammarType)) return false;
          if (!normalizedQuery) return true;
          const translation = entryTranslation(entry, searchIn);
          const legacyNotes = entryLegacyNotes(entry);
          const variants = entryVariants(entry);
          return [entry.lemma.text, translation, variants, legacyNotes]
            .some((value) => normalizeForSearch(value).includes(normalizedQuery));
        });

        matching.sort((left, right) => {
          if (normalizedQuery) {
            const scoreDifference = vocabularyRank(left, normalizedQuery, searchIn) - vocabularyRank(right, normalizedQuery, searchIn);
            if (scoreDifference !== 0) return scoreDifference;
          }
          return left.lemma.text.localeCompare(right.lemma.text, "it") || entryTranslation(left, "it").localeCompare(entryTranslation(right, "it"), "it");
        });
        setResponse({
          total: matching.length,
          page,
          pageSize: 60,
          entries: matching.slice((page - 1) * 60, page * 60),
        });
      } catch (reason) {
        if (active && reason instanceof Error) setError(t(reason.message === "manifest" ? "searchErrorManifest" : "searchErrorChunk"));
      } finally {
        if (active) setLoading(false);
      }
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [query, searchIn, letter, grammarType, page, t]);

  function updateQuery(value: string) {
    setQuery(value);
    setPage(1);
  }

  function updateLetter(value: string) {
    setLetter(value);
    setPage(1);
  }

  function updateType(value: string) {
    setGrammarType(value);
    setPage(1);
  }

  const visibleFrom = response?.total ? (page - 1) * (response?.pageSize ?? 60) + 1 : 0;
  const visibleTo = response ? Math.min(page * response.pageSize, response.total) : 0;
  const hasMore = Boolean(response && page * response.pageSize < response.total);

  return (
    <div className="dictionary-browser">
      <div className="dictionary-toolbar">
        <label className="dictionary-search">
          <span className="search-symbol" aria-hidden="true">⌕</span>
          <span className="sr-only">{t("dictionarySearch")}</span>
          <input
            autoComplete="off"
            value={query}
            onChange={(event) => updateQuery(event.target.value)}
            placeholder={t("searchPlaceholder")}
          />
          {query ? <button className="clear-search" type="button" onClick={() => updateQuery("")} aria-label={t("clearSearch")}>×</button> : null}
        </label>
        <label className="filter-select">
          <span className="sr-only">{t("categoryFilter")}</span>
          <select value={grammarType} onChange={(event) => updateType(event.target.value)}>
            <option value="">{t("allCategories")}</option>
            {grammarTypes.map((type) => <option key={type} value={type}>{categoryLabels.get(type)?.[locale as keyof (typeof categories)[number]["labels"]] ?? type}</option>)}
          </select>
        </label>
      </div>

      <div className="letter-filter" aria-label={t("browseLetters")}>
        <span className="letter-filter-hint">{t("browseLetters")}</span>
        <button className={!letter ? "letter-button is-selected" : "letter-button"} type="button" onClick={() => updateLetter("")}>{t("all")}</button>
        {letters.map((value) => (
          <button
            className={letter === value ? "letter-button is-selected" : "letter-button"}
            type="button"
            key={value}
            onClick={() => updateLetter(value)}
            aria-pressed={letter === value}
          >{value}</button>
        ))}
      </div>

      <div className="results-heading" aria-live="polite">
        <p>{loading ? t("searching") : response ? `${response.total.toLocaleString(locale)} ${response.total === 1 ? t("entryFound") : t("entriesFound")}` : ""}</p>
        {response && response.total > 0 ? <span>{visibleFrom}–{visibleTo} {t("entries")}</span> : null}
      </div>

      {error ? <div className="notice notice--error" role="alert">{error}</div> : null}
      {!loading && !query.trim() && !letter && !grammarType ? (
        <div className="empty-state">
          <span className="empty-leaf" aria-hidden="true">⌁</span>
          <h2>{t("startSearch")}</h2>
          <p>{t("startSearchCopy")}</p>
        </div>
      ) : null}
      {!loading && (query.trim() || letter || grammarType) && response?.entries.length === 0 ? (
        <div className="empty-state">
          <span className="empty-leaf" aria-hidden="true">⌁</span>
          <h2>{t("noEntry")}</h2>
          <p>{t("noEntryCopy")}</p>
        </div>
      ) : null}

      <div className="entry-list">
        {response?.entries.map((entry) => (
          <article className="entry-card" key={entry.id}>
            <div className="entry-main">
              <div className="entry-heading">
                <div>
                  <p className="entry-language">Shenedaivan</p>
                  <h2>{entry.lemma.text}</h2>
                  {entryVariants(entry) ? <p className="entry-variant">{t("shVariant")} <span>{entryVariants(entry)}</span></p> : null}
                </div>
                <div className="entry-tags">
                  {categoryIds(entry).map((type) => <span className="type-pill" key={type}>{categoryLabels.get(type)?.[locale as keyof (typeof categories)[number]["labels"]] ?? type}</span>)}
                </div>
              </div>
              <div className="entry-translations">
                {entryTranslation(entry, searchIn) ? <p><span>{searchIn.toUpperCase()}</span>{entryTranslation(entry, searchIn)}</p> : null}
              </div>
              {entryLegacyNotes(entry) ? (
                <details className="entry-examples">
                  <summary>{t("examplesNotes")} <span aria-hidden="true">＋</span></summary>
                  <p>{entryLegacyNotes(entry)}</p>
                </details>
              ) : null}
              {entry.senses.some((sense) => sense.references.length) ? <p className="entry-reference">{t("references")} {entry.senses.flatMap((sense) => sense.references).map((reference, index) => reference.targetId ? <span key={reference.targetId}><Link href={`/frasi?id=${encodeURIComponent(reference.targetId)}`}>{reference.legacyNumber ?? index + 1}</Link>{index < entry.senses.flatMap((sense) => sense.references).length - 1 ? ", " : ""}</span> : <span key={`missing-${index}`}>{reference.legacyNumber ?? "?"}</span>)}</p> : null}
            </div>
            <span className="entry-number" aria-hidden="true">{entry.legacyId.slice(-5)}</span>
          </article>
        ))}
      </div>

      {hasMore ? (
        <div className="load-more-wrap">
          <button className="button button--outline" type="button" onClick={() => setPage((current) => current + 1)} disabled={loading}>
            {loading ? t("loading") : t("loadMore")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
