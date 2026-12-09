import type { Field, Tone } from "./types";
import type { TKey } from "./i18n";
import { overallTone, shortDate, type CurrentRule } from "./trust";

// Template briefing: shown and spoken when the AI briefing isn't available (no key, quota used up, or still loading).
// It must stay short enough to hear on a bike: at most 3 rules and about 30 words (~10 seconds).
// Which rules: rider parking first (that's where the bike stops), then rules that just changed,
// then blockers, then hassles, then good news.
// Spoken in the order the rider meets them: parking, ride-in, getting in, drop-off, guardhouse, lifts.

const MAX_RULES = 3;
const MAX_WORDS = 30;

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
  else if (r.changedFrom) s += `. Changed ${shortDate(r.observed_at)}`; // short on purpose: every word is a second of listening
  return `${s}.`;
}

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

// Lower = more important to hear. Parking always first. A rule that just changed comes next, even when it's
// good news: a rider who knows the building by heart would otherwise do the old thing. Then by how much it gets in the way.
const TONE_RANK: Record<Tone, number> = { bad: 1, warn: 2, good: 3 };
const importance = (r: CurrentRule) =>
  r.field === "parking" ? 0 : r.changedFrom ? 1 : TONE_RANK[r.value.tone ?? "warn"];

export function templateBriefing(name: string, rules: CurrentRule[]): string {
  const spoken = rules.filter((r) => SPOKEN_FIELDS.includes(r.field));
  if (!spoken.length) return `${name}. No rules yet. Snap a sign or add a tip after drop-off.`;

  // Pick the most important rules that fit the word budget (a long rule is skipped for a shorter one)
  const picked: CurrentRule[] = [];
  let count = words(name);
  for (const r of [...spoken].sort((a, b) => importance(a) - importance(b))) {
    if (picked.length === MAX_RULES) break;
    const n = words(sentence(r));
    if (picked.length && count + n > MAX_WORDS) continue;
    picked.push(r);
    count += n;
  }
  // Say them in the order the rider meets them on arrival
  picked.sort((a, b) => SPOKEN_FIELDS.indexOf(a.field) - SPOKEN_FIELDS.indexOf(b.field));
  return [`${name}.`, ...picked.map(sentence)].join(" ");
}

/** The "before accepting" line, e.g. HEADS UP · No riding in · Guardhouse won't hold food. */
export type VerdictLine = {
  tone: Tone;
  lead: TKey; // "Easy drop" / "Some hassle" / "Heads up", or "No info yet" (translated on screen)
  details: string[]; // up to 2 rule texts, as riders wrote them
};

export function verdict(rules: CurrentRule[]): VerdictLine {
  const tone = overallTone(rules);
  if (!rules.length) return { tone: "warn", lead: "No info yet", details: [] };
  const pick = rules.filter((r) => r.value.tone === tone).slice(0, 2);
  const lead = tone === "good" ? "Easy drop" : tone === "warn" ? "Some hassle" : "Heads up";
  return { tone, lead, details: (pick.length ? pick : rules.slice(0, 2)).map((r) => r.value.text) };
}
