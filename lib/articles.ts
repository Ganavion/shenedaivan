import { readFileSync } from "node:fs";
import path from "node:path";
import type { ArticleEntry, ArticleGroup } from "@/lib/content-model";
import { localizedText } from "@/lib/content-model";

export type Article = ArticleEntry;
export type { ArticleGroup } from "@/lib/content-model";
const articlesPath = path.join(process.cwd(), "content", "articles");
let cachedArticles: Article[] | undefined;

export function getArticles(): Article[] {
  if (cachedArticles) return cachedArticles;
  const index = JSON.parse(readFileSync(path.join(articlesPath, "index.json"), "utf8")) as { entries: Array<Omit<Article, "schemaVersion" | "body"> & { file: string }> };
  cachedArticles = index.entries.map(({ file, ...metadata }) => {
    const body = JSON.parse(readFileSync(path.join(articlesPath, file), "utf8")) as Pick<Article, "body">;
    return { schemaVersion: 2, ...metadata, body: body.body };
  });
  return cachedArticles;
}

export function getArticle(slug: string): Article | undefined {
  return getArticles().find((article) => article.slug === slug && article.status === "reviewed");
}

export function getPublishedArticles(): Article[] {
  return getArticles().filter((article) => article.status === "reviewed");
}

export function getArticleTitle(article: Article, locale: string): string {
  return localizedText(article.title, locale);
}

export function getArticleBody(article: Article, locale: string): string {
  return localizedText(article.body, locale);
}
