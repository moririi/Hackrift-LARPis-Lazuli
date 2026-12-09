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
import { useT } from "@/lib/lang-store";
import { LANGS } from "@/lib/lang";
import type { TKey } from "@/lib/i18n";
import type { Place } from "@/lib/onemap";
import { Chip, PageTitle, SampleBadge, ScoreBadge, SectionTitle, ToneDot, TypeTile, Verdict, typeLabel } from "./ui";
import { IconArrow, IconMic, IconPin, IconSearch, IconStop } from "./icons";

// Home page: search by name / area / postal code (typed or spoken), filter chips, Near me,
// and one card per building with the "before accepting" verdict and its Delivery-Friendly Score.

/** Lower-case letters and digits only, so "Parc-Meridian" matches "parc meridian". */
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

// Filter chips: "all", a building type, or a verdict tone. One active at a time.
type Filter = { kind: "all" } | { kind: "type"; type: BuildingType } | { kind: "tone"; tone: Tone };
// Verdict chips show a small dot in the verdict colour (instead of emoji).
const FILTERS: { label: TKey; filter: Filter; tone?: Tone }[] = [
  { label: "All", filter: { kind: "all" } },
  { label: "Condo", filter: { kind: "type", type: "condo" } },
  { label: "HDB", filter: { kind: "type", type: "hdb" } },
  { label: "Easy drop", filter: { kind: "tone", tone: "good" }, tone: "good" },
  { label: "Some hassle", filter: { kind: "tone", tone: "warn" }, tone: "warn" },
  { label: "Strict", filter: { kind: "tone", tone: "bad" }, tone: "bad" },
];
const sameFilter = (a: Filter, b: Filter) => JSON.stringify(a) === JSON.stringify(b);

export function Search({ buildings }: { buildings: BuildingWithClaims[] }) {
  const { lang, t, tx } = useT();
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
    // Listens in the app language (Malay / Mandarin / Singapore English)
    const { result, stop } = listen(LANGS[lang].listen);
    stopListening.current = stop;
    try {
      const text = await result;
      if (text) setQ(text.replace(/[.?!。？！]$/, ""));
      // Building names and postal codes are written in English letters and digits. If what was heard has
      // neither (e.g. a name heard as Chinese characters), say so instead of silently matching nothing.
      if (text && !norm(text)) setError(t("Couldn't match that. Say the building name in English or the postal code, or type it."));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't hear that");
    } finally {
      stopListening.current = null;
      setListening(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Heading: big condensed title, last word in orange */}
      <PageTitle eyebrow={t("Before you accept the order")}>
        {t("Where are you")} <span className="text-accent">{t("delivering?")}</span>
      </PageTitle>

      {/* Search bar: magnifier, text box and round orange mic button in one pill */}
      <div className="flex h-14 items-center gap-2.5 rounded-full bg-panel pl-[18px] pr-1.5">
        <IconSearch className="h-[18px] w-[18px] text-muted" />
        <label className="sr-only" htmlFor="q">
          {t("Building name or postal code")}
        </label>
        <input
          id="q"
          type="search"
          inputMode="search"
          autoComplete="off"
          placeholder={t("Name, area or postal code")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="h-full min-w-0 flex-1 bg-transparent text-base placeholder:text-muted focus:outline-none"
        />
        {micSupported && (
          <button
            type="button"
            onClick={onMic}
            aria-pressed={listening}
            aria-label={listening ? t("Stop listening") : t("Say the building name")}
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${
              listening ? "animate-pulse bg-bad text-bg" : "bg-accent text-accent-ink"
            }`}
          >
            {listening ? <IconStop /> : <IconMic className="h-[18px] w-[18px]" strokeWidth={2.2} />}
          </button>
        )}
      </div>
      {listening && (
        <p className="-mt-2 text-sm text-bad" aria-live="polite">
          {t("Listening… say the building name. Tap the red button to stop.")}
        </p>
      )}

      {/* Chips: Near me first, then filters. Scrolls sideways on small phones. */}
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label={t("Filters")}>
        <button
          type="button"
          onClick={onNearMe}
          disabled={locating}
          className="flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-panel px-4 text-xs font-semibold uppercase tracking-[0.14em] active:bg-line disabled:opacity-60"
        >
          <IconPin className="h-[15px] w-[15px] text-accent" strokeWidth={2.4} />
          {locating ? t("Finding you…") : pos ? t("Update location") : t("Near me")}
        </button>
        {FILTERS.map(({ label, filter: f, tone }) => (
          <Chip key={label} active={sameFilter(filter, f)} onClick={() => setFilter(f)}>
            {tone && <ToneDot tone={tone} />}
            {t(label)}
          </Chip>
        ))}
      </div>
      {error && <p className="text-sm text-bad">{tx(error)}</p>}

      {/* "You're at" shortcut: orange card straight to the briefing */}
      {here && (
        <Link
          href={`/b/${here.b.id}`}
          className="flex items-center gap-3 rounded-[26px] bg-accent p-4 text-accent-ink active:opacity-90"
        >
          <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-bg text-accent">
            <IconPin className="h-[22px] w-[22px]" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-semibold uppercase tracking-[0.18em]">{t("You're at")}</span>
            <span className="block font-display text-2xl font-semibold uppercase leading-tight">{here.b.name}</span>
          </span>
          <span className="rounded-full bg-bg px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-accent">{t("Briefing")}</span>
        </Link>
      )}

      {/* Building list */}
      <div className="flex items-center justify-between">
        <SectionTitle>{pos ? t("Nearest buildings") : t("Buildings")}</SectionTitle>
        <Link
          href="/scores"
          className="flex h-11 items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em] text-accent-soft"
        >
          {t("Score = rider-friendly")} <IconArrow className="h-4 w-4" />
        </Link>
      </div>
      <ul className="flex flex-col gap-3">
        {results.map(({ b, v, score, d }) => (
          <li key={b.id}>
            <Link
              href={`/b/${b.id}`}
              className="flex items-center gap-3 rounded-[26px] bg-panel py-3 pl-3 pr-3.5 active:bg-line"
            >
              <TypeTile type={b.building_type} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="font-bold uppercase leading-tight tracking-[0.04em]">{b.name}</span>
                  {b.sample && <SampleBadge />}
                </div>
                <div className="text-xs uppercase tracking-[0.14em] text-muted">
                  {[
                    t(typeLabel(b.building_type)),
                    b.area,
                    d != null && Number.isFinite(d) ? t("{d} away", { d: formatDistance(d) }) : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </div>
                <div className="mt-1 text-sm leading-snug">
                  <Verdict verdict={v} clamp />
                </div>
              </div>
              <ScoreBadge score={score} />
            </Link>
          </li>
        ))}
        {!results.length && (
          <li className="rounded-[26px] border border-dashed border-line p-4 text-muted">
            {q ? t("None of our buildings match “{q}” yet.", { q }) : t("No buildings match this filter.")}
          </li>
        )}
      </ul>

      {/* Anywhere in Singapore: addresses from OneMap that riders haven't reported on yet */}
      {(newPlaces.length > 0 || places.state === "loading" || places.state === "error") && (
        <section aria-label={t("Anywhere in Singapore")} className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <SectionTitle>{t("Anywhere in Singapore")}</SectionTitle>
            <span className="text-xs text-muted">{t("Addresses: OneMap, SLA")}</span>
          </div>
          {places.state === "loading" && !newPlaces.length && <p className="text-sm text-muted">{t("Searching Singapore…")}</p>}
          {places.state === "error" && <p className="text-sm text-bad">{t("Address search isn't working right now.")}</p>}
          <ul className="flex flex-col gap-2">
            {newPlaces.map((p) => (
              <li key={p.postal}>
                <Link
                  href={`/b/sg-${p.postal}`}
                  className="flex items-center gap-3 rounded-[26px] bg-panel py-3 pl-3 pr-4 active:bg-line"
                >
                  <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-bg text-muted">
                    <IconPin className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold uppercase leading-tight tracking-[0.04em]">{p.name}</span>
                    <span className="block truncate text-sm text-muted">{p.address}</span>
                  </span>
                  <span className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{t("No info yet")}</span>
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
