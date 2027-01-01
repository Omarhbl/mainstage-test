import "server-only";
import { publicSnapshotEnabled, snapshotArticles } from "@/lib/public-snapshot";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { articlesBySlug } from "@/lib/articles";

export async function publishedArticleExists(slug: string) {
  if (publicSnapshotEnabled) return snapshotArticles.some(article => article.slug === slug);
  const client = createSupabaseAdminClient();
  if (!client) return Object.prototype.hasOwnProperty.call(articlesBySlug, slug);
  const { data, error } = await client.from("backoffice_articles").select("slug")
    .eq("slug", slug).eq("status", "published").maybeSingle();
  if (error) throw new Error("Article availability could not be verified.");
  return Boolean(data);
}
