"use client";

import { useEffect, useState } from "react";
import type { VocabularyEntry } from "@/lib/vocabulary";
import { normalizeForSearch, vocabularyRank } from "@/lib/search-ranking";
import { sitePath } from "@/lib/site-path";
import { useLocale } from "@/components/LocaleProvider";
import { vocabularyLanguage } from "@/lib/i18n";

const typeMessages: Record<string, Parameters<ReturnType<typeof useLocale>["t"]>[0]> = {
  agg: "typeAdjective", avv: "typeAdverb", con: "typeConjunction", nom: "typeProper",
  pre: "typePreposition", pro: "typePronoun", sos: "typeNoun", art: "typeArticle", ver: "typeVerb",
};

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
          if (normalizedLetter && !normalizeForSearch(entry.sh).startsWith(normalizedLetter)) return false;
          if (grammarType && !entry.grammarTypes.includes(grammarType)) return false;
          if (!normalizedQuery) return true;
          const translation = searchIn === "it" ? entry.it : entry.en;
          return [entry.sh, translation, entry.falsevion]
            .some((value) => normalizeForSearch(value).includes(normalizedQuery));
        });

        matching.sort((left, right) => {
          if (normalizedQuery) {
            const scoreDifference = vocabularyRank(left, normalizedQuery, searchIn) - vocabularyRank(right, normalizedQuery, searchIn);
            if (scoreDifference !== 0) return scoreDifference;
          }
          return left.sh.localeCompare(right.sh, "it") || left.it.localeCompare(right.it, "it");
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
            {grammarTypes.map((type) => <option key={type} value={type}>{typeMessages[type] ? t(typeMessages[type]) : type}</option>)}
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
                  <h2>{entry.sh}</h2>
                  {entry.falsevion ? <p className="entry-variant">{t("shVariant")} <span>{entry.falsevion}</span></p> : null}
                </div>
                <div className="entry-tags">
                  {entry.grammarTypes.map((type) => <span className="type-pill" key={type}>{typeMessages[type] ? t(typeMessages[type]) : type}</span>)}
                </div>
              </div>
              <div className="entry-translations">
                {searchIn === "it" && entry.it ? <p><span>IT</span>{entry.it}</p> : null}
                {searchIn === "en" && entry.en ? <p><span>EN</span>{entry.en}</p> : null}
              </div>
              {entry.pinji ? (
                <details className="entry-examples">
                  <summary>{t("examplesNotes")} <span aria-hidden="true">＋</span></summary>
                  <p>{entry.pinji}</p>
                </details>
              ) : null}
              {entry.faukon.length ? <p className="entry-reference">{t("references")} {entry.faukon.join(", ")}</p> : null}
            </div>
            <span className="entry-number" aria-hidden="true">{entry.id.slice(-5)}</span>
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
