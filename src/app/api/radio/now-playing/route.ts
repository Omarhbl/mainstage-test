import { RADIO_BASE, RADIO_STATIONS, isRadioStation, parseRadioSnapshot } from "@/lib/website-radio";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("station") || "main";
  if (!isRadioStation(id) || !RADIO_STATIONS[id].available) return Response.json({ error: "Station unavailable." }, { status: 400 });
  const station = RADIO_STATIONS[id];
  try {
    let response = await fetch(`${RADIO_BASE}/api/nowplaying/${station.metadata}`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (response.status === 404 && "fallback" in station) response = await fetch(`${RADIO_BASE}/api/nowplaying/${station.fallback}`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error("Radio unavailable");
    return Response.json(parseRadioSnapshot(await response.json()), { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch {
    return Response.json({ error: "Radio information is temporarily unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
