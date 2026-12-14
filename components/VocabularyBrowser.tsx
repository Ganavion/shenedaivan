"use client";

import { useEffect, useState } from "react";
import type { VocabularyEntry } from "@/lib/vocabulary";
import { normalizeForSearch, vocabularyRank } from "@/lib/search-ranking";
import { sitePath } from "@/lib/site-path";

const typeNames: Record<string, string> = {
  agg: "Aggettivo",
  avv: "Avverbio",
  con: "Congiunzione",
  nom: "Nome proprio",
  pre: "Preposizione",
  pro: "Pronome",
  sos: "Sostantivo",
  art: "Articolo",
  ver: "Verbo",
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
    if (!response.ok) throw new Error("Non riesco a caricare l’indice del vocabolario.");
    return response.json() as Promise<PublicManifest>;
  });
  return manifestRequest;
}

function loadVocabularyFile(file: string) {
  let request = vocabularyRequests.get(file);
  if (!request) {
    request = fetch(sitePath(`/data/vocabulary/${encodeURIComponent(file)}`)).then((response) => {
      if (!response.ok) throw new Error("Non riesco a caricare una parte del vocabolario.");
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
  const [query, setQuery] = useState("");
  const [searchIn, setSearchIn] = useState<"sh" | "it" | "en">("it");
  const [letter, setLetter] = useState("");
  const [grammarType, setGrammarType] = useState("");
  const [response, setResponse] = useState<SearchResponse | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlQuery = params.get("q");
    const urlSearchIn = params.get("in");
    if (urlQuery) setQuery(urlQuery);
    if (urlSearchIn === "sh" || urlSearchIn === "it" || urlSearchIn === "en") setSearchIn(urlSearchIn);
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
          return [entry.sh, entry.it, entry.en, entry.pinji, entry.falsevion]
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
        if (active && reason instanceof Error) setError(reason.message);
      } finally {
        if (active) setLoading(false);
      }
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [query, searchIn, letter, grammarType, page]);

  function updateQuery(value: string) {
    setQuery(value);
    setPage(1);
  }

  function updateLetter(value: string) {
    setLetter(value);
    setPage(1);
  }

  function updateSearchIn(value: "sh" | "it" | "en") {
    setSearchIn(value);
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
      <div className="search-language-control">
        <span className="search-language-label">Da quale lingua parti?</span>
        <div className="search-language-options" role="group" aria-label="Lingua di partenza della ricerca">
          {([["sh", "Shenedaivan"], ["it", "Italiano"], ["en", "English"]] as const).map(([value, label]) => (
            <button
              className={searchIn === value ? "search-language-option is-selected" : "search-language-option"}
              type="button"
              key={value}
              aria-pressed={searchIn === value}
              onClick={() => updateSearchIn(value)}
            >{label}</button>
          ))}
        </div>
        <p className="search-language-hint">Scrivi una parola o un significato: nei risultati vedrai subito la voce in Shenedaivan.</p>
      </div>
      <div className="dictionary-toolbar">
        <label className="dictionary-search">
          <span className="search-symbol" aria-hidden="true">⌕</span>
          <span className="sr-only">Cerca nel vocabolario</span>
          <input
            autoComplete="off"
            value={query}
            onChange={(event) => updateQuery(event.target.value)}
            placeholder={searchIn === "sh" ? "Scrivi una parola in Shenedaivan…" : searchIn === "it" ? "Scrivi una parola o traduzione in italiano…" : "Type a word or meaning in English…"}
          />
          {query ? <button className="clear-search" type="button" onClick={() => updateQuery("")} aria-label="Cancella la ricerca">×</button> : null}
        </label>
        <label className="filter-select">
          <span className="sr-only">Filtra per categoria grammaticale</span>
          <select value={grammarType} onChange={(event) => updateType(event.target.value)}>
            <option value="">Tutte le categorie</option>
            {grammarTypes.map((type) => <option key={type} value={type}>{typeNames[type] ?? type}</option>)}
          </select>
        </label>
      </div>

      <div className="letter-filter" aria-label="Filtra per iniziale Shenedaivan">
        <span className="letter-filter-hint">Oppure sfoglia le voci Shenedaivan per iniziale</span>
        <button className={!letter ? "letter-button is-selected" : "letter-button"} type="button" onClick={() => updateLetter("")}>Tutte</button>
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
        <p>{loading ? "Cerco nel vocabolario…" : response ? `${response.total.toLocaleString("it-IT")} ${response.total === 1 ? "voce trovata" : "voci trovate"}` : ""}</p>
        {response && response.total > 0 ? <span>Voci {visibleFrom}–{visibleTo}</span> : null}
      </div>

      {error ? <div className="notice notice--error" role="alert">{error}</div> : null}
      {!loading && !query.trim() && !letter && !grammarType ? (
        <div className="empty-state">
          <span className="empty-leaf" aria-hidden="true">⌁</span>
          <h2>Da dove iniziamo?</h2>
          <p>Scrivi una parola o scegli un’iniziale per esplorare il vocabolario.</p>
        </div>
      ) : null}
      {!loading && (query.trim() || letter || grammarType) && response?.entries.length === 0 ? (
        <div className="empty-state">
          <span className="empty-leaf" aria-hidden="true">⌁</span>
          <h2>Nessuna voce trovata</h2>
          <p>Prova una forma diversa o rimuovi un filtro.</p>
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
                  {entry.falsevion ? <p className="entry-variant">Variante: <span>{entry.falsevion}</span></p> : null}
                </div>
                <div className="entry-tags">
                  {entry.grammarTypes.map((type) => <span className="type-pill" key={type}>{typeNames[type] ?? type}</span>)}
                </div>
              </div>
              <div className="entry-translations">
                {entry.it ? <p><span>IT</span>{entry.it}</p> : null}
                {entry.en ? <p><span>EN</span>{entry.en}</p> : null}
              </div>
              {entry.pinji ? (
                <details className="entry-examples">
                  <summary>Esempi e note <span aria-hidden="true">＋</span></summary>
                  <p>{entry.pinji}</p>
                </details>
              ) : null}
              {entry.faukon.length ? <p className="entry-reference">Riferimenti Faukon: {entry.faukon.join(", ")}</p> : null}
            </div>
            <span className="entry-number" aria-hidden="true">{entry.id.slice(-5)}</span>
          </article>
        ))}
      </div>

      {hasMore ? (
        <div className="load-more-wrap">
          <button className="button button--outline" type="button" onClick={() => setPage((current) => current + 1)} disabled={loading}>
            {loading ? "Caricamento…" : "Mostra altre voci"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
