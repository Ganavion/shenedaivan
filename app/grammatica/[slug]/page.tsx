import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getArticle, getArticles } from "@/lib/articles";

export function generateStaticParams() {
  return getArticles().map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticle(slug);
  return { title: article?.title ?? "Capitolo" };
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) notFound();

  const paragraphs = article.body.split(/\n{2,}/).filter(Boolean);
  return (
    <article className="article-page shell">
      <Link className="back-link" href="/grammatica">← Torna a grammatica e testi</Link>
      <header className="article-page-header">
        <p className="eyebrow">{article.group === "grammatica" ? "Grammatica" : article.group === "racconti" ? "Racconto" : "Approfondimento"}</p>
        <h1>{article.title}<em>.</em></h1>
      </header>
      <div className="article-reading-column">
        {paragraphs.map((paragraph, index) => <p className="article-paragraph" key={`${index}-${paragraph}`}>{paragraph.trim()}</p>)}
      </div>
      <div className="article-endmark" aria-hidden="true">✳</div>
    </article>
  );
}
