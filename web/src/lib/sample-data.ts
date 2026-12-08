import type { BuildingWithClaims, Claim } from "./types";

// MADE-UP demo buildings so the UI has something to show.
// The field team replaces these with the real buildings they visit (or the data person loads them into Supabase).
// Do not present these as real rules.

let n = 0;
const c = (
  building_id: string,
  field: Claim["field"],
  text: string,
  opts: Partial<Omit<Claim, "id" | "building_id" | "field" | "value">> & {
    tone?: Claim["value"]["tone"];
  } = {},
): Claim => {
  const { tone, ...rest } = opts;
  return {
    id: `sample-${++n}`,
    building_id,
    field,
    value: { text, tone },
    source_tier: 3,
    source_type: "rider_tip",
    observed_at: "2026-12-01",
    confidence: 0.7,
    status: "active",
    confirmations: 0,
    disputes: 0,
    ...rest,
  };
};

export const SAMPLE_BUILDINGS: BuildingWithClaims[] = [
  {
    id: "parc-meridian",
    name: "Parc Meridian",
    area: "Clementi",
    building_type: "condo",
    sample: true,
    claims: [
      c("parc-meridian", "parking", "Park at the motorcycle lots outside Gate 2", {
        source_tier: 2, source_type: "sign_photo", confidence: 0.92, confirmations: 4, tone: "warn",
        observed_at: "2026-11-28",
      }),
      c("parc-meridian", "ride_in", "No riding in. Walk in from Gate 2", {
        source_tier: 2, source_type: "sign_photo", confidence: 0.9, confirmations: 3, tone: "bad",
        observed_at: "2026-11-28",
      }),
      c("parc-meridian", "guardhouse_accepts", "Guardhouse won't hold food. Go up to the door", {
        confirmations: 5, confidence: 0.8, tone: "bad", observed_at: "2026-12-05",
      }),
      // older, conflicting tip: the newer one above wins, so the briefing says "changed"
      c("parc-meridian", "guardhouse_accepts", "Guardhouse holds orders", {
        confirmations: 1, confidence: 0.6, tone: "good", observed_at: "2026-10-02",
      }),
      c("parc-meridian", "access_steps", "Register at the guardhouse tablet first", {
        confirmations: 2, tone: "warn",
      }),
      c("parc-meridian", "lift_lobby", "Lobby B for units 11 to 20", {
        source_tier: 2, source_type: "sign_photo", confidence: 0.95, confirmations: 2,
        observed_at: "2026-11-28",
      }),
    ],
  },
  {
    id: "the-coralis",
    name: "The Coralis",
    area: "Dover",
    building_type: "condo",
    sample: true,
    claims: [
      c("the-coralis", "parking", "Free drop-off bay at the main lobby, 10 minutes", {
        source_tier: 1, source_type: "official", confidence: 0.98, confirmations: 6, tone: "good",
        observed_at: "2026-11-15",
      }),
      c("the-coralis", "ride_in", "Ride in through the main gate", {
        source_tier: 1, source_type: "official", confidence: 0.98, tone: "good",
        observed_at: "2026-11-15",
      }),
      c("the-coralis", "drop_off", "Food lockers at the lobby. Code goes to the customer", {
        source_tier: 1, source_type: "official", confidence: 0.98, confirmations: 3, tone: "good",
        observed_at: "2026-11-15",
      }),
      c("the-coralis", "lift_access", "Lifts need a resident card after 10pm", {
        confidence: 0.45, tone: "warn", observed_at: "2026-12-03",
      }),
    ],
  },
  {
    id: "blk-412-clementi",
    name: "Blk 412 (sample HDB)",
    area: "Clementi",
    building_type: "hdb",
    sample: true,
    claims: [
      c("blk-412-clementi", "parking", "Motorcycle lots at the multi-storey carpark, level 1", {
        source_tier: 4, source_type: "inferred", confidence: 0.5, tone: "warn",
      }),
      c("blk-412-clementi", "drop_off", "Deliver to the door", {
        source_tier: 4, source_type: "inferred", confidence: 0.5,
      }),
      c("blk-412-clementi", "lift_lobby", "Odd floors from lift A, even floors from lift B", {
        confidence: 0.75, confirmations: 2, observed_at: "2026-11-20",
      }),
    ],
  },
  {
    id: "vista-heights",
    name: "Vista Heights",
    area: "Buona Vista",
    building_type: "condo",
    sample: true,
    claims: [
      c("vista-heights", "parking", "No rider parking. Nearest lots are 6 minutes' walk", {
        confirmations: 7, confidence: 0.85, tone: "bad", observed_at: "2026-12-06",
      }),
      c("vista-heights", "guardhouse_accepts", "Guardhouse holds orders", {
        confirmations: 3, confidence: 0.8, tone: "good", observed_at: "2026-12-04",
      }),
      c("vista-heights", "grace_period", "Cars and bikes get 5 minutes at the drop-off point", {
        status: "disputed", confidence: 0.4, disputes: 2, confirmations: 1, tone: "warn",
      }),
    ],
  },
];
