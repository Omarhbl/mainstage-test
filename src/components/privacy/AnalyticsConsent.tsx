"use client";

import { useEffect, useRef, useState } from "react";

const GA_ID = "G-YLESG7H0RZ";
const COOKIE = "mainstage_consent_v1";
type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  "ga-disable-G-YLESG7H0RZ"?: boolean;
};
function analyticsWindow() { return window as AnalyticsWindow; }
function applyConsent(accepted: boolean) {
  const w = analyticsWindow();
  if (!w.gtag) {
    w.dataLayer = w.dataLayer || [];
    w.gtag = (...args) => { w.dataLayer!.push(args); };
    w.gtag("consent", "default", {
      ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied",
      analytics_storage: "denied", wait_for_update: 500,
    });
  }
  w[`ga-disable-${GA_ID}`] = !accepted;
  w.gtag("consent", "update", {
    analytics_storage: accepted ? "granted" : "denied",
    ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied",
  });
  if (!accepted) {
    for (const cookie of document.cookie.split(";")) {
      const name = cookie.trim().split("=")[0];
      if (!/^_ga(?:_|$)/.test(name)) continue;
      for (const domain of ["", location.hostname, "." + location.hostname, ".themainstagent.com"]) {
        document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax${domain ? `; Domain=${domain}` : ""}`;
      }
    }
    return;
  }
  if (!document.getElementById("mainstage-analytics")) {
    w.gtag("js", new Date());
    w.gtag("config", GA_ID);
    const script = document.createElement("script");
    script.id = "mainstage-analytics";
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
    document.head.appendChild(script);
  }
}

export default function AnalyticsConsent() {
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const saved = document.cookie.split("; ").find(value => value.startsWith(`${COOKIE}=`))?.split("=")[1];
    applyConsent(saved === "accepted");
    const frame = requestAnimationFrame(() => {
      setAnalytics(saved === "accepted");
      setOpen(saved !== "accepted" && saved !== "rejected");
    });
    const reopen = () => { setOpen(true); setSettings(true); requestAnimationFrame(() => heading.current?.focus()); };
    window.addEventListener("mainstage:cookie-settings", reopen);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("mainstage:cookie-settings", reopen); };
  }, []);
  function save(accepted: boolean) {
    document.cookie = `${COOKIE}=${accepted ? "accepted" : "rejected"}; Max-Age=15552000; Path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
    setAnalytics(accepted);
    applyConsent(accepted);
    setOpen(false);
  }
  if (!open) return null;
  return <aside aria-label="Cookie preferences" className="fixed bottom-24 left-4 right-4 z-[200] mx-auto max-w-xl rounded-2xl border border-black/15 bg-white p-5 text-[#171717] shadow-xl">
    <h2 ref={heading} tabIndex={-1} className="font-body text-lg font-bold">Your privacy, your choice</h2>
    <p className="mt-2 text-sm leading-relaxed">We use essential cookies to run Mainstage. With your permission, Google Analytics helps us understand how the website is used.</p>
    {settings && <label className="mt-4 flex items-center gap-3 text-sm"><input type="checkbox" checked={analytics} onChange={event => setAnalytics(event.target.checked)} />Allow audience analytics</label>}
    <div className="mt-4 flex flex-wrap gap-2">
      <button type="button" onClick={() => save(true)} className="rounded-lg border border-black/25 px-4 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary">Accept</button>
      <button type="button" onClick={() => save(false)} className="rounded-lg border border-black/25 px-4 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary">Reject</button>
      <button type="button" aria-expanded={settings} onClick={() => setSettings(value => !value)} className="rounded-lg border border-black/25 px-4 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary">Settings</button>
      {settings && <button type="button" onClick={() => save(analytics)} className="rounded-lg border border-black/25 px-4 py-2 text-sm font-semibold">Save preferences</button>}
    </div>
  </aside>;
}
