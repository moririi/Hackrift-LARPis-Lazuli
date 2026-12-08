import type { Claim, Field, SourceType, Tone } from "./types";

// Client-side copy of the `current_rules` view in supabase/migrations/0001_init.sql.
// Rule: not disputed first, then lower tier, then newer evidence, then higher vote score.
// Keep this deterministic: the AI only extracts claims, it never decides which one wins.

export const FIELD_ORDER: Field[] = [
  "parking",
  "ride_in",
  "gate",
  "access_steps",
  "drop_off",
  "guardhouse_accepts",
  "lockers",
  "lift_access",
  "lift_lobby",
  "grace_period",
  "note",
];

export const FIELD_LABEL: Record<Field, string> = {
  parking: "Parking",
  ride_in: "Ride in?",
  gate: "Gate",
  access_steps: "Getting in",
  drop_off: "Drop-off",
  guardhouse_accepts: "Guardhouse",
  lockers: "Lockers",
  lift_access: "Lifts",
  lift_lobby: "Lift lobby",
  grace_period: "Grace period",
  note: "Note",
};

export const SOURCE_LABEL: Record<SourceType, string> = {
  official: "Official",
  sign_photo: "Sign photo",
  rider_tip: "Rider tip",
  inferred: "Default guess",
};

export function voteScore(c: Claim) {
  return c.confirmations - c.disputes;
}

function compare(a: Claim, b: Claim) {
  const disputed = Number(a.status === "disputed") - Number(b.status === "disputed");
  if (disputed) return disputed;
  if (a.source_tier !== b.source_tier) return a.source_tier - b.source_tier;
  if (a.observed_at !== b.observed_at) return a.observed_at < b.observed_at ? 1 : -1;
  return voteScore(b) - voteScore(a);
}

export type CurrentRule = Claim & {
  /** an older, different claim exists for this field: the rule changed */
  changedFrom?: Claim;
  confidenceLevel: "high" | "medium" | "low";
};

export function confidenceLevel(c: Claim): CurrentRule["confidenceLevel"] {
  if (c.status === "disputed" || c.confidence < 0.5) return "low";
  if (c.source_tier <= 2 && c.confidence >= 0.8) return "high";
  if (c.confirmations >= 3 && c.confidence >= 0.7) return "high";
  return "medium";
}

/** One winning claim per field, in briefing order. */
export function currentRules(claims: Claim[]): CurrentRule[] {
  const byField = new Map<Field, Claim[]>();
  for (const c of claims) {
    if (c.status === "superseded") continue;
    byField.set(c.field, [...(byField.get(c.field) ?? []), c]);
  }
  const out: CurrentRule[] = [];
  for (const field of FIELD_ORDER) {
    const list = byField.get(field);
    if (!list?.length) continue;
    const [winner, ...rest] = [...list].sort(compare);
    const changedFrom = rest.find(
      (o) => o.observed_at < winner.observed_at && o.value.text !== winner.value.text,
    );
    out.push({ ...winner, changedFrom, confidenceLevel: confidenceLevel(winner) });
  }
  return out;
}

/** Worst tone across the rules: for the "before accepting" verdict. */
export function overallTone(rules: CurrentRule[]): Tone {
  if (rules.some((r) => r.value.tone === "bad")) return "bad";
  if (rules.some((r) => r.value.tone === "warn")) return "warn";
  return "good";
}

/** Short date like "12 Nov". Formats a fixed date only, never "now". */
export function shortDate(iso: string) {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00+08:00`);
  return d.toLocaleDateString("en-SG", { day: "numeric", month: "short", timeZone: "Asia/Singapore" });
}
