"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArticleRecord,
  getSortedArticleCardsFromRecords,
} from "@/lib/articles";

import { articleListRecord, type ArticleListItem } from "@/lib/article-list";

const pending = new Map<string, Promise<{ articles: ArticleListItem[]; nextCursor?: string | null }>>();

export const ARTICLE_REFRESH_INTERVAL = 30_000;

export function usePublicArticles(initialArticles?: ArticleRecord[], homepage = false, pinnedSlug = "") {
  const [articles, setArticles] = useState<ArticleRecord[]>(initialArticles ?? []);

  useEffect(() => {
    let isMounted = true;
    let activeRequest: AbortController | null = null;

    async function loadArticles() {
      if (!isMounted || activeRequest || document.visibilityState === "hidden") return;
      const controller = new AbortController();
      activeRequest = controller;
      const timeout = window.setTimeout(() => controller.abort(), 10_000);
      try {
        const records: ArticleRecord[] = [];
        let cursor: string | null = null;
        do {
          const url: string = `/api/public-articles?view=cards&limit=${homepage ? 12 : 48}${homepage && pinnedSlug ? `&pin=${encodeURIComponent(pinnedSlug)}` : ""}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`;
          let request = pending.get(url);
          if (!request) {
            request = fetch(url, { cache: "default", signal: controller.signal }).then(async response => {
              if (!response.ok) throw new Error("Article list unavailable");
              return response.json();
            }).finally(() => pending.delete(url));
            pending.set(url, request);
          }
          const payload = await request;
          if (!Array.isArray(payload.articles)) throw new Error("Invalid article list");
          records.push(...payload.articles.map(articleListRecord));
          cursor = payload.nextCursor ?? null;
        } while (cursor && !homepage && isMounted);
        if (isMounted) {
          // The endpoint includes a published pinned story in this same request.
          // Never retain initial records that may since have been unpublished.
          setArticles(records);
        }
      } catch {
        // Keep the last successful list during temporary connection failures.
      } finally {
        window.clearTimeout(timeout);
        if (activeRequest === controller) activeRequest = null;
      }
    }

    // Server props give an immediate first paint; always check for newer stories.
    void loadArticles();
    const refresh = () => { void loadArticles(); };
    const timer = window.setInterval(refresh, ARTICLE_REFRESH_INTERVAL);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);

    return () => {
      isMounted = false;
      // In-flight requests are shared across consumers/StrictMode mounts; their
      // own ten-second timeout remains responsible for cancellation.
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [initialArticles, homepage, pinnedSlug]);

  const articlesMap = useMemo(
    () =>
      Object.fromEntries(articles.map((article) => [article.slug, article])) as Record<
        string,
        ArticleRecord
      >,
    [articles]
  );

  const sortedCards = useMemo(
    () => getSortedArticleCardsFromRecords(articles),
    [articles]
  );

  return {
    articles,
    articlesMap,
    sortedCards,
  };
}
