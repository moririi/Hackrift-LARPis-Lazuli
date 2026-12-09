import type { Claim, Field, SourceType, Tone } from "./types";
import type { TKey } from "./i18n";
import { LANGS, type Lang } from "./lang";

// Client-side copy of the `current_rules` view in supabase/migrations/0001_init.sql.
// Rule: not disputed first, then lower tier, then newer evidence, then higher vote score.
// "Disputed" also switches on automatically from votes (effectiveStatus below), same as the database.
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

// Labels are in English; the screens translate them with t(FIELD_LABEL[field]) (lib/i18n.ts).
export const FIELD_LABEL: Record<Field, TKey> = {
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

export const SOURCE_LABEL: Record<SourceType, TKey> = {
  official: "Official",
  sign_photo: "Sign photo",
  rider_tip: "Rider tip",
  inferred: "Default guess",
};

export function voteScore(c: Claim) {
  return c.confirmations - c.disputes;
}

/**
 * The status the merge actually uses. Adds the automatic dispute rule:
 * at least 2 "Wrong" votes AND more "Wrong" than "Still true" -> disputed.
 * MUST match `effective_status` in supabase/migrations/0002_app_fit.sql.
 */
export function effectiveStatus(c: Claim): Claim["status"] {
  if (c.status === "active" && c.disputes >= 2 && c.disputes > c.confirmations) return "disputed";
  return c.status;
}

/** Date as a number so "2026-12-05" and "2026-12-05T09:30:00.000Z" compare correctly. */
function time(iso: string) {
  return Date.parse(iso);
}

// Sort order for claims about the same field: the first one wins.
// Same order as the `current_rules` view in the database.
function compare(a: Claim, b: Claim) {
  // 1. Undisputed before disputed
  const disputed = Number(effectiveStatus(a) === "disputed") - Number(effectiveStatus(b) === "disputed");
  if (disputed) return disputed;
  // 2. More official source first (tier 1 official ... tier 4 default guess)
  if (a.source_tier !== b.source_tier) return a.source_tier - b.source_tier;
  // 3. Newer evidence first
  if (time(a.observed_at) !== time(b.observed_at)) return time(b.observed_at) - time(a.observed_at);
  // 4. More "Still true" minus "Wrong" first
  return voteScore(b) - voteScore(a);
}

export type CurrentRule = Claim & {
  /** an older, different claim exists for this field: the rule changed */
  changedFrom?: Claim;
  confidenceLevel: "high" | "medium" | "low";
  /** not seen for over STALE_DAYS: shown as "May be outdated" */
  stale: boolean;
};

/**
 * Rules whose evidence is older than this show "May be outdated" and can't be "High confidence":
 * buildings change guards, gates and rules, and a 2-year-old sign proves little today.
 * Goes by the evidence date (observed_at). A "Still true" tap doesn't refresh it yet: the database
 * views would have to pass on the vote times first.
 */
export const STALE_DAYS = 180;

export function isStale(c: Claim, now = Date.now()) {
  return now - time(c.observed_at) > STALE_DAYS * 24 * 60 * 60 * 1000;
}

export function confidenceLevel(c: Claim): CurrentRule["confidenceLevel"] {
  if (effectiveStatus(c) === "disputed" || c.confidence < 0.5) return "low";
  // Old evidence: at most "medium", however official or confirmed it was
  if (isStale(c)) return "medium";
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
      (o) => time(o.observed_at) < time(winner.observed_at) && o.value.text !== winner.value.text,
    );
    // status is replaced by the effective one so the UI shows "Disputed" for auto-disputed rules too
    out.push({
      ...winner,
      status: effectiveStatus(winner),
      changedFrom,
      confidenceLevel: confidenceLevel(winner),
      stale: isStale(winner),
    });
  }
  return out;
}

/** Worst tone across the rules: for the "before accepting" verdict. */
export function overallTone(rules: CurrentRule[]): Tone {
  if (rules.some((r) => r.value.tone === "bad")) return "bad";
  if (rules.some((r) => r.value.tone === "warn")) return "warn";
  return "good";
}

/** Year in Singapore time, e.g. "2026". */
const sgYear = (d: Date) => d.toLocaleDateString("en-SG", { year: "numeric", timeZone: "Asia/Singapore" });

/**
 * Short date like "12 Nov" (Malay "12 Nov", Chinese "11月12日"), in Singapore time.
 * Dates from another year get the year ("3 Mar 2025"), so an old rule never looks recent.
 * Accepts a plain date ("2026-12-05") or a full timestamp ("2026-12-05T17:30:00.000Z").
 */
export function shortDate(iso: string, lang: Lang = "en") {
  const d = new Date(iso.length <= 10 ? `${iso}T00:00:00+08:00` : iso);
  return d.toLocaleDateString(LANGS[lang].locale, {
    day: "numeric",
    month: "short",
    year: sgYear(d) === sgYear(new Date()) ? undefined : "numeric",
    timeZone: "Asia/Singapore",
  });
}
