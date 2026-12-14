"use client";

import Link from "next/link";
import type { ArticleEntry as Article } from "@/lib/content-model";
import { localizedText } from "@/lib/content-model";
import { useLocale } from "@/components/LocaleProvider";

export function ArticlePageContent({ article }: { article: Article }) {
  const { locale, t } = useLocale();
  const body = localizedText(article.body, locale);
  const title = localizedText(article.title, locale);
  const paragraphs = body.split(/\n{2,}/).filter(Boolean);
  const groupLabel = article.group === "grammatica" ? t("grammar") : article.group === "racconti" ? t("story") : t("exploration");
  return <article className="article-page shell">
    <Link className="back-link" href="/grammatica">← {t("backGrammar")}</Link>
    <header className="article-page-header"><p className="eyebrow">{groupLabel}</p><h1>{title}<em>.</em></h1></header>
    <div className="article-reading-column">{paragraphs.map((paragraph, index) => <p className="article-paragraph" key={`${index}-${paragraph}`}>{paragraph.trim()}</p>)}</div>
    <div className="article-endmark" aria-hidden="true">✳</div>
  </article>;
}
