"use client";

import { useEffect, useState } from "react";
import type { LatLng } from "@/lib/types";
import type { MotoLot } from "@/lib/moto-lots";
import { formatDistance, googleMapsUrl, wazeUrl } from "@/lib/geo";
import { useT } from "@/lib/lang-store";
import { IconScooter } from "./icons";

// Building page: nearest HDB carparks with empty motorcycle lots right now (live from data.gov.sg).
// Wording: "open" / "with space", never "free": riders would read "free" as "no charge", and HDB parking is paid.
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
  const { t, tx } = useT();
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
        <h2 id="moto-h" className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em]">
          <IconScooter className="h-[18px] w-[18px] text-accent" />
          {t("Moto lots with space")}
        </h2>
        <span className="shrink-0 text-xs text-muted">{t("HDB · live")}</span>
      </div>

      {state.status === "loading" && <p className="animate-pulse text-sm text-muted">{t("Checking HDB carparks…")}</p>}
      {state.status === "error" && <p className="text-sm text-warn">{tx(state.message)}</p>}
      {state.status === "ok" && !state.lots.length && (
        <p className="text-sm text-muted">{t("No HDB carpark with open motorcycle lots within 1.5 km.")}</p>
      )}

      {state.status === "ok" && state.lots.length > 0 && (
        <ul className="flex flex-col gap-2">
          {state.lots.map((lot) => (
            <li key={lot.no} className="rounded-[20px] bg-bg p-3">
              <div className="flex items-start gap-3">
                {/* Open lots, big: the number riders care about */}
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-good/15 font-display text-2xl font-semibold text-good">
                  {lot.free}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-tight">{tidy(lot.address)}</p>
                  <p className="text-sm text-muted">
                    {[
                      t("{free} of {total} open", { free: lot.free, total: lot.total }),
                      t("{d} away", { d: formatDistance(lot.distance) }),
                      t("updated {time}", { time: hhmm(lot.updated) }),
                    ].join(" · ")}
                  </p>
                </div>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <a
                  href={googleMapsUrl(lot.location)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-11 items-center justify-center rounded-full bg-panel text-xs font-semibold uppercase tracking-[0.14em] active:bg-line"
                >
                  Google Maps
                </a>
                <a
                  href={wazeUrl(lot.location)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-11 items-center justify-center rounded-full bg-panel text-xs font-semibold uppercase tracking-[0.14em] active:bg-line"
                >
                  Waze
                </a>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted">{t("Source: data.gov.sg carpark availability (HDB carparks only).")}</p>
    </section>
  );
}
