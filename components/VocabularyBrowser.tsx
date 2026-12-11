"use client";

import { useEffect, useState } from "react";
import type { VocabularyEntry } from "@/lib/vocabulary";

const typeNames: Record<string, string> = {
  agg: "Aggettivo",
  avv: "Avverbio",
  con: "Congiunzione",
  nom: "Nome proprio",
  pre: "Preposizione",
  pro: "Pronome",
  sos: "Sostantivo",
  ver: "Verbo",
};

type SearchResponse = {
  total: number;
  page: number;
  pageSize: number;
  entries: VocabularyEntry[];
};

export function VocabularyBrowser({
  initialQuery = "",
  letters,
  grammarTypes,
}: {
  initialQuery?: string;
  letters: string[];
  grammarTypes: string[];
}) {
  const [query, setQuery] = useState(initialQuery);
  const [letter, setLetter] = useState("");
  const [grammarType, setGrammarType] = useState("");
  const [response, setResponse] = useState<SearchResponse | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({ q: query, page: String(page) });
      if (letter) params.set("letter", letter);
      if (grammarType) params.set("type", grammarType);

      try {
        const result = await fetch(`/api/vocabulary?${params.toString()}`, { signal: controller.signal });
        if (!result.ok) throw new Error("La ricerca non è disponibile in questo momento.");
        setResponse((await result.json()) as SearchResponse);
      } catch (reason) {
        if (reason instanceof Error && reason.name !== "AbortError") {
          setError(reason.message);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 180);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [query, letter, grammarType, page]);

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
          <span className="sr-only">Cerca nel vocabolario</span>
          <input
            autoComplete="off"
            value={query}
            onChange={(event) => updateQuery(event.target.value)}
            placeholder="Parola, significato o esempio…"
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

      <div className="letter-filter" aria-label="Filtra per iniziale">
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
      {!loading && response?.entries.length === 0 ? (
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
