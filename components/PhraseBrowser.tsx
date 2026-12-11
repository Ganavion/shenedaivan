"use client";

import { useEffect, useState } from "react";
import type { PhraseEntry } from "@/lib/phrases";

type PhraseResponse = { total: number; page: number; pageSize: number; entries: PhraseEntry[] };

export function PhraseBrowser() {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [response, setResponse] = useState<PhraseResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({ q: query, page: String(page) });
        const result = await fetch(`/api/phrases?${params.toString()}`, { signal: controller.signal });
        if (!result.ok) throw new Error("La ricerca non è disponibile in questo momento.");
        const nextPage = (await result.json()) as PhraseResponse;
        setResponse((current) => page === 1 ? nextPage : current ? { ...nextPage, entries: [...current.entries, ...nextPage.entries] } : nextPage);
      } catch (reason) {
        if (reason instanceof Error && reason.name !== "AbortError") setError(reason.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 180);
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [query, page]);

  function changeQuery(value: string) {
    setPage(1);
    setResponse(null);
    setQuery(value);
  }

  const hasMore = Boolean(response && response.entries.length < response.total);

  return (
    <div className="dictionary-browser">
      <label className="dictionary-search phrase-search">
        <span className="search-symbol" aria-hidden="true">⌕</span>
        <span className="sr-only">Cerca tra le frasi</span>
        <input value={query} onChange={(event) => changeQuery(event.target.value)} placeholder="Cerca una frase o una traduzione…" />
        {query ? <button className="clear-search" type="button" onClick={() => changeQuery("")} aria-label="Cancella la ricerca">×</button> : null}
      </label>
      <div className="results-heading" aria-live="polite">
        <p>{loading ? "Cerco nelle frasi…" : response ? `${response.total.toLocaleString("it-IT")} frasi disponibili` : ""}</p>
        {response && response.total > 0 ? <span>Visualizzate {Math.min(response.entries.length, response.total).toLocaleString("it-IT")}</span> : null}
      </div>
      {error ? <div className="notice notice--error" role="alert">{error}</div> : null}
      {!loading && response?.entries.length === 0 ? (
        <div className="empty-state"><span className="empty-leaf" aria-hidden="true">⌁</span><h2>Nessuna frase trovata</h2><p>Prova una forma diversa o una traduzione.</p></div>
      ) : null}
      <div className="phrase-list">
        {response?.entries.map((phrase) => (
          <article className="phrase-card" key={phrase.id}>
            <p className="phrase-original">{phrase.sh}</p>
            <div className="entry-translations">
              {phrase.it ? <p><span>IT</span>{phrase.it}</p> : null}
              {phrase.en ? <p><span>EN</span>{phrase.en}</p> : null}
            </div>
            {phrase.pinji ? <p className="phrase-note">{phrase.pinji}</p> : null}
          </article>
        ))}
      </div>
      {hasMore ? <div className="load-more-wrap"><button className="button button--outline" type="button" onClick={() => setPage((current) => current + 1)} disabled={loading}>{loading ? "Caricamento…" : "Mostra altre frasi"}</button></div> : null}
    </div>
  );
}
