"use client";

import { useState } from "react";
import type { Claim, Field, SourceTier, SourceType, Tone } from "@/lib/types";
import { FIELD_LABEL } from "@/lib/trust";
import { addClaims } from "@/lib/local-store";

export type Proposed = {
  field: Field;
  value: string;
  confidence: number;
  evidence_text?: string;
  time_condition?: string | null;
};

/** Rough colour for a rule until the AI returns a tone itself. */
export function guessTone(text: string): Tone {
  if (/\b(no|not|cannot|can't|won't|don't|never|prohibited|only residents)\b/i.test(text)) return "bad";
  if (/\b(free|allowed|can|holds|accepts?|lockers?|ride in)\b/i.test(text)) return "good";
  return "warn";
}

// The rider checks what the AI read before anything is saved: the AI proposes, the rider confirms.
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
  const [items, setItems] = useState(() => proposed.map((p) => ({ ...p, keep: p.confidence >= 0.5 })));
  const kept = items.filter((i) => i.keep && i.value.trim());
  const [saving, setSaving] = useState(false);

  function save() {
    if (saving) return; // a double tap must not add every rule twice
    setSaving(true);
    const claims: Claim[] = kept.map((i) => ({
      id: crypto.randomUUID(),
      building_id: buildingId,
      field: i.field,
      value: { text: i.value.trim(), tone: guessTone(i.value), time_condition: i.time_condition ?? null },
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
            {item.time_condition && <p className="mt-1 text-sm text-muted">When: {item.time_condition}</p>}
            {item.evidence_text && (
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
