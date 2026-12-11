import { publicApiGuard } from "@/lib/security/public-api";
import { NextResponse } from "next/server";
import { getSiteSettings } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const denied = await publicApiGuard(request, [], "public_read");
  if (denied) return denied;
  const siteSettings = await getSiteSettings();

  return NextResponse.json(siteSettings, {
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}
