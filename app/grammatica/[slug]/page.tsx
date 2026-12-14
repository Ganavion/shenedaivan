import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getArticle, getArticles, getArticleTitle } from "@/lib/articles";
import { ArticlePageContent } from "@/components/ArticlePageContent";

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
  return { title: article ? getArticleTitle(article, "en") : "Capitolo" };
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) notFound();

  return <ArticlePageContent article={article} />;
}
