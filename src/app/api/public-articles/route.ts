import { publicApiGuard } from "@/lib/security/public-api";
import { NextResponse } from "next/server";
import { getPublicArticles } from "@/lib/public-articles";
import { articleListItem } from "@/lib/article-list";

export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const denied = await publicApiGuard(request, ["view", "limit", "cursor", "pin"]);
  if (denied) return denied;
  if (params.has("view") && params.get("view") !== "cards") return NextResponse.json({ error: "Invalid view." }, { status: 400 });
  const rawLimit = params.get("limit") ?? "48";
  if (!/^\d{1,2}$/.test(rawLimit) || Number(rawLimit) < 1 || Number(rawLimit) > 48) return NextResponse.json({ error: "Limit must be 1–48." }, { status: 400 });
  const articles = await getPublicArticles();
  // Compatibility for external callers; website listings always request cards.
  if (!params.has("view")) return NextResponse.json({ articles }, { headers: { "Cache-Control": "no-store" } });
  const cursor = params.get("cursor");
  const start = cursor ? articles.findIndex(article => article.slug === cursor) + 1 : 0;
  if (cursor && start === 0) return NextResponse.json({ error: "Invalid cursor." }, { status: 400 });
  const page = [];
  let bytes = 0;
  for (const article of articles.slice(start, start + Number(rawLimit))) {
    const item = articleListItem(article);
    const size = new TextEncoder().encode(JSON.stringify(item)).length;
    if (size > 55_000) return NextResponse.json({ error: "Article card exceeds list size limit." }, { status: 503 });
    if (bytes + size > 55_000) break;
    page.push(item); bytes += size;
  }
  const nextCursor = start + page.length < articles.length ? page.at(-1)?.slug ?? null : null;
  const pin = params.get("pin");
  if (pin && (pin.length > 200 || !/^[a-z0-9-]+$/.test(pin))) return NextResponse.json({ error: "Invalid pinned slug." }, { status: 400 });
  const pinned = pin && articles.find(article => article.slug === pin);
  if (pinned && !page.some(article => article.slug === pin)) {
    const item = articleListItem(pinned);
    if (bytes + new TextEncoder().encode(JSON.stringify(item)).length <= 55_000) page.push(item);
  }
  return NextResponse.json({ articles: page, nextCursor }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
}
