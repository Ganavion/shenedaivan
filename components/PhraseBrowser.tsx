"use client";

import { useEffect, useState } from "react";
import type { PhraseEntry } from "@/lib/phrases";
import { normalizeForSearch, phraseRank } from "@/lib/search-ranking";
import { sitePath } from "@/lib/site-path";
import { useLocale } from "@/components/LocaleProvider";
import { vocabularyLanguage } from "@/lib/i18n";

type PhraseResponse = { total: number; page: number; pageSize: number; entries: PhraseEntry[] };
type PublicManifest = { phrases: string[] };
let manifestRequest: Promise<PublicManifest> | undefined;
const phraseRequests = new Map<string, Promise<PhraseEntry[]>>();

function getPublicManifest() {
  manifestRequest ??= fetch(sitePath("/data/manifest.json")).then((response) => {
    if (!response.ok) throw new Error("manifest");
    return response.json() as Promise<PublicManifest>;
  });
  return manifestRequest;
}

function loadPhraseFile(file: string) {
  let request = phraseRequests.get(file);
  if (!request) {
    request = fetch(sitePath(`/data/phrases/${encodeURIComponent(file)}`)).then((response) => {
      if (!response.ok) throw new Error("phrases");
      return response.json() as Promise<PhraseEntry[]>;
    });
    phraseRequests.set(file, request);
  }
  return request;
}

export function PhraseBrowser() {
  const { locale, t } = useLocale();
  const searchIn = vocabularyLanguage(locale);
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
          [entry.sh, searchIn === "it" ? entry.it : entry.en]
            .some((value) => normalizeForSearch(value).includes(normalizedQuery)),
        );
        matching.sort((left, right) =>
          phraseRank(left, normalizedQuery, searchIn) - phraseRank(right, normalizedQuery, searchIn) ||
          left.sh.localeCompare(right.sh, "it") || left.it.localeCompare(right.it, "it"),
        );
        setResponse({
          total: matching.length,
          page,
          pageSize: 60,
          entries: matching.slice((page - 1) * 60, page * 60),
        });
      } catch (reason) {
        if (active && reason instanceof Error) setError(t(reason.message === "manifest" ? "searchErrorPhrases" : "searchErrorPhrasePart"));
      } finally {
        if (active) setLoading(false);
      }
    }, 180);
    return () => { active = false; window.clearTimeout(timeout); };
  }, [query, page, searchIn, t]);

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
        <span className="sr-only">{t("searchPhrase")}</span>
        <input value={query} onChange={(event) => changeQuery(event.target.value)} placeholder={t("phraseSearch")} />
        {query ? <button className="clear-search" type="button" onClick={() => changeQuery("")} aria-label={t("clearSearch")}>×</button> : null}
      </label>
      <div className="results-heading" aria-live="polite">
        <p>{loading ? t("searchingPhrases") : response ? `${response.total.toLocaleString(locale)} ${t("phrasesAvailable")}` : ""}</p>
        {response && response.total > 0 ? <span>{(page - 1) * 60 + 1}–{Math.min(page * 60, response.total)}</span> : null}
      </div>
      {error ? <div className="notice notice--error" role="alert">{error}</div> : null}
      {!loading && !query.trim() ? (
        <div className="empty-state"><span className="empty-leaf" aria-hidden="true">⌁</span><h2>{t("searchPhrase")}</h2><p>{t("searchPhraseCopy")}</p></div>
      ) : null}
      {!loading && query.trim() && response?.entries.length === 0 ? (
        <div className="empty-state"><span className="empty-leaf" aria-hidden="true">⌁</span><h2>{t("noPhrase")}</h2><p>{t("noPhraseCopy")}</p></div>
      ) : null}
      <div className="phrase-list">
        {response?.entries.map((phrase) => (
          <article className="phrase-card" key={phrase.id}>
            <p className="phrase-original">{phrase.sh}</p>
            <div className="entry-translations">
              {searchIn === "it" && phrase.it ? <p><span>IT</span>{phrase.it}</p> : null}
              {searchIn === "en" && phrase.en ? <p><span>EN</span>{phrase.en}</p> : null}
            </div>
            {phrase.pinji ? <p className="phrase-note">{phrase.pinji}</p> : null}
          </article>
        ))}
      </div>
      {hasMore ? <div className="load-more-wrap"><button className="button button--outline" type="button" onClick={() => setPage((current) => current + 1)} disabled={loading}>{loading ? t("loading") : t("more")}</button></div> : null}
    </div>
  );
}
