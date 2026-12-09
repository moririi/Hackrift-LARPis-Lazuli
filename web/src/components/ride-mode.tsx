"use client";

import { useEffect, useRef, useState } from "react";
import { speak } from "@/lib/speech";
import type { Lang } from "@/lib/lang";
import type { LatLng } from "@/lib/types";
import { distanceM, formatDistance } from "@/lib/geo";
import { useT } from "@/lib/lang-store";
import type { TKey } from "@/lib/i18n";
import { IconScooter } from "./icons";

// Speed-aware briefing (building page, /b/[id]): silent while riding, the briefing plays once you
// slow down NEAR the building. Without the distance check, the first red light on the way would
// trigger it kilometres away. Real GPS speed when available, plus a demo button for the stage.

const SLOW_KMH = 10;
const MOVING_KMH = 15;
/** The briefing only plays within this distance of the building or its rider parking / gate. */
const NEAR_M = 300;

/** Distance to the closest target, or null when the building has no known location. */
function nearestM(pos: LatLng, targets: LatLng[]) {
  return targets.length ? Math.min(...targets.map((t) => distanceM(pos, t))) : null;
}

type WakeLock = { release: () => Promise<void> };

export function RideMode({
  briefing,
  lang = "en",
  targets,
  onSpeaking,
}: {
  briefing: string;
  lang?: Lang; // language the briefing text is written in, so the matching voice reads it
  targets: LatLng[]; // the building and its rider parking / gate: "near" means near one of these
  onSpeaking: (v: boolean) => void;
}) {
  const [on, setOn] = useState(false);
  const [kmh, setKmh] = useState<number | null>(null);
  const [awayM, setAwayM] = useState<number | null>(null); // distance to the building, from GPS
  const [played, setPlayed] = useState(false);
  const [gpsError, setGpsError] = useState<TKey | null>(null);
  const { lang: uiLang, t } = useT(); // screen language; `lang` above is the briefing text's language

  const watchId = useRef<number | null>(null);
  const wake = useRef<WakeLock | null>(null);
  const sawMoving = useRef(false);
  const playedRef = useRef(false);
  const briefingRef = useRef(briefing);
  const onSpeakingRef = useRef(onSpeaking);
  const langRef = useRef(lang);
  const targetsRef = useRef(targets);

  useEffect(() => {
    briefingRef.current = briefing;
    langRef.current = lang;
    targetsRef.current = targets;
    onSpeakingRef.current = onSpeaking;
  });

  function play() {
    if (playedRef.current) return;
    playedRef.current = true;
    setPlayed(true);
    onSpeakingRef.current(true);
    speak(briefingRef.current, () => onSpeakingRef.current(false), langRef.current);
  }

  async function requestWakeLock() {
    try {
      const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<WakeLock> } };
      wake.current = (await nav.wakeLock?.request("screen")) ?? null;
    } catch {
      /* screen may dim; not fatal */
    }
  }

  async function start() {
    setOn(true);
    setPlayed(false);
    setKmh(null);
    setAwayM(null);
    setGpsError(null);
    playedRef.current = false;
    sawMoving.current = false;
    // Speaking inside the tap also "unlocks" speech on iPhones, so the briefing can play later from GPS
    speak(t("Ride mode on. Briefing plays when you slow down near the building."), undefined, uiLang);
    await requestWakeLock();
    if (!("geolocation" in navigator)) return setGpsError("No GPS on this device. Use the demo button.");
    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        const away = nearestM({ lat: pos.coords.latitude, lng: pos.coords.longitude }, targetsRef.current);
        setAwayM(away);
        const s = pos.coords.speed;
        if (s == null || Number.isNaN(s)) return;
        const v = s * 3.6;
        setKmh(v);
        if (v >= MOVING_KMH) sawMoving.current = true;
        // Slowing down only counts close to the building (or anywhere, if we don't know where it is)
        const near = away == null || away <= NEAR_M;
        if (v <= SLOW_KMH && sawMoving.current && near) play();
      },
      (err) =>
        setGpsError(err.code === err.PERMISSION_DENIED ? "Location blocked. Use the demo button." : "GPS unavailable"),
      { enableHighAccuracy: true, maximumAge: 1000 },
    );
  }

  function stop() {
    if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
    wake.current?.release().catch(() => {});
    wake.current = null;
    setOn(false);
    setKmh(null);
    setAwayM(null);
  }

  useEffect(() => {
    if (!on) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") requestWakeLock();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [on]);

  useEffect(() => () => {
    if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current);
    wake.current?.release().catch(() => {});
  }, []);

  const demo = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";

  if (!on) {
    return (
      <button
        type="button"
        onClick={start}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-bg text-xs font-semibold uppercase tracking-[0.16em] active:bg-line"
      >
        <IconScooter className="h-5 w-5 text-accent" />
        {t("Start ride mode")}
      </button>
    );
  }

  return (
    <div className="rounded-[22px] border border-accent/40 bg-bg p-3.5">
      <div className="flex items-center gap-2">
        {/* Pulsing dot: ride mode is listening for GPS */}
        <span className="relative flex h-3 w-3 shrink-0">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
          <span className="relative inline-flex h-3 w-3 rounded-full bg-accent" />
        </span>
        <span className="font-semibold leading-tight">
          {played ? t("Briefing played") : t("Riding: briefing plays when you slow down near the building")}
        </span>
      </div>
      {/* One status at a time: the GPS problem if there is one, else the speed, else waiting.
          Hidden once the briefing has played: there's nothing left to wait for. */}
      {!played && (
        <p className={`mt-1 text-sm ${gpsError ? "text-warn" : "text-muted"}`}>
          {gpsError ? t(gpsError) : rideStatus(kmh, awayM, t)}
        </p>
      )}
      {demo && !played && (
        <button
          type="button"
          onClick={play}
          className="mt-3 h-11 w-full rounded-full border border-dashed border-accent/60 text-sm font-medium text-accent-soft"
        >
          {t("Demo: simulate slowing down")}
        </button>
      )}
      {/* Full-width so it's easy to hit with gloves */}
      <button
        type="button"
        onClick={stop}
        className="mt-2 h-11 w-full rounded-full bg-panel text-xs font-semibold uppercase tracking-[0.16em] active:bg-line"
      >
        {t("End ride")}
      </button>
    </div>
  );
}

/** The grey line under "Riding…": speed and how far the building is, e.g. "32 km/h · 1.2 km away". */
function rideStatus(kmh: number | null, awayM: number | null, t: (k: TKey, vars?: { d: string }) => string) {
  const parts: string[] = [];
  if (kmh != null) parts.push(`${Math.round(kmh)} km/h`);
  if (awayM != null) parts.push(awayM <= NEAR_M ? t("near the building") : t("{d} away", { d: formatDistance(awayM) }));
  return parts.length ? parts.join(" · ") : t("Waiting for GPS…");
}
