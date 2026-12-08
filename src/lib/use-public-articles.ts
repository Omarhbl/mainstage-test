"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArticleRecord,
  getSortedArticleCardsFromRecords,
} from "@/lib/articles";

export const ARTICLE_REFRESH_INTERVAL = 30_000;

export function usePublicArticles(initialArticles?: ArticleRecord[]) {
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
        const response = await fetch("/api/public-articles?view=cards", {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          return;
        }

        const payload = (await response.json()) as {
          articles?: ArticleRecord[];
        };

        if (isMounted && !controller.signal.aborted && Array.isArray(payload.articles)) {
          setArticles(payload.articles);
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
      activeRequest?.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [initialArticles]);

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
