"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { sitePath } from "@/lib/site-path";
import { entryNoteMap, entryTranslation, type VocabularyEntry } from "@/lib/content-model";
import type { FeaturedWord, SeasonalPeriod } from "@/lib/seasonal-words";

type PublicManifest = { vocabulary: string[] };
let allVocabularyRequest: Promise<VocabularyEntry[]> | undefined;

function loadAllVocabulary() {
  allVocabularyRequest ??= fetch(sitePath("/data/manifest.json")).then(async (response) => {
    if (!response.ok) throw new Error("manifest");
    const manifest = await response.json() as PublicManifest;
    const lists = await Promise.all(manifest.vocabulary.map(async (file) => {
      const part = await fetch(sitePath(`/data/vocabulary/${encodeURIComponent(file)}`));
      if (!part.ok) throw new Error("vocabulary");
      return part.json() as Promise<VocabularyEntry[]>;
    }));
    return lists.flat();
  }).catch((error) => {
    allVocabularyRequest = undefined;
    throw error;
  });
  return allVocabularyRequest;
}

function periodForDate(date: Date): SeasonalPeriod {
  const month = date.getMonth();
  if (month === 11 && date.getDate() <= 26) return "christmas";
  if (month === 11 || month <= 1) return "winter";
  if (month <= 4) return "spring";
  if (month <= 7) return "summer";
  return "autumn";
}

function pick<T,>(items: T[]): T | undefined {
  return items.length ? items[Math.floor(Math.random() * items.length)] : undefined;
}

export function HomePageContent({ vocabularyCount, phraseCount, grammarCount, seasonalWords }: {
  vocabularyCount: number;
  phraseCount: number;
  grammarCount: number;
  seasonalWords: Record<SeasonalPeriod, FeaturedWord[]>;
}) {
  const { locale, t } = useLocale();
  const [featured, setFeatured] = useState<FeaturedWord>();
  const [source, setSource] = useState<"seasonal" | "random">("seasonal");
  const [drawing, setDrawing] = useState(false);
  const [drawError, setDrawError] = useState(false);
  const knownLanguage = locale === "it" ? t("it") : t("en");
  const number = new Intl.NumberFormat(locale);

  useEffect(() => {
    const selected = pick(seasonalWords[periodForDate(new Date())]);
    if (selected) setFeatured(selected);
  }, [seasonalWords]);

  async function drawRandomWord() {
    setDrawing(true);
    setDrawError(false);
    try {
      const entries = await loadAllVocabulary();
      const key = locale === "it" ? "it" : "en";
      const candidates = entries.filter((entry) => entry.lemma.text.trim() && entryTranslation(entry, key).trim());
      const selected = pick(candidates);
      if (!selected) throw new Error("empty vocabulary");
      setFeatured({ id: selected.legacyId, sh: selected.lemma.text, it: entryTranslation(selected, "it"), en: entryTranslation(selected, "en"), notes: entryNoteMap(selected) });
      setSource("random");
    } catch {
      setDrawError(true);
    } finally {
      setDrawing(false);
    }
  }

  return (
    <>
      <section className="hero-section">
        <div className="shell hero-grid">
          <div className="hero-copy">
            <p className="eyebrow"><span className="eyebrow-rule" /> {t("planet")}</p>
            <h1>{t("heroTitle").split("\n").map((line, index) => <span key={index}>{index > 0 ? <br /> : null}{index === 1 ? <em>{line}</em> : line}</span>)}</h1>
            <p className="hero-lede">{t("heroLead")}</p>
            <form action={sitePath("/vocabolario/")} className="hero-search" role="search">
              <span className="search-symbol" aria-hidden="true">⌕</span>
              <input name="q" type="search" placeholder={t("searchPlaceholder")} aria-label={t("dictionarySearch")} />
              <button type="submit">{t("search")} <span aria-hidden="true">→</span></button>
            </form>
            <p className="search-hint">{t("searchHint", { language: knownLanguage })}</p>
          </div>

          <aside className="featured-card" aria-label={t("featured")}>
            <div className="featured-topline"><span>{t("featured")}</span><span className="featured-index">{featured ? `${String(featured.id).slice(-5)} / ${String(vocabularyCount).padStart(5, "0")}` : "—"}</span></div>
            <div className="featured-leaf" aria-hidden="true"><svg viewBox="0 0 190 190" fill="none"><path d="M94 165C88 124 90 83 105 27M94 122c-27-4-44-21-46-48 24 1 43 12 50 36M98 99c28-2 48-18 54-45-24-2-45 7-56 29M90 143c-23-1-40-14-47-37 23-3 43 5 54 24M100 72c-15-20-15-41-2-60 17 17 24 38 14 57" /><path d="M72 91c9 12 17 21 24 31M130 67c-10 10-19 20-30 32M62 112c12 9 23 17 33 31M109 65c-3-15-6-29-11-44" /></svg></div>
            {featured ? <>
              <p className="featured-source">{t(source === "seasonal" ? "seasonalWord" : "randomWordSource")}</p>
              <p className="featured-word">{featured.sh}</p>
              <p className="featured-translation">{locale === "it" ? featured.it : featured.en}</p>
              {featured.notes[locale]?.text || featured.notes.en?.text ? <p className="featured-example">{(featured.notes[locale]?.text ?? featured.notes.en?.text)?.split(/\r?\n/)[0]}</p> : null}
              <Link className="text-link" href={`/vocabolario?q=${encodeURIComponent(featured.sh)}`}>{t("openEntry")} <span aria-hidden="true">↗</span></Link>
            </> : <p className="featured-example">{t("choosingSeasonalWord")}</p>}
            <button type="button" className="featured-random" onClick={drawRandomWord} disabled={drawing}>
              {drawing ? t("loadingRandomWord") : t("drawRandomWord")} <span aria-hidden="true">↻</span>
            </button>
            {drawError ? <p className="featured-error" role="status">{t("randomWordError")}</p> : null}
            <span className="card-ornament" aria-hidden="true">✳</span>
          </aside>
        </div>
        <div className="hero-ground" aria-hidden="true" />
      </section>

      <section className="shell explore-section">
        <div className="section-heading"><div><p className="eyebrow">{t("startHere")}</p><h2>{t("manyPaths")}</h2></div><p>{t("exploreCopy")}</p></div>
        <div className="explore-grid">
          <Link className="explore-card explore-card--words" href="/vocabolario"><span className="card-number">01</span><span className="explore-icon" aria-hidden="true">Aa</span><span className="explore-card-copy"><strong>{t("vocabulary")}</strong><small>{t("wordCount", { count: number.format(vocabularyCount), language: knownLanguage })}</small></span><span className="card-arrow" aria-hidden="true">↗</span></Link>
          <Link className="explore-card explore-card--grammar" href="/grammatica"><span className="card-number">02</span><span className="explore-icon explore-icon--leaf" aria-hidden="true">⌁</span><span className="explore-card-copy"><strong>{t("grammar")}</strong><small>{t("grammarCount", { count: number.format(grammarCount) })}</small></span><span className="card-arrow" aria-hidden="true">↗</span></Link>
          <Link className="explore-card explore-card--phrases" href="/frasi"><span className="card-number">03</span><span className="explore-icon explore-icon--quote" aria-hidden="true">“ ”</span><span className="explore-card-copy"><strong>{t("phrases")}</strong><small>{t("phraseCount", { count: number.format(phraseCount) })}</small></span><span className="card-arrow" aria-hidden="true">↗</span></Link>
        </div>
      </section>

      <section className="quote-section"><div className="shell quote-inner"><span className="quote-mark" aria-hidden="true">“</span><blockquote>{t("quote")}</blockquote><p>{t("quoteCaption")}</p><span className="quote-leaf" aria-hidden="true">❧</span></div></section>
    </>
  );
}
