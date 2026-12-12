import { publicApiGuard } from "@/lib/security/public-api";
import { NextResponse } from "next/server";
import { refreshFeedsIfNeeded } from "@/lib/feed-sync";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const denied = await publicApiGuard(request, [], "heartbeat");
  if (denied) return denied;
  try {
    const result = await refreshFeedsIfNeeded();
    return NextResponse.json({ success: true, ...result });
  } catch {
    return NextResponse.json(
      {
        success: false,
        message:
          "Feed auto-refresh failed.",
      },
      { status: 500 }
    );
  }
}

