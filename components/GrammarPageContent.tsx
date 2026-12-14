"use client";

import Link from "next/link";
import type { ArticleEntry as Article, ArticleGroup } from "@/lib/content-model";
import { localizedText } from "@/lib/content-model";
import { useLocale } from "@/components/LocaleProvider";

function excerpt(body: string) {
  return body.replace(/\s+/g, " ").trim().slice(0, 180).replace(/\s+\S*$/, "") + "…";
}

export function GrammarPageContent({ articles }: { articles: Article[] }) {
  const { locale, t } = useLocale();
  const groups: ArticleGroup[] = ["grammatica", "approfondimenti", "racconti"];
  const groupName: Record<ArticleGroup, string> = { grammatica: t("grammarRules"), approfondimenti: t("grammarTopics"), racconti: t("stories") };
  const groupDescription: Record<ArticleGroup, string> = { grammatica: t("grammarRulesDescription"), approfondimenti: t("grammarTopicsDescription"), racconti: t("storiesDescription") };
  return <section className="page-section shell">
    <div className="page-intro"><p className="eyebrow">{t("grammarEyebrow")}</p><h1>{t("grammarTitle")}</h1><p>{t("grammarDescription")}</p></div>
    <div className="article-groups">
      {groups.map((group) => {
        const items = articles.filter((article) => article.group === group);
        if (!items.length) return null;
        return <section className="article-group" key={group}>
          <div className="article-group-heading"><div><p className="eyebrow">{String(items.length).padStart(2, "0")} {t("chapters")}</p><h2>{groupName[group]}</h2></div><p>{groupDescription[group]}</p></div>
          <div className="article-grid">{items.map((article, index) => <Link className="article-card" href={`/grammatica/${article.slug}`} key={article.slug}><span className="article-card-number">{String(index + 1).padStart(2, "0")}</span><span className="article-card-title">{localizedText(article.title, locale)}</span><span className="article-card-excerpt">{excerpt(localizedText(article.body, locale))}</span><span className="article-card-link">{t("readChapter")} <span aria-hidden="true">↗</span></span></Link>)}</div>
        </section>;
      })}
    </div>
  </section>;
}
