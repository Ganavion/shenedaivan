import { readFileSync } from "node:fs";
import path from "node:path";

export type ArticleGroup = "grammatica" | "approfondimenti" | "racconti";

export type Article = {
  slug: string;
  title: string;
  group: ArticleGroup;
  source: string;
  file: string;
  body: string;
};

const articlesPath = path.join(process.cwd(), "content", "articles");
let cachedArticles: Article[] | undefined;

export function getArticles(): Article[] {
  if (cachedArticles) return cachedArticles;

  const index = JSON.parse(readFileSync(path.join(articlesPath, "index.json"), "utf8")) as Omit<Article, "body">[];
  cachedArticles = index.map((article) => ({
    ...article,
    body: readFileSync(path.join(articlesPath, article.file), "utf8").trim(),
  }));
  return cachedArticles;
}

export function getArticle(slug: string): Article | undefined {
  return getArticles().find((article) => article.slug === slug);
}
