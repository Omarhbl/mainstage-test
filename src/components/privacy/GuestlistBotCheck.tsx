"use client";
import { useEffect, useRef } from "react";

type Turnstile = { render: (host: HTMLElement, options: Record<string, unknown>) => string; remove: (id: string) => void };
export default function GuestlistBotCheck() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const sitekey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    if (!sitekey) return;
    let id: string | undefined;
    const w = window as Window & { turnstile?: Turnstile };
    const render = () => { if (host.current && w.turnstile && id === undefined) id = w.turnstile.render(host.current, { sitekey, action: "guestlist", theme: "auto" }); };
    let script = document.getElementById("mainstage-turnstile") as HTMLScriptElement | null;
    if (!script) { script = document.createElement("script"); script.id = "mainstage-turnstile"; script.async = true; script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; document.head.appendChild(script); }
    script.addEventListener("load", render);
    render();
    return () => { script?.removeEventListener("load", render); if (id !== undefined) w.turnstile?.remove(id); };
  }, []);
  return <><div className="absolute -left-[10000px]" aria-hidden="true"><label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label></div><div ref={host} className="mt-3" /></>;
}
