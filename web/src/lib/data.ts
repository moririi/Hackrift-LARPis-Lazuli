import { SAMPLE_BUILDINGS } from "./sample-data";
import type { BuildingWithClaims } from "./types";

// The ONE place the front end reads building data from.
// Data person: swap these two functions for Supabase queries
// (buildings + claim_scores, see supabase/migrations/0001_init.sql) and nothing else in the UI needs to change.

export async function getBuildings(): Promise<BuildingWithClaims[]> {
  return SAMPLE_BUILDINGS;
}

export async function getBuilding(id: string): Promise<BuildingWithClaims | null> {
  return SAMPLE_BUILDINGS.find((b) => b.id === id) ?? null;
}
