import { cookies } from "next/headers";
import { SAMPLE_BUILDINGS } from "./sample-data";
import { getSupabase, isUuid, RIDER_COOKIE } from "./supabase";
import { placeByPostal, type Place } from "./onemap";
import type { Building, BuildingWithClaims, Claim, ClaimValue } from "./types";

// The ONE place the front end reads building data from (server side only).
//
// With Supabase keys: buildings come from the `buildings_api` view and claims from the `claim_scores` view
//   (see supabase/migrations). We read every claim, not just the winners in `current_rules`,
//   because the UI runs the trust merge itself (trust.ts) and needs older claims to show "Changed".
// Without keys: the made-up sample buildings in sample-data.ts.
//
// Do NOT add "use cache" here: new tips from other riders must show up on the next load.
// Reading the rider cookie (cookies()) already tells Next.js to fetch fresh data on every request.

/** Every building with all its claims. Used by the home page search, "before accepting" and Near me. */
export async function getBuildings(): Promise<BuildingWithClaims[]> {
  const db = getSupabase();
  if (!db) return SAMPLE_BUILDINGS;

  const myVotes = await loadMyVotes();
  const [buildings, claims] = await Promise.all([
    db.from("buildings_api").select("*").order("name"),
    db.from("claim_scores").select("*"),
  ]);
  if (buildings.error || claims.error) {
    console.error("Supabase read failed, showing sample data:", buildings.error ?? claims.error);
    return SAMPLE_BUILDINGS;
  }

  // Group claims by building so each building gets its own list
  const byBuilding = new Map<string, Claim[]>();
  for (const row of claims.data) {
    const claim = toClaim(row, myVotes);
    byBuilding.set(claim.building_id, [...(byBuilding.get(claim.building_id) ?? []), claim]);
  }
  return buildings.data
    .map((row) => ({ ...toBuilding(row), claims: byBuilding.get(row.id) ?? [] }))
    // Buildings added from a OneMap search stay off the home list until someone reports a rule
    .filter((b) => b.claims.length > 0 || b.sample);
}

/** Link to any Singapore building found on OneMap: /b/sg-<postal code>. */
export const placeId = (postal: string) => `sg-${postal}`;
const PLACE_ID = /^sg-(\d{6})$/;

/** One building with all its claims. Used by the building, snap-a-sign and tip pages. */
export async function getBuilding(id: string): Promise<BuildingWithClaims | null> {
  const postal = id.match(PLACE_ID)?.[1];
  if (postal) return buildingForPostal(postal);

  const db = getSupabase();
  if (!db) return sampleBuilding(id);

  // Sample ids ("parc-meridian") aren't database ids. They appear when getBuildings() fell back to the
  // sample data (database unreachable), so serve the sample building instead of "not found".
  if (!isUuid(id)) return sampleBuilding(id);

  const myVotes = await loadMyVotes();
  const [building, claims] = await Promise.all([
    db.from("buildings_api").select("*").eq("id", id).maybeSingle(),
    db.from("claim_scores").select("*").eq("building_id", id),
  ]);
  if (building.error || claims.error) {
    console.error("Supabase read failed:", building.error ?? claims.error);
    return sampleBuilding(id);
  }
  if (!building.data) return null;
  return { ...toBuilding(building.data), claims: claims.data.map((row) => toClaim(row, myVotes)) };
}

// ---------------------------------------------------------------
// Any Singapore building, by postal code (search results from OneMap)
// 1. Already in our database (or the samples)? Use that.
// 2. Otherwise look it up on OneMap and save it as a new building (seed_source 'onemap'),
//    so riders' tips have a real building id to attach to.
// 3. If saving isn't possible (no database, or 0003_any_building.sql not run yet),
//    still show the page: rules added then stay on this phone.
// ---------------------------------------------------------------
async function buildingForPostal(postal: string): Promise<BuildingWithClaims | null> {
  const db = getSupabase();
  if (db) {
    const found = await db.from("buildings_api").select("id").eq("postal_code", postal).limit(1).maybeSingle();
    if (found.data) return getBuilding(String(found.data.id));
    if (found.error) console.error("Supabase postal lookup failed:", found.error);
  } else {
    const sample = SAMPLE_BUILDINGS.find((b) => b.postal_code === postal);
    if (sample) return sample;
  }

  let place: Place | null;
  try {
    place = await placeByPostal(postal);
  } catch (e) {
    console.error("[onemap] lookup failed:", e);
    return null;
  }
  if (!place) return null;

  const building: BuildingWithClaims = {
    id: placeId(postal),
    name: place.name,
    postal_code: postal,
    area: place.street,
    building_type: /\bhdb\b/i.test(place.name) ? "hdb" : "other",
    location: place.location,
    claims: [],
  };
  if (!db) return building;

  const saved = await db
    .from("buildings")
    .insert({
      name: building.name,
      postal_code: postal,
      area: building.area,
      building_type: building.building_type,
      location: `SRID=4326;POINT(${place.location.lng} ${place.location.lat})`, // longitude first
      seed_source: "onemap",
    })
    .select("id")
    .single();
  if (saved.data) return { ...building, id: String(saved.data.id) };
  if (saved.error?.code === "23505") {
    // Someone else saved it a moment ago: use theirs
    const again = await db.from("buildings_api").select("id").eq("postal_code", postal).limit(1).maybeSingle();
    if (again.data) return getBuilding(String(again.data.id));
  }
  console.error("Couldn't save the OneMap building (run supabase/migrations/0003_any_building.sql):", saved.error?.message);
  return building;
}

function sampleBuilding(id: string): BuildingWithClaims | null {
  return SAMPLE_BUILDINGS.find((b) => b.id === id) ?? null;
}

// ---------------------------------------------------------------
// This phone's own votes
// The phone also keeps its votes in localStorage and adds them on top of the counts
// (withLocal in local-store.ts), so the screen updates the instant the rider taps.
// To stop that vote being counted twice, we take this rider's own votes OUT of the server counts here.
// The rider id reaches the server in a cookie that local-store.ts sets.
// ---------------------------------------------------------------
async function loadMyVotes(): Promise<Map<string, number>> {
  const riderId = (await cookies()).get(RIDER_COOKIE)?.value;
  const db = getSupabase();
  if (!db || !riderId || !isUuid(riderId)) return new Map();

  const { data, error } = await db.from("votes").select("claim_id, vote").eq("rider_id", riderId);
  if (error) {
    console.error("Couldn't load this rider's votes:", error);
    return new Map();
  }
  return new Map(data.map((v) => [v.claim_id as string, Number(v.vote)]));
}

// ---------------------------------------------------------------
// Row -> app type converters (shapes in types.ts)
// Number() everywhere because Postgres numeric / count values can arrive as strings.
// ---------------------------------------------------------------
type Row = Record<string, unknown>;

function toBuilding(row: Row): Building {
  const lat = row.lat == null ? null : Number(row.lat);
  const lng = row.lng == null ? null : Number(row.lng);
  return {
    id: String(row.id),
    name: String(row.name),
    postal_code: (row.postal_code as string | null) ?? null,
    area: (row.area as string | null) ?? null,
    building_type: row.building_type as Building["building_type"],
    mcst_no: (row.mcst_no as string | null) ?? null,
    location: lat != null && lng != null ? { lat, lng } : null,
    sample: Boolean(row.sample),
  };
}

function toClaim(row: Row, myVotes: Map<string, number>): Claim {
  const id = String(row.id);
  const mine = myVotes.get(id); // this rider's vote in the database, if any
  return {
    id,
    building_id: String(row.building_id),
    field: row.field as Claim["field"],
    value: row.value as ClaimValue,
    source_tier: Number(row.source_tier) as Claim["source_tier"],
    source_type: row.source_type as Claim["source_type"],
    source_ref: (row.source_ref as string | null) ?? null,
    // Full timestamp in one fixed format, so the trust merge can tell two tips on the same day apart
    observed_at: new Date(String(row.observed_at)).toISOString(),
    confidence: Number(row.confidence),
    // The raw stored status. The automatic "disputed" rule runs in trust.ts on the final counts.
    status: row.status as Claim["status"],
    // Minus this rider's own vote: localStorage adds it back (see loadMyVotes above)
    confirmations: Number(row.confirmations) - (mine === 1 ? 1 : 0),
    disputes: Number(row.disputes) - (mine === -1 ? 1 : 0),
  };
}
