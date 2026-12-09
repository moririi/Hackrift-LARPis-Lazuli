"use client";

import { useState } from "react";
import type { Claim, Field, SourceTier, SourceType, Tone } from "@/lib/types";
import { FIELD_LABEL } from "@/lib/trust";
import { addClaims } from "@/lib/local-store";
import { TONE_BG } from "./ui";

export type Proposed = {
  field: Field;
  value: string;
  /** how the rule feels to a rider, from the AI. Missing: guessed from the words (guessTone below). */
  tone?: Tone;
  confidence: number;
  /** the sign's exact words, or what the rider said: saved with the rule as its evidence */
  evidence_text?: string;
  time_condition?: string | null;
};

// Phrases with "no" / "not" that are good news for a rider ("no charge", "no need to register").
// They are taken out before looking for blocker words, so they don't turn a rule red.
const GOOD_NEGATIONS =
  /\b(no (need|charge|problems?|issues?|fees?|cost)|not (needed|required|a problem)|don'?t need( to)?|free of charge)\b/gi;
const BLOCKER_WORDS = /\b(no|not|cannot|can't|won't|don't|never|prohibited|only residents)\b/i;
const GOOD_WORDS = /\b(free|allowed|can|holds|accepts?|lockers?|ride in)\b/i;

/**
 * Fallback colour for a rule when the AI didn't give one (mock mode, or an older AI answer).
 * The AI's own tone is preferred: it understands the sentence, this only looks at words.
 */
export function guessTone(text: string): Tone {
  const rest = text.replace(GOOD_NEGATIONS, " ");
  if (BLOCKER_WORDS.test(rest)) return "bad";
  if (GOOD_WORDS.test(rest) || rest !== text) return "good";
  return "warn";
}

// The three choices under each proposed rule. "Blocker" etc. match the colours used on the building page.
const TONE_CHOICES: { tone: Tone; label: string }[] = [
  { tone: "good", label: "Easy" },
  { tone: "warn", label: "Hassle" },
  { tone: "bad", label: "Blocker" },
];

// The rider checks what the AI read before anything is saved: the AI proposes, the rider confirms.
// Used on the tip page (/b/[id]/tip) and the snap-a-sign page (/b/[id]/snap).
export function ConfirmClaims({
  buildingId,
  proposed,
  source,
  sourceRef,
  onSaved,
}: {
  buildingId: string;
  proposed: Proposed[];
  source: { tier: SourceTier; type: SourceType };
  sourceRef?: string;
  onSaved: (count: number) => void;
}) {
  // Each proposed rule starts with the AI's tone (or our guess); the rider can change it below
  const [items, setItems] = useState(() =>
    proposed.map((p) => ({ ...p, tone: p.tone ?? guessTone(p.value), keep: p.confidence >= 0.5 })),
  );
  const kept = items.filter((i) => i.keep && i.value.trim());
  const [saving, setSaving] = useState(false);
  const isSign = source.type === "sign_photo";

  function save() {
    if (saving) return; // a double tap must not add every rule twice
    setSaving(true);
    const claims: Claim[] = kept.map((i) => ({
      id: crypto.randomUUID(),
      building_id: buildingId,
      field: i.field,
      value: {
        text: i.value.trim(),
        tone: i.tone, // what the rider confirmed (starts as the AI's tone)
        time_condition: i.time_condition ?? null,
        // Kept so other riders can see why the rule exists: the sign's words, or what the rider said
        evidence: i.evidence_text?.trim().slice(0, 300) || null,
      },
      source_tier: source.tier,
      source_type: source.type,
      source_ref: sourceRef ?? null,
      // Full timestamp (not just the date) so two tips on the same day are ordered correctly
      observed_at: new Date().toISOString(),
      confidence: i.confidence,
      status: "active",
      confirmations: 0, // addClaims() records the saving rider's own "Still true" vote
      disputes: 0,
    }));
    addClaims(claims);
    onSaved(claims.length);
  }

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold uppercase tracking-[0.2em]">Check what the AI found</h2>
      <ul className="flex flex-col gap-3">
        {items.map((item, idx) => (
          <li
            key={idx}
            className={`rounded-[22px] border bg-panel p-3.5 ${item.keep ? "border-accent/60" : "border-transparent opacity-60"}`}
          >
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={item.keep}
                onChange={(e) =>
                  setItems((xs) => xs.map((x, i) => (i === idx ? { ...x, keep: e.target.checked } : x)))
                }
                className="h-6 w-6 accent-[var(--color-accent)]"
              />
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                {FIELD_LABEL[item.field]}
              </span>
              <span className={`ml-auto text-sm ${item.confidence < 0.5 ? "text-bad" : "text-muted"}`}>
                {Math.round(item.confidence * 100)}% sure
              </span>
            </label>
            <textarea
              rows={2}
              aria-label={`${FIELD_LABEL[item.field]} rule`}
              value={item.value}
              onChange={(e) =>
                setItems((xs) => xs.map((x, i) => (i === idx ? { ...x, value: e.target.value } : x)))
              }
              className="mt-2 w-full resize-none rounded-2xl border border-transparent bg-bg px-3 py-2 text-base leading-snug focus:border-accent focus:outline-none"
            />
            {/* How this rule is for riders: sets its colour, the verdict line and the building's score */}
            <div
              role="group"
              aria-label={`How the ${FIELD_LABEL[item.field]} rule is for riders`}
              className="mt-2 flex gap-1.5"
            >
              {TONE_CHOICES.map((c) => (
                <button
                  key={c.tone}
                  type="button"
                  aria-pressed={item.tone === c.tone}
                  onClick={() => setItems((xs) => xs.map((x, i) => (i === idx ? { ...x, tone: c.tone } : x)))}
                  className={`flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full text-xs font-semibold uppercase tracking-[0.12em] ${
                    item.tone === c.tone ? "bg-ink text-bg" : "bg-bg text-muted"
                  }`}
                >
                  <span aria-hidden className={`h-2 w-2 rounded-full ${TONE_BG[c.tone]}`} />
                  {c.label}
                </button>
              ))}
            </div>
            {item.time_condition && <p className="mt-1 text-sm text-muted">When: {item.time_condition}</p>}
            {/* Tips show what was heard once, above this list, so only signs repeat their words per rule */}
            {isSign && item.evidence_text && (
              <p className="mt-1 text-sm text-muted">
                Sign says: <q className="italic">{item.evidence_text}</q>
              </p>
            )}
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={save}
        disabled={!kept.length || saving}
        className="h-14 rounded-full bg-accent text-sm font-bold uppercase tracking-[0.18em] text-accent-ink disabled:opacity-40"
      >
        {saving ? "Saving…" : `Save ${kept.length} rule${kept.length === 1 ? "" : "s"}`}
      </button>
    </div>
  );
}
