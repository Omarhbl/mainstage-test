import { publicApiGuard } from "@/lib/security/public-api";
import { NextResponse } from "next/server";
import { getPublicArticles } from "@/lib/public-articles";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = await publicApiGuard(request, ["view", "limit", "cursor"], "public_read");
  if (denied) return denied;
  const articles = await getPublicArticles();
  const cardsOnly = new URL(request.url).searchParams.get("view") === "cards";

  return NextResponse.json({
    articles: cardsOnly ? articles.map((article) => ({
      ...article, body: [], bodyHtml: undefined, bottomMedia: undefined, similarSlugs: [],
    })) : articles,
  }, { headers: { "Cache-Control": "no-store" } });
}
