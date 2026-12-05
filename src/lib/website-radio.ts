export const RADIO_BASE = "https://radio.themainstagent.com";
export const RADIO_FALLBACK_ART = "https://res.cloudinary.com/docbnheap/image/upload/v1794964769/Mainstage__Glossy_Red_Noir_lv7pcg.png";
export const RADIO_STREAM = `${RADIO_BASE}/listen/mainstage/radio.mp3`;

export const RADIO_STATIONS = {
  main: { name: "Mainstage", stream: RADIO_STREAM, metadata: "mainstage_radio", fallback: "mainstage", art: RADIO_FALLBACK_ART, available: true },
  rap: { name: "RAP 212", stream: `${RADIO_BASE}/listen/rap_212/radio.mp3`, metadata: "rap_212", art: "/images/radio/rap-212-v2.jpg", available: true },
  korean: { name: "K-ON", stream: `${RADIO_BASE}/listen/k-on/radio.mp3`, metadata: "k-on", art: "/images/radio/k-on.jpg", available: true },
  afro: { name: "Afroheat", stream: `${RADIO_BASE}/listen/afroheats/radio.mp3`, metadata: "afroheats", art: "", available: false },
} as const;
export type RadioStationId = keyof typeof RADIO_STATIONS;
export function isRadioStation(value: string): value is RadioStationId { return Object.prototype.hasOwnProperty.call(RADIO_STATIONS, value); }

export type RadioSong = { id: string; title: string; artist: string; art: string | null };
export type RadioSnapshot = { online: boolean; remainingSeconds: number | null; song: RadioSong; next: RadioSong | null; history: RadioSong[] };
const text = (value: unknown) => typeof value === "string" ? value.replace(/[\u0000-\u001f]/g, "").trim().slice(0, 300) : "";
export function radioArtwork(value: unknown): string | null {
  try {
    const url = new URL(text(value));
    if (url.origin !== RADIO_BASE || /generic_song|default|fallback/i.test(url.pathname)) return null;
    return url.href;
  } catch { return null; }
}
function song(value: unknown): RadioSong {
  const row = value && typeof value === "object" ? value as Record<string, unknown> : {};
  return { id: text(row.id), title: text(row.title) || "Mainstage Radio", artist: text(row.artist), art: radioArtwork(row.art) };
}
export function parseRadioSnapshot(value: unknown): RadioSnapshot {
  if (!value || typeof value !== "object" || typeof (value as Record<string, unknown>).is_online !== "boolean") throw new Error("Invalid radio response");
  const data = value as { is_online: boolean; now_playing?: { song?: unknown; remaining?: unknown }; playing_next?: { song?: unknown }; song_history?: { song?: unknown }[] };
  const next = song(data.playing_next?.song);
  const remainingSeconds = typeof data.now_playing?.remaining === "number" && Number.isFinite(data.now_playing.remaining) && data.now_playing.remaining >= 0 ? data.now_playing.remaining : null;
  return { online: data.is_online, remainingSeconds, next: data.is_online && next.title !== "Mainstage Radio" ? next : null, song: song(data.now_playing?.song), history: (Array.isArray(data.song_history) ? data.song_history : []).slice(0, 8).map(row => song(row?.song)).filter(row => row.title !== "Mainstage Radio") };
}
