"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import type { BuildingWithClaims, Field, LatLng } from "@/lib/types";
import type { CurrentRule } from "@/lib/trust";
import type { TKey } from "@/lib/i18n";

// Small map on the building page with pins for the building, rider parking, the gate and the drop-off point.
// Map tiles: OneMap (Singapore Land Authority), "Night" style to match the dark theme. Free; attribution required.
// Leaflet needs the browser `window`, so it's loaded inside useEffect (never on the server).

export type Pin = { at: LatLng; kind: "building" | "parking" | "gate" | "drop"; text: string; label: string };

// Which rule fields get a pin, and how each pin looks (classes in globals.css)
const BUILDING_PIN_SVG =
  '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>';

const RULE_PINS: { field: Field; kind: Pin["kind"]; text: string; label: TKey }[] = [
  { field: "parking", kind: "parking", text: "P", label: "Rider parking" },
  { field: "gate", kind: "gate", text: "G", label: "Gate" },
  { field: "drop_off", kind: "drop", text: "D", label: "Drop-off" },
];

const ONEMAP_TILES = "https://www.onemap.gov.sg/maps/tiles/Night/{z}/{x}/{y}.png";
const ONEMAP_ATTRIBUTION =
  '<a href="https://www.onemap.gov.sg/" target="_blank" rel="noopener noreferrer">OneMap</a> © contributors | ' +
  '<a href="https://www.sla.gov.sg/" target="_blank" rel="noopener noreferrer">Singapore Land Authority</a>';

/**
 * Every pin we can draw for this building. Empty when nothing has a location.
 * `t` translates the pin names ("Rider parking"...) into the app language; the building keeps its name.
 */
export function mapPins(building: BuildingWithClaims, rules: CurrentRule[], t: (k: TKey) => string = (k) => k): Pin[] {
  const pins: Pin[] = [];
  // Building pin: small black location-pin drawing (an SVG string, since Leaflet pins are HTML)
  if (building.location) pins.push({ at: building.location, kind: "building", text: BUILDING_PIN_SVG, label: building.name });
  for (const { field, kind, text, label } of RULE_PINS) {
    const loc = rules.find((r) => r.field === field)?.value.location;
    if (loc) pins.push({ at: loc, kind, text, label: t(label) });
  }
  return pins;
}

export function BuildingMap({ pins }: { pins: Pin[] }) {
  const el = useRef<HTMLDivElement>(null);
  // Re-draw only when the pins actually change (not on every render)
  const key = JSON.stringify(pins);

  useEffect(() => {
    if (!el.current || !pins.length) return;
    let map: import("leaflet").Map | null = null;
    let cancelled = false;

    import("leaflet").then((L) => {
      if (cancelled || !el.current) return;
      map = L.map(el.current, {
        zoomControl: false,
        scrollWheelZoom: false, // the page scrolls, not the map
        attributionControl: true,
      });
      L.tileLayer(ONEMAP_TILES, {
        minZoom: 11,
        maxZoom: 19,
        attribution: ONEMAP_ATTRIBUTION,
      }).addTo(map);

      // One round pin per spot. divIcon = plain HTML, so no marker image files are needed.
      for (const p of pins) {
        L.marker([p.at.lat, p.at.lng], {
          icon: L.divIcon({
            className: "", // no default Leaflet styling
            html: `<span class="rc-pin rc-pin--${p.kind}" title="${p.label.replace(/"/g, "&quot;")}">${p.text}</span>`,
            iconSize: [30, 30],
            iconAnchor: [15, 15],
          }),
          keyboard: false,
        })
          .bindTooltip(p.label, { direction: "top", offset: [0, -14] })
          .addTo(map);
      }

      // Fit all pins on screen; a single pin gets a street-level zoom
      if (pins.length === 1) map.setView([pins[0].at.lat, pins[0].at.lng], 17);
      else map.fitBounds(L.latLngBounds(pins.map((p) => [p.at.lat, p.at.lng])), { padding: [36, 36], maxZoom: 18 });
    });

    return () => {
      cancelled = true;
      map?.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` stands in for `pins`
  }, [key]);

  if (!pins.length) return null;
  return (
    <div
      ref={el}
      role="img"
      aria-label={`Map: ${pins.map((p) => p.label).join(", ")}`}
      className="rc-map h-48 w-full overflow-hidden rounded-[22px]"
    />
  );
}
