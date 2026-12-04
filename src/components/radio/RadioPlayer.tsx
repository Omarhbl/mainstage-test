"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, LockKeyhole, ArrowUpRight, LoaderCircle, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useRadio } from "./RadioProvider";
import { RADIO_FALLBACK_ART, RADIO_STATIONS, type RadioStationId, type RadioSong } from "@/lib/website-radio";
import styles from "./radio.module.css";

export function RadioArtwork({ song, large = false, station = "main" }: { song?: RadioSong; large?: boolean; station?: RadioStationId }) {
  const [failed, setFailed] = useState<string | null>(null);
  const fallback = RADIO_STATIONS[station].art || RADIO_FALLBACK_ART;
  const art = song?.art && failed !== song.art ? song.art : fallback;
  // Remote covers come from the station's allowlisted HTTPS origin; retain the full cover.
  // eslint-disable-next-line @next/next/no-img-element
  return <img key={art} className={`${styles.art} ${large ? styles.largeArt : ""}`} src={art} alt={art === fallback ? RADIO_STATIONS[station].name : `Artwork for ${song?.title}`} width={large ? 500 : 64} height={large ? 500 : 64} onError={() => { if (song?.art && art !== fallback) setFailed(song.art); }} />;
}
function Status({ official = false }: { official?: boolean }) {
  const radio = useRadio();
  const snapshot = official ? radio.mainSnapshot : radio.snapshot;
  const stale = official ? radio.mainStale : radio.stale;
  const playback = official && radio.station !== "main" ? "idle" : radio.playback;
  const label = playback === "error" ? "Radio offline · retry" : playback === "loading" ? "Connecting" : playback === "playing" ? "Live" : snapshot?.online === false && !stale ? "Radio offline" : snapshot?.online || stale ? "Ready to play" : "Connecting";
  const live = playback === "playing";
  return <span className={styles.status} role="status"><i className={live ? styles.liveDot : styles.dimDot} />{label}</span>;
}
function PlayButton({ big = false, official = false }: { big?: boolean; official?: boolean }) {
  const radio = useRadio();
  const playback = official && radio.station !== "main" ? "idle" : radio.playback;
  const snapshot = official ? radio.mainSnapshot : radio.snapshot;
  const stale = official ? radio.mainStale : radio.stale;
  const toggle = official ? () => radio.playStation("main") : radio.toggle;
  const name = official ? "Mainstage Radio" : RADIO_STATIONS[radio.station].name;
  const active = playback === "playing" || playback === "loading";
  const offline = snapshot?.online === false && !stale && !active;
  return <button type="button" className={`${styles.play} ${big ? styles.bigPlay : ""}`} onClick={toggle} disabled={offline} aria-label={active ? `Pause ${name}` : playback === "error" ? `Retry ${name}` : `Play ${name}`}>
    {playback === "loading" ? <LoaderCircle className={styles.spin} size={25} aria-hidden /> : active ? <Pause size={25} fill="currentColor" aria-hidden /> : <Play size={25} fill="currentColor" aria-hidden />}
  </button>;
}
function Volume() {
  const { volume, muted, toggleMute, changeVolume } = useRadio();
  return <div className={styles.volume}>
    <button type="button" className={styles.mute} onClick={toggleMute} aria-label={muted ? "Unmute radio" : "Mute radio"} aria-pressed={muted} title={muted ? "Unmute" : "Mute"}>
      {muted ? <VolumeX size={22} aria-hidden /> : <Volume2 size={22} aria-hidden />}
    </button>
    <input type="range" min="0" max="1" step="0.01" value={muted ? 0 : volume} aria-label="Radio volume" onChange={event => changeVolume(Number(event.target.value))} />
  </div>;
}
export function RadioBar() {
  const { snapshot, playback, station } = useRadio();
  const song = playback === "playing" ? snapshot?.song : undefined;
  return <><div className={styles.spacer} aria-hidden /><aside className={styles.bar} aria-label="Mainstage Radio player">
    <div className={styles.barInner}>
      <Link href="/radio" className={styles.trackLink} aria-label="Open Mainstage Radio and recently played tracks">
        <RadioArtwork song={song} station={station} />
        <div className={styles.track}><small className={styles.stationIdentity}>{station === "main" ? "Now on Mainstage" : RADIO_STATIONS[station].name}</small><span className={styles.mobileStatus}><Status /></span>{(song?.title && song.title !== "Mainstage Radio" || station !== "main") && <strong>{song?.title && song.title !== "Mainstage Radio" ? song.title : RADIO_STATIONS[station].name}</strong>}<span>{song?.artist || "Your soundtrack, around the clock."}</span></div>
      </Link>
      <div className={styles.barStatus}><Status /></div>
      <div className={`${styles.wave} ${playback === "playing" ? styles.wavePlaying : ""}`} aria-hidden>{[12,24,17,32,20,13,27,16,23].map((height,index) => <i key={index} style={{ height, animationDelay: `${index * 100}ms` }} />)}</div>
      <PlayButton />
      <div className={styles.barVolume}><Volume /></div>
      <Link href="/radio" className={styles.expand} aria-label="Expand radio player"><ArrowUpRight size={24} /></Link>
    </div>
  </aside></>;
}
export function RadioPagePlayer() {
  const { mainSnapshot: snapshot, station, playback } = useRadio();
  const mainPlaying = station === "main" && playback === "playing";
  const [historyExpanded, setHistoryExpanded] = useState(false);
  const song = mainPlaying ? snapshot?.song : undefined;
  return <div className={styles.page}>
    <div className={styles.pageIntro}><h1>On Air<span>.</span></h1><p>Your soundtrack, around the clock.</p></div>
    <section className={styles.hero} aria-label="Listen live">
      <div className={styles.coverWrap}><RadioArtwork song={song} large /></div>
      <div className={styles.heroInfo}><Status official /><p className={styles.nowLabel}>{mainPlaying ? "NOW ON MAINSTAGE" : "ON AIR · MAINSTAGE"}</p>{song?.title && song.title !== "Mainstage Radio" && <h2>{song.title}</h2>}<p className={styles.artist}>{song?.artist || "Your soundtrack, around the clock."}</p><div className={styles.heroControls}><PlayButton big official /><Volume /></div>
        {mainPlaying && snapshot?.next && <section className={styles.nextTrack} aria-label="Playing next">
          <h3>Playing next</h3>
          <div className={styles.nextTrackInfo}><RadioArtwork song={snapshot.next} /><div><strong>{snapshot.next.title}</strong>{snapshot.next.artist && <p>{snapshot.next.artist}</p>}</div></div>
        </section>}
      </div>
    </section>
    <section className={styles.history} aria-label="Recently played on Mainstage">
      <button type="button" className={styles.recentDisclosure} aria-expanded={historyExpanded} aria-controls="mainstage-recent-tracks" onClick={() => setHistoryExpanded(value => !value)}><span>Recent tracks</span><span>{historyExpanded ? "Hide −" : "Show +"}</span></button>
      <div id="mainstage-recent-tracks" hidden={!historyExpanded}>
        {snapshot?.history.length ? <ol>{snapshot.history.map((track,index) => <li key={`${track.id}-${index}`}><span className={styles.number}>{String(index + 1).padStart(2,"0")}</span><RadioArtwork song={track} /><div><strong>{track.title}</strong><p>{track.artist || "Mainstage Radio"}</p></div></li>)}</ol> : <p className={styles.empty}>Recently played tracks will appear when the station shares its listening history.</p>}
      </div>
    </section>
    <StationCarousel />
  </div>;
}

function StationCarousel() {
  const rail = useRef<HTMLDivElement>(null);
  const { station, playback, playStation } = useRadio();
  const move = (direction: number) => {
    const element = rail.current;
    if (!element) return;
    const width = element.firstElementChild?.getBoundingClientRect().width || 250;
    element.scrollBy({ left: direction * (width + 22), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  return <section className={styles.stationSection} aria-label="Pick your vibe">
    <div className={styles.stationHeading}><h2>Pick your vibe</h2><div className={styles.railArrows}>
      <button type="button" onClick={() => move(-1)} aria-label="Previous stations"><ArrowLeft size={20} /></button>
      <button type="button" onClick={() => move(1)} aria-label="Next stations"><ArrowRight size={20} /></button>
    </div></div>
    <div className={styles.stationRail} ref={rail}>
      {(["rap", "korean"] as const).map(id => {
        const entry = RADIO_STATIONS[id];
        const active = station === id;
        const playing = active && playback === "playing";
        return <button type="button" key={id} className={`${styles.stationCard} ${active ? styles.selectedStation : ""}`} onClick={() => playStation(id)} aria-pressed={active} aria-label={`${entry.name}, ${playing ? "pause" : "play"}`}>
          {/* Station identity artwork is separate from the current song cover. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={entry.art} alt={entry.name} width={400} height={400} />
          <span className={styles.stationName}>{entry.name}{active && <span className={styles.stationState}><span className={styles.equalizer} aria-hidden><i /><i /><i /></span>{playback === "loading" ? "Connecting" : playing ? "Playing" : playback === "error" ? "Retry" : "Paused"}</span>}</span>
        </button>;
      })}
      {["To be revealed", "To be revealed", "To be revealed", "To be revealed"].map((name, index) => <button type="button" className={`${styles.stationCard} ${styles.soonCard}`} key={`soon-${index}`} disabled aria-label={`${name}, coming soon`}>
        <span className={styles.teaserCover}><span className={styles.teaserArt} style={{ transform: `rotate(${index * 25}deg) scale(1.15)` }} aria-hidden><b>{"MORE SOUNDS"}</b></span><span className={styles.comingSoon}><LockKeyhole size={15} />Coming soon</span></span>
        <span className={styles.stationName}>{name}</span>
      </button>)}
    </div>
  </section>;
}
