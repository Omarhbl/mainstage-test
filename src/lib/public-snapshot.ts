import "server-only";
import snapshot from "@/data/public-snapshot.json";

// Temporary read-only recovery. Set PUBLIC_CONTENT_SOURCE=database and redeploy
// after database access is restored. Never use this for accounts or submissions.
export const publicSnapshotEnabled = process.env.PUBLIC_CONTENT_SOURCE !== "database";
export const snapshotArticles = snapshot.articles;
export function snapshotSetting(key: string): unknown {
  return (snapshot.settings as Record<string, unknown>)[key];
}
