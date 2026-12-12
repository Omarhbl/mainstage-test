import type { ArticleRecord } from "@/lib/articles";

export type ArticleListItem = Pick<ArticleRecord, "slug" | "title" | "summary" | "category" | "categories" | "date" | "image" | "hasInterview" | "imagePositionX" | "imagePositionY" | "homepageImagePositionX" | "homepageImagePositionY">;
export function articleListItem(article: ArticleRecord): ArticleListItem {
  return {
    slug: article.slug, title: article.title.slice(0, 400), summary: article.summary.slice(0, 600),
    category: article.category, categories: article.categories, date: article.date,
    image: article.image, hasInterview: article.hasInterview,
    imagePositionX: article.imagePositionX, imagePositionY: article.imagePositionY,
    homepageImagePositionX: article.homepageImagePositionX, homepageImagePositionY: article.homepageImagePositionY,
  };
}
export function articleListRecord(item: ArticleListItem): ArticleRecord {
  return { ...item, intro: "", body: [], similarSlugs: [], heroMedia: { type: "image", src: item.image } };
}
