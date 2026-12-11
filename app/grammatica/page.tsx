import type { Metadata } from "next";
import Link from "next/link";
import { getArticles, type ArticleGroup } from "@/lib/articles";

export const metadata: Metadata = {
  title: "Grammatica e testi",
  description: "Regole, approfondimenti e racconti dello Shenedaivan.",
};

const groupNames: Record<ArticleGroup, string> = {
  grammatica: "Le regole della lingua",
  approfondimenti: "Temi e approfondimenti",
  racconti: "Racconti",
};

const groupDescriptions: Record<ArticleGroup, string> = {
  grammatica: "Dalle basi alle forme verbali: i capitoli per capire come funziona lo Shenedaivan.",
  approfondimenti: "Liste tematiche e piccole esplorazioni del lessico e dell’immaginario della lingua.",
  racconti: "Storie e testi che danno voce allo Shenedaivan.",
};

function excerpt(body: string) {
  return body.replace(/\s+/g, " ").trim().slice(0, 180).replace(/\s+\S*$/, "") + "…";
}

export default function GrammarPage() {
  const articles = getArticles();
  const groups = ["grammatica", "approfondimenti", "racconti"] as ArticleGroup[];

  return (
    <section className="page-section shell">
      <div className="page-intro">
        <p className="eyebrow">Regole, idee e storie</p>
        <h1>La lingua prende <em>forma.</em></h1>
        <p>Un percorso tra le strutture dello Shenedaivan e i contenuti che ne raccontano il mondo.</p>
      </div>
      <div className="article-groups">
        {groups.map((group) => {
          const items = articles.filter((article) => article.group === group);
          if (!items.length) return null;
          return (
            <section className="article-group" key={group}>
              <div className="article-group-heading">
                <div>
                  <p className="eyebrow">{String(items.length).padStart(2, "0")} capitoli</p>
                  <h2>{groupNames[group]}</h2>
                </div>
                <p>{groupDescriptions[group]}</p>
              </div>
              <div className="article-grid">
                {items.map((article, index) => (
                  <Link className="article-card" href={`/grammatica/${article.slug}`} key={article.slug}>
                    <span className="article-card-number">{String(index + 1).padStart(2, "0")}</span>
                    <span className="article-card-title">{article.title}</span>
                    <span className="article-card-excerpt">{excerpt(article.body)}</span>
                    <span className="article-card-link">Leggi il capitolo <span aria-hidden="true">↗</span></span>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </section>
  );
}
