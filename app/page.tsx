import Link from "next/link";
import { getArticles } from "@/lib/articles";
import { getPhrases } from "@/lib/phrases";
import { sitePath } from "@/lib/site-path";
import { getVocabulary } from "@/lib/vocabulary";

export default function HomePage() {
  const vocabulary = getVocabulary();
  const phraseCount = getPhrases().length;
  const featured = vocabulary.find((entry) => entry.sh.toLocaleLowerCase("it") === "aburipuna") ?? vocabulary[0];
  const grammarCount = getArticles().filter((article) => article.group === "grammatica").length;

  return (
    <>
      <section className="hero-section">
        <div className="shell hero-grid">
          <div className="hero-copy">
            <p className="eyebrow"><span className="eyebrow-rule" /> La lingua del pianeta Thauran</p>
            <h1>Un nuovo modo<br />di <em>dire il mondo.</em></h1>
            <p className="hero-lede">
              Entra nello Shenedaivan: esplora le parole, scopri le regole e ascolta la voce di una lingua nata per essere flessibile e precisa.
            </p>
            <form action={sitePath("/vocabolario/")} className="hero-search" role="search">
              <span className="search-symbol" aria-hidden="true">⌕</span>
              <label className="sr-only" htmlFor="home-search-language">Lingua da cui partire</label>
              <select id="home-search-language" className="hero-search-language" name="in" defaultValue="it">
                <option value="it">Italiano</option>
                <option value="en">English</option>
                <option value="sh">Shenedaivan</option>
              </select>
              <input name="q" type="search" placeholder="Scrivi una parola o traduzione…" aria-label="Cerca nel vocabolario" />
              <button type="submit" aria-label="Avvia la ricerca">Cerca <span aria-hidden="true">→</span></button>
            </form>
            <p className="search-hint">Scegli Italiano o English per partire da una traduzione e trovare la voce Shenedaivan.</p>
          </div>

          <aside className="featured-card" aria-label="Una parola in evidenza">
            <div className="featured-topline"><span>Una parola in evidenza</span><span className="featured-index">01 / {String(vocabulary.length).padStart(5, "0")}</span></div>
            <div className="featured-leaf" aria-hidden="true">
              <svg viewBox="0 0 190 190" fill="none">
                <path d="M94 165C88 124 90 83 105 27M94 122c-27-4-44-21-46-48 24 1 43 12 50 36M98 99c28-2 48-18 54-45-24-2-45 7-56 29M90 143c-23-1-40-14-47-37 23-3 43 5 54 24M100 72c-15-20-15-41-2-60 17 17 24 38 14 57" />
                <path d="M72 91c9 12 17 21 24 31M130 67c-10 10-19 20-30 32M62 112c12 9 23 17 33 31M109 65c-3-15-6-29-11-44" />
              </svg>
            </div>
            {featured ? (
              <>
                <p className="featured-word">{featured.sh}</p>
                <p className="featured-translation">{featured.it}{featured.en ? <span> · {featured.en}</span> : null}</p>
                {featured.pinji ? <p className="featured-example">{featured.pinji.split(/\r?\n/)[0]}</p> : null}
                <Link className="text-link" href={`/vocabolario?q=${encodeURIComponent(featured.sh)}`}>
                  Apri la voce <span aria-hidden="true">↗</span>
                </Link>
              </>
            ) : <p className="featured-example">Il vocabolario sarà disponibile dopo l’importazione dei dati.</p>}
            <span className="card-ornament" aria-hidden="true">✳</span>
          </aside>
        </div>
        <div className="hero-ground" aria-hidden="true" />
      </section>

      <section className="shell explore-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Comincia da qui</p>
            <h2>Una lingua, molte <em>strade.</em></h2>
          </div>
          <p>Consulta il lessico o avvicinati alla grammatica seguendo il tuo ritmo.</p>
        </div>
        <div className="explore-grid">
          <Link className="explore-card explore-card--words" href="/vocabolario">
            <span className="card-number">01</span>
            <span className="explore-icon" aria-hidden="true">Aa</span>
            <span className="explore-card-copy">
              <strong>Il vocabolario</strong>
              <small>{vocabulary.length.toLocaleString("it-IT")} voci · ricerca in tre lingue</small>
            </span>
            <span className="card-arrow" aria-hidden="true">↗</span>
          </Link>
          <Link className="explore-card explore-card--grammar" href="/grammatica">
            <span className="card-number">02</span>
            <span className="explore-icon explore-icon--leaf" aria-hidden="true">⌁</span>
            <span className="explore-card-copy">
              <strong>La grammatica</strong>
              <small>{grammarCount} capitoli per orientarsi</small>
            </span>
            <span className="card-arrow" aria-hidden="true">↗</span>
          </Link>
          <Link className="explore-card explore-card--phrases" href="/frasi">
            <span className="card-number">03</span>
            <span className="explore-icon explore-icon--quote" aria-hidden="true">“ ”</span>
            <span className="explore-card-copy">
              <strong>Le frasi</strong>
              <small>{phraseCount.toLocaleString("it-IT")} espressioni · IT / EN</small>
            </span>
            <span className="card-arrow" aria-hidden="true">↗</span>
          </Link>
        </div>
      </section>

      <section className="quote-section">
        <div className="shell quote-inner">
          <span className="quote-mark" aria-hidden="true">“</span>
          <blockquote>Una lingua capace di essere precisa,<br />senza obbligarti ad esserlo.</blockquote>
          <p>Un principio dello Shenedaivan</p>
          <span className="quote-leaf" aria-hidden="true">❧</span>
        </div>
      </section>
    </>
  );
}
