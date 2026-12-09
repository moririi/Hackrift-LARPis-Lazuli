import carparks from "@/data/hdb-carparks.json";
import { distanceM } from "./geo";
import type { LatLng } from "./types";

// Nearest HDB motorcycle lots with free spaces right now. Server only (used by /api/moto-lots).
//
// Where each carpark is: src/data/hdb-carparks.json (built by scripts/build-hdb-carparks.mjs).
// How many lots are free: data.gov.sg carpark availability API, updated about every minute.
// Motorcycle lots are lot type "Y" in that API.

const AVAILABILITY_URL = "https://api.data.gov.sg/v1/transport/carpark-availability";

export type MotoLot = {
  no: string; // HDB carpark number, e.g. "CLTR"
  address: string; // e.g. "BLK 311 CLEMENTI AVENUE 4"
  location: LatLng;
  free: number; // motorcycle lots free now
  total: number; // motorcycle lots in the carpark
  distance: number; // metres from the building
  updated: string; // when HDB last updated this carpark's count
};

type Availability = Map<string, { free: number; total: number; updated: string }>;

// Keep the live counts for 60 seconds, so many riders opening pages don't each call data.gov.sg
let cached: { at: number; data: Availability } | null = null;

async function motorcycleAvailability(): Promise<Availability> {
  if (cached && Date.now() - cached.at < 60_000) return cached.data;
  const headers: HeadersInit = {};
  const key = process.env.DATA_GOV_SG_API_KEY?.trim(); // optional: higher rate limits
  if (key) headers["x-api-key"] = key;
  const res = await fetch(AVAILABILITY_URL, { headers, cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Carpark availability ${res.status}`);
  const json = (await res.json()) as {
    items: {
      carpark_data: {
        carpark_number: string;
        update_datetime: string;
        carpark_info: { lot_type: string; lots_available: string; total_lots: string }[];
      }[];
    }[];
  };

  // Add up the "Y" (motorcycle) rows for each carpark
  const data: Availability = new Map();
  for (const cp of json.items[0]?.carpark_data ?? []) {
    for (const info of cp.carpark_info) {
      if (info.lot_type !== "Y") continue;
      const prev = data.get(cp.carpark_number) ?? { free: 0, total: 0, updated: cp.update_datetime };
      data.set(cp.carpark_number, {
        free: prev.free + Number(info.lots_available),
        total: prev.total + Number(info.total_lots),
        updated: cp.update_datetime,
      });
    }
  }
  cached = { at: Date.now(), data };
  return data;
}

/** Up to `limit` carparks with free motorcycle lots within `maxM` metres, nearest first. */
export async function nearestMotoLots(at: LatLng, limit = 3, maxM = 1500): Promise<MotoLot[]> {
  const live = await motorcycleAvailability();
  return (carparks as { no: string; address: string; lat: number; lng: number }[])
    .map((c) => ({ c, d: distanceM(at, { lat: c.lat, lng: c.lng }), a: live.get(c.no) }))
    .filter(({ d, a }) => d <= maxM && a && a.free > 0)
    .sort((x, y) => x.d - y.d)
    .slice(0, limit)
    .map(({ c, d, a }) => ({
      no: c.no,
      address: c.address,
      location: { lat: c.lat, lng: c.lng },
      free: a!.free,
      total: a!.total,
      distance: Math.round(d),
      updated: a!.updated,
    }));
}
