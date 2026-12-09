"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { BuildingType, BuildingWithClaims, LatLng, Tone } from "@/lib/types";
import { currentPosition, distanceM, formatDistance, NEARBY_M } from "@/lib/geo";
import { currentRules } from "@/lib/trust";
import { verdict } from "@/lib/briefing";
import { deliveryScore } from "@/lib/score";
import { useLocalStore, withLocal } from "@/lib/local-store";
import { canListen, listen } from "@/lib/speech";
import { useClientValue } from "@/lib/use-client";
import type { Place } from "@/lib/onemap";
import { Chip, SampleBadge, ScoreBadge, TONE_TEXT, ToneDot, TypeTile, typeLabel } from "./ui";

// Home page: search by name / area / postal code (typed or spoken), filter chips, Near me,
// and one card per building with the "before accepting" verdict and its Delivery-Friendly Score.

/** Lower-case letters and digits only, so "Parc-Meridian" matches "parc meridian". */
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

// Filter chips: "all", a building type, or a verdict tone. One active at a time.
type Filter = { kind: "all" } | { kind: "type"; type: BuildingType } | { kind: "tone"; tone: Tone };
const FILTERS: { label: string; filter: Filter }[] = [
  { label: "All", filter: { kind: "all" } },
  { label: "Condo", filter: { kind: "type", type: "condo" } },
  { label: "HDB", filter: { kind: "type", type: "hdb" } },
  { label: "✅ Easy drop", filter: { kind: "tone", tone: "good" } },
  { label: "⚠️ Some hassle", filter: { kind: "tone", tone: "warn" } },
  { label: "⛔ Strict", filter: { kind: "tone", tone: "bad" } },
];
const sameFilter = (a: Filter, b: Filter) => JSON.stringify(a) === JSON.stringify(b);

export function Search({ buildings }: { buildings: BuildingWithClaims[] }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>({ kind: "all" });
  const [listening, setListening] = useState(false);
  const stopListening = useRef<(() => void) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const store = useLocalStore();
  const micSupported = useClientValue(canListen, false);
  const [pos, setPos] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);

  // Every building with its verdict, score and distance, after search text + chip filter
  const results = useMemo(() => {
    const n = norm(q);
    const list = buildings
      .filter((b) => !n || norm(`${b.name} ${b.area ?? ""} ${b.postal_code ?? ""}`).includes(n))
      .map((b) => {
        const rules = currentRules(withLocal(b.claims, store, b.id));
        return {
          b,
          v: verdict(rules),
          score: deliveryScore(rules),
          d: pos && b.location ? distanceM(pos, b.location) : null,
        };
      })
      .filter(({ b, v }) =>
        filter.kind === "all" ? true : filter.kind === "type" ? b.building_type === filter.type : v.tone === filter.tone,
      );
    if (pos) list.sort((a, b) => (a.d ?? Infinity) - (b.d ?? Infinity)); // nearest first after "Near me"
    return list;
  }, [q, buildings, store, pos, filter]);

  // Any Singapore address (OneMap via /api/places), for buildings we don't have yet
  const places = usePlaces(q);
  const known = useMemo(() => new Set(buildings.map((b) => b.postal_code).filter(Boolean)), [buildings]);
  const newPlaces = places.list.filter((p) => !known.has(p.postal));

  // "You're at ..." shortcut when the nearest building is within 150 m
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
      {/* Heading */}
      <div>
        <p className="text-sm font-medium text-accent-soft">Before you accept the order</p>
        <h1 className="text-[1.7rem] font-bold leading-tight">Where are you delivering?</h1>
      </div>

      {/* Search bar: magnifier, text box and mic button in one rounded field */}
      <div className="flex h-14 items-center gap-2 rounded-2xl border border-line bg-panel pl-4 pr-1.5">
        <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-muted" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <label className="sr-only" htmlFor="q">
          Building name or postal code
        </label>
        <input
          id="q"
          type="search"
          inputMode="search"
          autoComplete="off"
          placeholder="Name, area or postal code"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="h-full min-w-0 flex-1 bg-transparent text-lg placeholder:text-muted/70 focus:outline-none"
        />
        {micSupported && (
          <button
            type="button"
            onClick={onMic}
            aria-pressed={listening}
            aria-label={listening ? "Stop listening" : "Say the building name"}
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl text-xl ${
              listening ? "animate-pulse bg-bad text-white" : "bg-accent text-accent-ink"
            }`}
          >
            {listening ? "■" : "🎤"}
          </button>
        )}
      </div>
      {listening && (
        <p className="-mt-2 text-sm text-bad" aria-live="polite">
          Listening… say the building name. Tap ■ to stop.
        </p>
      )}

      {/* Chips: Near me first, then filters. Scrolls sideways on small phones. */}
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Filters">
        <button
          type="button"
          onClick={onNearMe}
          disabled={locating}
          className="h-10 shrink-0 rounded-full border border-accent/60 bg-accent/15 px-4 text-sm font-semibold text-accent-soft active:bg-accent/25 disabled:opacity-60"
        >
          {locating ? "Finding you…" : pos ? "📍 Update location" : "📍 Near me"}
        </button>
        {FILTERS.map(({ label, filter: f }) => (
          <Chip key={label} active={sameFilter(filter, f)} onClick={() => setFilter(f)}>
            {label}
          </Chip>
        ))}
      </div>
      {error && <p className="text-sm text-bad">{error}</p>}

      {/* "You're at" shortcut: big violet card straight to the briefing */}
      {here && (
        <Link
          href={`/b/${here.b.id}`}
          className="flex items-center gap-3 rounded-3xl bg-gradient-to-br from-accent to-accent-2 p-4 text-white shadow-lg shadow-accent/25 active:opacity-90"
        >
          <span className="text-3xl" aria-hidden>
            📍
          </span>
          <span className="flex-1">
            <span className="block text-sm font-medium opacity-90">You&apos;re at</span>
            <span className="block text-xl font-bold leading-tight">{here.b.name}</span>
          </span>
          <span className="rounded-full bg-white/20 px-3 py-1.5 font-semibold">Briefing →</span>
        </Link>
      )}

      {/* Building list */}
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-semibold">{pos ? "Nearest buildings" : "Buildings"}</h2>
        <Link href="/scores" className="text-sm font-medium text-accent-soft">
          Score = rider-friendliness →
        </Link>
      </div>
      <ul className="flex flex-col gap-3">
        {results.map(({ b, v, score, d }) => (
          <li key={b.id}>
            <Link
              href={`/b/${b.id}`}
              className="flex gap-3 rounded-3xl border border-line bg-panel p-3 active:bg-panel-2"
            >
              <TypeTile type={b.building_type} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="text-lg font-semibold leading-tight">{b.name}</span>
                  {b.sample && <SampleBadge />}
                </div>
                <div className="text-sm text-muted">
                  {[typeLabel(b.building_type), b.area, d != null && Number.isFinite(d) ? `${formatDistance(d)} away` : null]
                    .filter(Boolean)
                    .join(" · ")}
                </div>
                <div className={`mt-1.5 flex items-start gap-2 text-sm ${TONE_TEXT[v.tone]}`}>
                  <span className="mt-1.5">
                    <ToneDot tone={v.tone} />
                  </span>
                  <span className="line-clamp-2">{v.text}</span>
                </div>
              </div>
              <ScoreBadge score={score} />
            </Link>
          </li>
        ))}
        {!results.length && (
          <li className="rounded-3xl border border-dashed border-line p-4 text-muted">
            {q ? <>None of our buildings match &ldquo;{q}&rdquo; yet.</> : "No buildings match this filter."}
          </li>
        )}
      </ul>

      {/* Anywhere in Singapore: addresses from OneMap that riders haven't reported on yet */}
      {(newPlaces.length > 0 || places.state === "loading" || places.state === "error") && (
        <section aria-label="Anywhere in Singapore" className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold">Anywhere in Singapore</h2>
            <span className="text-xs text-muted">Addresses: OneMap, SLA</span>
          </div>
          {places.state === "loading" && !newPlaces.length && <p className="text-sm text-muted">Searching Singapore…</p>}
          {places.state === "error" && <p className="text-sm text-bad">Address search isn&apos;t working right now.</p>}
          <ul className="flex flex-col gap-2">
            {newPlaces.map((p) => (
              <li key={p.postal}>
                <Link
                  href={`/b/sg-${p.postal}`}
                  className="flex items-center gap-3 rounded-2xl border border-line bg-panel px-4 py-3 active:bg-panel-2"
                >
                  <span className="text-2xl" aria-hidden>
                    📍
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold leading-tight">{p.name}</span>
                    <span className="block truncate text-sm text-muted">{p.address}</span>
                  </span>
                  <span className="shrink-0 text-xs text-muted">No info yet →</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

// Set once the server says OneMap isn't set up (no ONEMAP_* keys): stop asking for this visit.
let oneMapOff = false;

/** OneMap results for the search text, debounced. Empty until 3+ characters. */
function usePlaces(q: string): { list: Place[]; state: "idle" | "loading" | "error" } {
  const query = oneMapOff ? "" : q.trim();
  const [got, setGot] = useState<{ query: string; list: Place[]; error: boolean } | null>(null);

  useEffect(() => {
    if (query.length < 3) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/places?q=${encodeURIComponent(query)}`, { signal: ctrl.signal });
        const json = (await res.json()) as { places?: Place[]; configured?: boolean };
        if (json.configured === false) oneMapOff = true;
        setGot({ query, list: json.places ?? [], error: !res.ok });
      } catch {
        if (!ctrl.signal.aborted) setGot({ query, list: [], error: true });
      }
    }, 350);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [query]);

  if (query.length < 3) return { list: [], state: "idle" };
  if (got?.query !== query) return { list: [], state: "loading" };
  return { list: got.list, state: got.error ? "error" : "idle" };
}
