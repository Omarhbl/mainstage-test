import "server-only";
import { publicSnapshotEnabled } from "@/lib/public-snapshot";
import { limitSubmission, SubmissionError, submissionFailure } from "@/lib/security/submissions";

export async function publicApiGuard(request: Request, allowed: string[] = [], kind: "public_read" | "heartbeat" = "public_read") {
  try {
    const params = new URL(request.url).searchParams;
    const seen = new Set<string>();
    for (const key of params.keys()) {
      if (!allowed.includes(key) || seen.has(key)) throw new SubmissionError("Invalid query parameters.");
      seen.add(key);
    }
    const origin = request.headers.get("origin");
    if (kind === "heartbeat" && origin && origin !== new URL(request.url).origin) throw new SubmissionError("This request is not allowed.", 403);
    // Bundled public content needs no database counter; writes retain their guard.
    if (publicSnapshotEnabled && kind === "public_read") return null;
    // Local fallback content remains inspectable without production credentials.
    if (process.env.NODE_ENV === "production" || process.env.SUPABASE_SERVICE_ROLE_KEY) await limitSubmission(request, kind);
    return null;
  } catch (error) { return submissionFailure(error); }
}
