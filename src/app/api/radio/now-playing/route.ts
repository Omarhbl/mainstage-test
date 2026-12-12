import { RADIO_BASE, RADIO_STATIONS, isRadioStation, parseRadioSnapshot } from "@/lib/website-radio";
import { publicApiGuard } from "@/lib/security/public-api";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("station") || "main";
  if (!isRadioStation(id) || !RADIO_STATIONS[id].available) return Response.json({ error: "Station unavailable." }, { status: 400 });
  const station = RADIO_STATIONS[id];
  const denied = await publicApiGuard(request, ["station"]);
  if (denied) return denied;
  try {
    let response = await fetch(`${RADIO_BASE}/api/nowplaying/${station.metadata}`, { next: { revalidate: 8 }, signal: AbortSignal.timeout(8000) });
    if (response.status === 404 && "fallback" in station) response = await fetch(`${RADIO_BASE}/api/nowplaying/${station.fallback}`, { next: { revalidate: 8 }, signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error("Radio unavailable");
    return Response.json(parseRadioSnapshot(await response.json()), { headers: { "Cache-Control": "public, s-maxage=8, stale-while-revalidate=8" } });
  } catch {
    return Response.json({ error: "Radio information is temporarily unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
