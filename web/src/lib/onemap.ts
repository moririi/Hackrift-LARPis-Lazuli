// OneMap address search (Singapore Land Authority): finds ANY Singapore address by postal code,
// block + street or building name. Server-only: the OneMap login must never reach the browser.
//
// OneMap's search needs a token. Set ONEMAP_EMAIL + ONEMAP_PASSWORD (free account at
// https://www.onemap.gov.sg/apidocs/register); a token is fetched and renewed here automatically.
// Or set ONEMAP_TOKEN directly (it expires after 3 days). Without either, search covers our own buildings only.
// Credit "OneMap, Singapore Land Authority" wherever results are shown.

import type { LatLng } from "./types";

export type Place = {
  postal: string; // 6 digits: the stable id for a building found on OneMap
  name: string; // "The Coralis" or "Blk 412 Clementi Avenue 1"
  street: string; // "Clementi Avenue 1"
  address: string; // full address, for the result list
  location: LatLng;
};

const BASE = "https://www.onemap.gov.sg";
// Values pasted into a dashboard often pick up spaces, quotes or the "KEY=" part of a .env line: strip them.
const clean = (v: string | undefined, key: string) =>
  (v ?? "").trim().replace(new RegExp(`^${key}\\s*=\\s*`), "").trim().replace(/^["']|["']$/g, "").trim() || undefined;
const EMAIL = clean(process.env.ONEMAP_EMAIL, "ONEMAP_EMAIL");
const PASSWORD = clean(process.env.ONEMAP_PASSWORD, "ONEMAP_PASSWORD");
const STATIC_TOKEN = clean(process.env.ONEMAP_TOKEN, "ONEMAP_TOKEN");

export function hasOneMap() {
  return Boolean(STATIC_TOKEN || (EMAIL && PASSWORD));
}

export class OneMapError extends Error {}

// ---- token: fetched once, renewed an hour before it expires ----
let token: { value: string; expires: number } | null = null;
let authStyle: "bearer" | "raw" = "bearer"; // OneMap has accepted both over time: remember what works

async function getToken(force = false): Promise<string> {
  if (STATIC_TOKEN) return STATIC_TOKEN;
  if (!force && token && token.expires - Date.now() > 60 * 60 * 1000) return token.value;
  const res = await fetch(`${BASE}/api/auth/post/getToken`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({}))) as { access_token?: string; expiry_timestamp?: string; error?: string };
  if (!res.ok || !json.access_token) {
    // Never log the password; the email's shape is enough to spot a bad paste
    const shape = EMAIL ? `${EMAIL.length} chars, ${EMAIL.includes("@") ? "has @" : "no @"}` : "missing";
    throw new OneMapError(`OneMap login failed: ${json.error ?? res.status} (ONEMAP_EMAIL: ${shape})`);
  }
  const expires = Number(json.expiry_timestamp) * 1000 || Date.now() + 3 * 24 * 60 * 60 * 1000;
  token = { value: json.access_token, expires };
  return token.value;
}

// ---- search ----
type Raw = { BLK_NO?: string; ROAD_NAME?: string; BUILDING?: string; ADDRESS?: string; POSTAL?: string; LATITUDE?: string; LONGITUDE?: string };

const cache = new Map<string, { at: number; places: Place[] }>();
const CACHE_MS = 10 * 60 * 1000;

/** "CLEMENTI AVENUE 1" -> "Clementi Avenue 1" */
function title(s: string) {
  return s.toLowerCase().replace(/\b([a-z])/g, (c) => c.toUpperCase());
}

function toPlace(r: Raw): Place | null {
  const postal = (r.POSTAL ?? "").trim();
  const lat = Number(r.LATITUDE);
  const lng = Number(r.LONGITUDE);
  if (!/^\d{6}$/.test(postal) || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const street = title((r.ROAD_NAME ?? "").trim());
  const blk = (r.BLK_NO ?? "").trim();
  const building = (r.BUILDING ?? "").trim();
  const named = building && building !== "NIL";
  // HDB blocks usually come back with BUILDING = "NIL": name them "Blk 412 Clementi Avenue 1"
  const name = named ? title(building) : blk ? `Blk ${blk} ${street}` : street || postal;
  return { postal, name, street, address: title((r.ADDRESS ?? "").trim()), location: { lat, lng } };
}

async function call(q: string, retry = true): Promise<Raw[]> {
  const url = `${BASE}/api/common/elastic/search?searchVal=${encodeURIComponent(q)}&returnGeom=Y&getAddrDetails=Y&pageNum=1`;
  const t = await getToken();
  const res = await fetch(url, {
    headers: { Authorization: authStyle === "bearer" ? `Bearer ${t}` : t },
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });
  if (res.status === 401 || res.status === 403) {
    if (!retry) throw new OneMapError("OneMap rejected the token. Check ONEMAP_EMAIL / ONEMAP_PASSWORD.");
    // Try the other header style, and a fresh token
    authStyle = authStyle === "bearer" ? "raw" : "bearer";
    if (!STATIC_TOKEN) await getToken(true);
    return call(q, false);
  }
  if (!res.ok) throw new OneMapError(`OneMap search failed (${res.status})`);
  const json = (await res.json()) as { results?: Raw[] };
  return json.results ?? [];
}

/** Up to 8 Singapore places for a search, one per postal code. */
export async function searchPlaces(query: string): Promise<Place[]> {
  const q = query.trim().replace(/\s+/g, " ").slice(0, 60);
  if (q.length < 3 || !hasOneMap()) return [];
  const key = q.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.places;

  const seen = new Set<string>();
  const places: Place[] = [];
  for (const raw of await call(q)) {
    const p = toPlace(raw);
    if (!p || seen.has(p.postal)) continue;
    seen.add(p.postal);
    places.push(p);
    if (places.length >= 8) break;
  }
  if (cache.size > 500) cache.clear();
  cache.set(key, { at: Date.now(), places });
  return places;
}

/** The place with exactly this postal code, or null. */
export async function placeByPostal(postal: string): Promise<Place | null> {
  if (!/^\d{6}$/.test(postal)) return null;
  return (await searchPlaces(postal)).find((p) => p.postal === postal) ?? null;
}
