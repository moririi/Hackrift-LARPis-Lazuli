"use client";

import { useState } from "react";
import type { Claim, Field, SourceTier, SourceType, Tone } from "@/lib/types";
import { FIELD_LABEL, FIELD_ORDER } from "@/lib/trust";
import { addClaims } from "@/lib/local-store";
import { useT } from "@/lib/lang-store";
import type { TKey } from "@/lib/i18n";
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

// Which field a typed rule is probably about, for "type it yourself" when the AI is down.
// Only a first guess: the rider picks the right one from the list. First match wins.
const FIELD_WORDS: [Field, RegExp][] = [
  ["guardhouse_accepts", /guard/i],
  ["lockers", /locker/i],
  ["ride_in", /\b(ride|riding)\b/i],
  ["parking", /\b(park|parking|lots?)\b/i],
  ["gate", /\bgates?\b/i],
  ["lift_lobby", /\blobby [a-z0-9]\b|\bunits?\b/i],
  ["lift_access", /\blifts?\b/i],
  ["grace_period", /\b(minutes?|mins?|grace)\b/i],
  ["access_steps", /\b(register|tablet|sign in|ic|pass)\b/i],
  ["drop_off", /\b(drop|door|lobby|collect)\b/i],
];

export function guessField(text: string): Field {
  return FIELD_WORDS.find(([, re]) => re.test(text))?.[0] ?? "note";
}

// The three choices under each proposed rule. "Blocker" etc. match the colours used on the building page.
const TONE_CHOICES: { tone: Tone; label: TKey }[] = [
  { tone: "good", label: "Easy" },
  { tone: "warn", label: "Hassle" },
  { tone: "bad", label: "Blocker" },
];

// The rider checks what the AI read before anything is saved: the AI proposes, the rider confirms.
// Used on the tip page (/b/[id]/tip) and the snap-a-sign page (/b/[id]/snap).
// `manual`: the AI is down, so there's nothing to check. The rider picks the field from a list and types
// the rule (no checkbox, no "% sure"). Saved the same way, so the tip isn't lost.
export function ConfirmClaims({
  buildingId,
  proposed,
  source,
  sourceRef,
  manual = false,
  onSaved,
}: {
  buildingId: string;
  proposed: Proposed[];
  source: { tier: SourceTier; type: SourceType };
  sourceRef?: string;
  manual?: boolean;
  onSaved: (count: number) => void;
}) {
  const { t } = useT();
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
      <h2 className="text-sm font-semibold uppercase tracking-[0.2em]">
        {manual ? t("Type the rule yourself") : t("Check what the AI found")}
      </h2>
      <ul className="flex flex-col gap-3">
        {items.map((item, idx) => (
          <li
            key={idx}
            className={`rounded-[22px] border bg-panel p-3.5 ${item.keep ? "border-accent/60" : "border-transparent opacity-60"}`}
          >
            {manual ? (
              // Typed by hand: pick what the rule is about (starts on a guess from the words)
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">{t("What is it about?")}</span>
                <select
                  value={item.field}
                  onChange={(e) =>
                    setItems((xs) => xs.map((x, i) => (i === idx ? { ...x, field: e.target.value as Field } : x)))
                  }
                  className="h-11 rounded-full border border-transparent bg-bg px-4 text-base focus:border-accent focus:outline-none"
                >
                  {FIELD_ORDER.map((f) => (
                    <option key={f} value={f}>
                      {t(FIELD_LABEL[f])}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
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
                  {t(FIELD_LABEL[item.field])}
                </span>
                <span className={`ml-auto text-sm ${item.confidence < 0.5 ? "text-bad" : "text-muted"}`}>
                  {t("{n}% sure", { n: Math.round(item.confidence * 100) })}
                </span>
              </label>
            )}
            <textarea
              rows={2}
              aria-label={t("{field} rule", { field: t(FIELD_LABEL[item.field]) })}
              placeholder={
                manual ? (isSign ? t("Type what the sign says") : t("e.g. Park at the motorcycle lots behind Block B")) : undefined
              }
              value={item.value}
              onChange={(e) =>
                setItems((xs) => xs.map((x, i) => (i === idx ? { ...x, value: e.target.value } : x)))
              }
              className="mt-2 w-full resize-none rounded-2xl border border-transparent bg-bg px-3 py-2 text-base leading-snug placeholder:text-muted focus:border-accent focus:outline-none"
            />
            {/* How this rule is for riders: sets its colour, the verdict line and the building's score */}
            <div
              role="group"
              aria-label={t("How the {field} rule is for riders", { field: t(FIELD_LABEL[item.field]) })}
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
                  {t(c.label)}
                </button>
              ))}
            </div>
            {item.time_condition && (
              <p className="mt-1 text-sm text-muted">
                {t("When")}: {item.time_condition}
              </p>
            )}
            {/* Tips show what was heard once, above this list, so only signs repeat their words per rule */}
            {isSign && item.evidence_text && (
              <p className="mt-1 text-sm text-muted">
                {t("Sign says")}: <q className="italic">{item.evidence_text}</q>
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
        {saving ? t("Saving…") : kept.length === 1 ? t("Save 1 rule") : t("Save {n} rules", { n: kept.length })}
      </button>
    </div>
  );
}
