// Shapes that mirror supabase/migrations/0001_init.sql.
// Keep these in step with the database so swapping sample data for Supabase is painless.

export type Field =
  | "parking"
  | "ride_in"
  | "drop_off"
  | "guardhouse_accepts"
  | "access_steps"
  | "lift_access"
  | "lift_lobby"
  | "gate"
  | "grace_period"
  | "lockers"
  | "note";

export type SourceType = "official" | "sign_photo" | "rider_tip" | "inferred";

/** 1 official > 2 sign photo > 3 rider tip > 4 inferred default */
export type SourceTier = 1 | 2 | 3 | 4;

export type BuildingType = "hdb" | "condo" | "office" | "mall" | "other";

/** How a rule feels to a rider: good news, a hassle, or a blocker. Drives colour. */
export type Tone = "good" | "warn" | "bad";

export type LatLng = { lat: number; lng: number };

export type ClaimValue = {
  text: string;
  tone?: Tone;
  time_condition?: string | null;
  /** exact spot for this rule (rider parking, gate...). Powers "Navigate to rider entrance". */
  location?: LatLng | null;
  /** why we believe it: the words read off the sign, or what the rider said. Shown on the rule card. */
  evidence?: string | null;
};

export type Claim = {
  id: string;
  building_id: string;
  field: Field;
  value: ClaimValue;
  source_tier: SourceTier;
  source_type: SourceType;
  source_ref?: string | null;
  observed_at: string; // when the evidence was seen: ISO date ("2026-12-05") or full ISO timestamp
  confidence: number; // 0..1
  status: "active" | "superseded" | "disputed";
  confirmations: number;
  disputes: number;
};

export type Building = {
  id: string;
  name: string;
  postal_code?: string | null;
  area?: string | null;
  building_type: BuildingType;
  mcst_no?: string | null;
  /** building entrance / centroid (buildings.location in the database) */
  location?: LatLng | null;
  /** true for made-up demo buildings: shown with a "Sample" label */
  sample?: boolean;
};

export type BuildingWithClaims = Building & { claims: Claim[] };

/** Output of POST /api/extract-sign, matches ai/schemas/sign_extraction.schema.json */
export type SignExtraction = {
  sign_type: "site_plan" | "directory" | "lift_lobby" | "parking_rule" | "delivery_rule" | "other";
  building_name: string | null;
  fields: { field: Field; value: string; tone?: Tone; confidence: number; evidence_text: string }[];
  unreadable_parts?: string[];
  overall_confidence: number;
  mock?: boolean;
};

/** Output of POST /api/structure-tip, matches ai/schemas/tip_claims.schema.json */
export type TipClaims = {
  language: string;
  claims: { field: Field; value: string; tone?: Tone; time_condition?: string | null; confidence: number }[];
  not_a_rule?: boolean;
  transcript?: string;
  mock?: boolean;
};
