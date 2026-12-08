"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import type { BuildingWithClaims, LatLng } from "@/lib/types";
import { currentPosition, distanceM, formatDistance, NEARBY_M } from "@/lib/geo";
import { currentRules } from "@/lib/trust";
import { verdict } from "@/lib/briefing";
import { useLocalStore, withLocal } from "@/lib/local-store";
import { canListen, listen } from "@/lib/speech";
import { useClientValue } from "@/lib/use-client";
import { SampleBadge, TONE_TEXT, ToneDot } from "./ui";

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

export function Search({ buildings }: { buildings: BuildingWithClaims[] }) {
  const [q, setQ] = useState("");
  const [listening, setListening] = useState(false);
  const stopListening = useRef<(() => void) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const store = useLocalStore();
  const micSupported = useClientValue(canListen, false);
  const [pos, setPos] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);

  const results = useMemo(() => {
    const n = norm(q);
    const list = buildings
      .filter((b) => !n || norm(`${b.name} ${b.area ?? ""} ${b.postal_code ?? ""}`).includes(n))
      .map((b) => ({
        b,
        v: verdict(currentRules(withLocal(b.claims, store, b.id))),
        d: pos && b.location ? distanceM(pos, b.location) : null,
      }));
    if (pos) list.sort((a, b) => (a.d ?? Infinity) - (b.d ?? Infinity));
    return list;
  }, [q, buildings, store, pos]);

  const here = results[0]?.d != null && results[0].d <= NEARBY_M ? results[0] : null;

  async function onNearMe() {
    setError(null);
    setLocating(true);
    try {
      setPos(await currentPosition());
      setQ("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't get your location");
    } finally {
      setLocating(false);
    }
  }

  async function onMic() {
    // second tap while listening = stop and use what was heard
    if (listening) return stopListening.current?.();
    setError(null);
    setListening(true);
    const { result, stop } = listen();
    stopListening.current = stop;
    try {
      const text = await result;
      if (text) setQ(text.replace(/[.?!]$/, ""));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't hear that");
    } finally {
      stopListening.current = null;
      setListening(false);
    }
  }


  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold leading-tight">Where are you delivering?</h1>
        <p className="mt-1 text-muted">Check a building before you accept the order.</p>
      </div>

      <div className="flex gap-2">
        <label className="sr-only" htmlFor="q">
          Building name or postal code
        </label>
        <input
          id="q"
          type="search"
          inputMode="search"
          autoComplete="off"
          placeholder="Condo name or postal code"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="h-14 min-w-0 flex-1 rounded-xl border border-line bg-panel px-4 text-lg placeholder:text-muted/70 focus:border-accent focus:outline-none"
        />
        {micSupported && (
          <button
            type="button"
            onClick={onMic}
            aria-pressed={listening}
            aria-label={listening ? "Stop listening" : "Say the building name"}
            className={`grid h-14 w-14 shrink-0 place-items-center rounded-xl text-2xl ${
              listening ? "animate-pulse bg-bad text-white" : "bg-accent text-accent-ink"
            }`}
          >
            {listening ? "■" : "🎤"}
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={onNearMe}
        disabled={locating}
        className="h-11 self-start rounded-full border border-line bg-panel px-4 text-sm font-medium active:bg-panel-2 disabled:opacity-60"
      >
        {locating ? "Finding you…" : pos ? "📍 Update my location" : "📍 Near me"}
      </button>
      {listening && (
        <p className="-mt-2 text-sm text-bad" aria-live="polite">
          Listening… say the building name. Tap ■ to stop.
        </p>
      )}
      {error && <p className="text-sm text-bad">{error}</p>}

      {here && (
        <Link
          href={`/b/${here.b.id}`}
          className="flex items-center gap-3 rounded-2xl bg-accent p-4 text-accent-ink active:opacity-90"
        >
          <span className="text-2xl" aria-hidden>
            📍
          </span>
          <span className="flex-1">
            <span className="block text-sm font-medium">You&apos;re at</span>
            <span className="block text-lg font-bold leading-tight">{here.b.name}</span>
          </span>
          <span className="font-semibold">Briefing →</span>
        </Link>
      )}

      <ul className="flex flex-col gap-3">
        {results.map(({ b, v, d }) => (
          <li key={b.id}>
            <Link
              href={`/b/${b.id}`}
              className="block rounded-2xl border border-line bg-panel p-4 active:bg-panel-2"
            >
              <div className="flex items-center gap-2">
                <span className="text-lg font-semibold">{b.name}</span>
                {b.sample && <SampleBadge />}
                <span className="ml-auto text-sm uppercase text-muted">{b.building_type}</span>
              </div>
              <div className="text-sm text-muted">
                {[b.area, d != null && Number.isFinite(d) ? `${formatDistance(d)} away` : null]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
              <div className={`mt-2 flex items-start gap-2 text-sm ${TONE_TEXT[v.tone]}`}>
                <span className="mt-1.5">
                  <ToneDot tone={v.tone} />
                </span>
                <span className="line-clamp-2">{v.text}</span>
              </div>
            </Link>
          </li>
        ))}
        {!results.length && (
          <li className="rounded-2xl border border-dashed border-line p-4 text-muted">
            No building matches &ldquo;{q}&rdquo; yet.
          </li>
        )}
      </ul>
    </div>
  );
}
