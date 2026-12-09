"use client";

import { useEffect, useState } from "react";
import type { LatLng } from "@/lib/types";
import type { MotoLot } from "@/lib/moto-lots";
import { formatDistance, googleMapsUrl, wazeUrl } from "@/lib/geo";

// Building page: nearest HDB carparks with free motorcycle lots right now (live from data.gov.sg).
// Useful when a building has no rider parking, or its lots are full.

type State = { status: "loading" } | { status: "error"; message: string } | { status: "ok"; lots: MotoLot[] };

/** "BLK 311 CLEMENTI AVENUE 4" -> "Blk 311 Clementi Avenue 4" (easier to read and to speak). */
function tidy(address: string) {
  return address.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

/** "2026-12-09T22:39:42" -> "22:39" */
function hhmm(iso: string) {
  return iso.slice(11, 16);
}

export function MotoLots({ at }: { at: LatLng }) {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    const ctrl = new AbortController();
    fetch(`/api/moto-lots?lat=${at.lat}&lng=${at.lng}`, { signal: ctrl.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error((await res.text()) || "Live carpark data is unavailable");
        const { lots } = (await res.json()) as { lots: MotoLot[] };
        setState({ status: "ok", lots });
      })
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === "AbortError") return; // left the page
        setState({ status: "error", message: e instanceof Error ? e.message : "Live carpark data is unavailable" });
      });
    return () => ctrl.abort();
  }, [at.lat, at.lng]);

  return (
    <section aria-labelledby="moto-h" className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="moto-h" className="text-lg font-semibold">
          <span aria-hidden>🏍️ </span>Free motorcycle lots nearby
        </h2>
        <span className="shrink-0 text-xs text-muted">HDB · live</span>
      </div>

      {state.status === "loading" && <p className="animate-pulse text-sm text-muted">Checking HDB carparks…</p>}
      {state.status === "error" && <p className="text-sm text-warn">{state.message}</p>}
      {state.status === "ok" && !state.lots.length && (
        <p className="text-sm text-muted">No HDB carpark with free motorcycle lots within 1.5 km.</p>
      )}

      {state.status === "ok" && state.lots.length > 0 && (
        <ul className="flex flex-col gap-2">
          {state.lots.map((lot) => (
            <li key={lot.no} className="rounded-2xl border border-line bg-panel-2 p-3">
              <div className="flex items-start gap-3">
                {/* Free lots, big: the number riders care about */}
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-good/15 text-lg font-bold text-good">
                  {lot.free}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-tight">{tidy(lot.address)}</p>
                  <p className="text-sm text-muted">
                    {lot.free} of {lot.total} free · {formatDistance(lot.distance)} away · updated {hhmm(lot.updated)}
                  </p>
                </div>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <a
                  href={googleMapsUrl(lot.location)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-11 items-center justify-center rounded-xl border border-line text-sm font-semibold active:bg-line"
                >
                  Google Maps
                </a>
                <a
                  href={wazeUrl(lot.location)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-11 items-center justify-center rounded-xl border border-line text-sm font-semibold active:bg-line"
                >
                  Waze
                </a>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted">Source: data.gov.sg carpark availability (HDB carparks only).</p>
    </section>
  );
}
