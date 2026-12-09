import type { BuildingWithClaims, Field, LatLng } from "./types";
import type { CurrentRule } from "./trust";
import type { TKey } from "./i18n";

/** Straight-line distance in metres (haversine). */
export function distanceM(a: LatLng, b: LatLng) {
  const R = 6371000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatDistance(m: number) {
  return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`;
}

/** "You're at ..." only when this close to a building. */
export const NEARBY_M = 150;

export function withDistance(buildings: BuildingWithClaims[], pos: LatLng) {
  return buildings.map((b) => ({ b, d: b.location ? distanceM(pos, b.location) : Infinity }));
}

// Where a rider should actually head: rider parking first (that's where the bike stops),
// then the gate to use, then the building itself.
// Labels are English keys, translated on screen (lib/i18n.ts)
const TARGET_FIELDS: { field: Field; label: TKey }[] = [
  { field: "parking", label: "rider parking" },
  { field: "gate", label: "the right gate" },
  { field: "drop_off", label: "the drop-off point" },
];

export function navTarget(
  building: BuildingWithClaims,
  rules: CurrentRule[],
):
  | { location: LatLng; label: TKey; precise: true } // a rule's spot: label is translated on screen
  | { location: LatLng; label: string; precise: false } // only the building: label is its name
  | null {
  for (const { field, label } of TARGET_FIELDS) {
    const loc = rules.find((r) => r.field === field)?.value.location;
    if (loc) return { location: loc, label, precise: true };
  }
  return building.location ? { location: building.location, label: building.name, precise: false } : null;
}

export function googleMapsUrl({ lat, lng }: LatLng) {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;
}

export function wazeUrl({ lat, lng }: LatLng) {
  return `https://waze.com/ul?ll=${lat},${lng}&navigate=yes`;
}

/** One GPS reading. */
export function currentPosition(): Promise<LatLng> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) return reject(new Error("No GPS on this device"));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      (e) => reject(new Error(e.code === e.PERMISSION_DENIED ? "Location permission denied" : "Couldn't get your location")),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 },
    );
  });
}
