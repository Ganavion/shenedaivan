"use client";

import { useEffect, useState } from "react";
import type { PhraseEntry } from "@/lib/phrases";
import { normalizeForSearch, phraseRank } from "@/lib/search-ranking";
import { sitePath } from "@/lib/site-path";

type PhraseResponse = { total: number; page: number; pageSize: number; entries: PhraseEntry[] };
type PublicManifest = { phrases: string[] };
let manifestRequest: Promise<PublicManifest> | undefined;
const phraseRequests = new Map<string, Promise<PhraseEntry[]>>();

function getPublicManifest() {
  manifestRequest ??= fetch(sitePath("/data/manifest.json")).then((response) => {
    if (!response.ok) throw new Error("Non riesco a caricare l’indice delle frasi.");
    return response.json() as Promise<PublicManifest>;
  });
  return manifestRequest;
}

function loadPhraseFile(file: string) {
  let request = phraseRequests.get(file);
  if (!request) {
    request = fetch(sitePath(`/data/phrases/${encodeURIComponent(file)}`)).then((response) => {
      if (!response.ok) throw new Error("Non riesco a caricare una parte del frasario.");
      return response.json() as Promise<PhraseEntry[]>;
    });
    phraseRequests.set(file, request);
  }
  return request;
}

export function PhraseBrowser() {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [response, setResponse] = useState<PhraseResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const timeout = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      if (!query.trim()) {
        setResponse({ total: 0, page: 1, pageSize: 60, entries: [] });
        setLoading(false);
        return;
      }

      try {
        const manifest = await getPublicManifest();
        const chunks = await Promise.all(manifest.phrases.map(loadPhraseFile));
        if (!active) return;
        const normalizedQuery = normalizeForSearch(query);
        const matching = chunks.flat().filter((entry) =>
          [entry.sh, entry.it, entry.en, entry.pinji]
            .some((value) => normalizeForSearch(value).includes(normalizedQuery)),
        );
        matching.sort((left, right) =>
          phraseRank(left, normalizedQuery) - phraseRank(right, normalizedQuery) ||
          left.sh.localeCompare(right.sh, "it") || left.it.localeCompare(right.it, "it"),
        );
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
    return () => { active = false; window.clearTimeout(timeout); };
  }, [query, page]);

  function changeQuery(value: string) {
    setPage(1);
    setResponse(null);
    setQuery(value);
  }

  const hasMore = Boolean(response && page * response.pageSize < response.total);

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
        {response && response.total > 0 ? <span>Voci {(page - 1) * 60 + 1}–{Math.min(page * 60, response.total)}</span> : null}
      </div>
      {error ? <div className="notice notice--error" role="alert">{error}</div> : null}
      {!loading && !query.trim() ? (
        <div className="empty-state"><span className="empty-leaf" aria-hidden="true">⌁</span><h2>Cerca una frase</h2><p>Scrivi una frase o una traduzione per esplorare il frasario.</p></div>
      ) : null}
      {!loading && query.trim() && response?.entries.length === 0 ? (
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
