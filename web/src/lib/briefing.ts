import type { Field } from "./types";
import { overallTone, shortDate, type CurrentRule } from "./trust";

// Template briefing used until the AI briefing writer (ai/prompts/tip_structuring.md, last section) is wired in.
// Spoken order: parking, ride-in, drop-off point, lift lobby. Aim for about 25 words.

const SPOKEN_FIELDS: Field[] = [
  "parking",
  "ride_in",
  "access_steps",
  "drop_off",
  "guardhouse_accepts",
  "lift_access",
  "lift_lobby",
];

function sentence(r: CurrentRule) {
  let s = r.value.text.replace(/\.$/, "");
  if (r.value.time_condition) s += `, ${r.value.time_condition}`;
  if (r.confidenceLevel === "low") s += ", unconfirmed";
  else if (r.changedFrom) {
    s += `. Changed ${shortDate(r.observed_at)}`;
    if (r.confirmations > 1) s += `, ${r.confirmations} riders confirmed`;
  }
  return `${s}.`;
}

export function templateBriefing(name: string, rules: CurrentRule[]): string {
  const spoken = rules.filter((r) => SPOKEN_FIELDS.includes(r.field));
  if (!spoken.length) return `${name}. No rules yet. Snap a sign or add a tip after drop-off.`;
  return [`${name}.`, ...spoken.slice(0, 5).map(sentence)].join(" ");
}

/** One line for the "before accepting" check, e.g. "Heads up: no riding in · guardhouse won't hold food". */
export function verdict(rules: CurrentRule[]): { tone: ReturnType<typeof overallTone>; text: string } {
  const tone = overallTone(rules);
  if (!rules.length) return { tone: "warn", text: "No info yet" };
  const pick = rules.filter((r) => r.value.tone === tone).slice(0, 2);
  const lead = tone === "good" ? "Easy drop" : tone === "warn" ? "Some hassle" : "Heads up";
  return { tone, text: `${lead}: ${(pick.length ? pick : rules.slice(0, 2)).map((r) => r.value.text).join(" · ")}` };
}
