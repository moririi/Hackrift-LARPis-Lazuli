import type { Field, Tone } from "./types";
import type { CurrentRule } from "./trust";
import type { TKey } from "./i18n";

// Delivery-Friendly Score: how well a building does on our delivery checklist (what riders need
// at the door: parking, grace period, ride-in, lifts, drop-off, posted rules),
// worked out from the CURRENT rules (after the trust merge). Labelled "based on rider reports" in the UI.
//
// Each checklist item scores: good = 1, hassle (warn) = 0.5, blocker (bad) = 0.
// Items nobody has reported yet are left out (not counted as 0), so a building isn't punished
// for missing data. The score is the average of the known items, as 0-100.

export type ChecklistItem = {
  key: string;
  label: TKey; // shown on the building page (English; translated with t())
  tone: Tone | null; // null = no report yet
};

export type DeliveryScore = {
  score: number | null; // 0-100, null when fewer than 2 items are known
  known: number; // how many checklist items have a report
  total: number; // checklist length
  band: Tone | null; // good >= 70, warn 40-69, bad < 40
  items: ChecklistItem[];
};

// Our delivery checklist. Each item reads the first field that has a rule.
const CHECKLIST: { key: string; label: TKey; fields: Field[] }[] = [
  { key: "bay", label: "Rider parking / delivery bay", fields: ["parking"] },
  { key: "grace", label: "Grace period (15 min+)", fields: ["grace_period"] },
  { key: "ride_in", label: "Riders can ride in", fields: ["ride_in"] },
  { key: "lifts", label: "Riders can use the lifts", fields: ["lift_access"] },
  { key: "lockers", label: "Lockers or easy drop-off", fields: ["lockers", "drop_off", "guardhouse_accepts"] },
];

const POINTS: Record<Tone, number> = { good: 1, warn: 0.5, bad: 0 };

export function deliveryScore(rules: CurrentRule[]): DeliveryScore {
  const items: ChecklistItem[] = CHECKLIST.map(({ key, label, fields }) => {
    const rule = fields.map((f) => rules.find((r) => r.field === f)).find(Boolean);
    return { key, label, tone: rule ? (rule.value.tone ?? "warn") : null };
  });

  // Signage: counts as good once an official rule or a sign photo exists for this building
  const hasSign = rules.some((r) => r.source_type === "official" || r.source_type === "sign_photo");
  items.push({ key: "signage", label: "Rules posted on a sign", tone: hasSign ? "good" : null });

  const known = items.filter((i) => i.tone);
  const score =
    known.length >= 2
      ? Math.round((known.reduce((sum, i) => sum + POINTS[i.tone!], 0) / known.length) * 100)
      : null;
  const band: Tone | null = score == null ? null : score >= 70 ? "good" : score >= 40 ? "warn" : "bad";
  return { score, known: known.length, total: items.length, band, items };
}

/** Short word for the score band, shown next to the number. */
// Words differ from the verdict line ("Easy drop / Some hassle / Heads up"): the score is an average,
// the verdict is the worst single rule, so the same word for both would contradict on screen.
export const BAND_LABEL: Record<Tone, TKey> = {
  good: "Rider-friendly",
  warn: "Mixed",
  bad: "Rider-unfriendly",
};
