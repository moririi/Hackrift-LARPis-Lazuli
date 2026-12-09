"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { BuildingWithClaims } from "@/lib/types";
import { currentRules, FIELD_LABEL, shortDate, type CurrentRule } from "@/lib/trust";
import { templateBriefing } from "@/lib/briefing";
import { resetLocal, useLocalStore, vote, withLocal } from "@/lib/local-store";
import { canSpeak, speak, stopSpeaking } from "@/lib/speech";
import { useClientValue } from "@/lib/use-client";
import { Navigate } from "./navigate";
import { RideMode } from "./ride-mode";
import { Panel, SampleBadge, SourceBadge, TONE_BORDER, TONE_TEXT } from "./ui";

export function BuildingView({ building }: { building: BuildingWithClaims }) {
  const store = useLocalStore();
  const rules = useMemo(
    () => currentRules(withLocal(building.claims, store, building.id)),
    [building, store],
  );
  const template = templateBriefing(building.name, rules);
  const aiBriefing = useAiBriefing(building.name, rules);
  const briefing = aiBriefing ?? template;
  const [speaking, setSpeaking] = useState(false);
  const speechOk = useClientValue(canSpeak, true);
  const added = store.claims.filter((c) => c.building_id === building.id).length;

  // Leaving the page stops the voice, so it never talks over another screen.
  // (The page keys this component by building id, so switching building starts fresh too.)
  useEffect(() => () => stopSpeaking(), []);

  function toggleBriefing() {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
    } else {
      setSpeaking(true);
      speak(briefing, () => setSpeaking(false));
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Link href="/" className="text-sm text-muted">
          ← All buildings
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold leading-tight">{building.name}</h1>
          {building.sample && <SampleBadge />}
        </div>
        <p className="text-muted">
          {[building.area, building.building_type.toUpperCase(), building.postal_code].filter(Boolean).join(" · ")}
        </p>
      </div>

      <Panel className="flex flex-col gap-3">
        <button
          type="button"
          onClick={toggleBriefing}
          disabled={!speechOk}
          className="flex h-16 items-center justify-center gap-3 rounded-xl bg-accent text-xl font-bold text-accent-ink active:opacity-90 disabled:opacity-50"
        >
          {speaking ? "■ Stop" : "▶ Play briefing"}
        </button>
        <p className="text-xs font-medium uppercase tracking-wide text-muted">
          {aiBriefing ? "AI briefing" : "Briefing"}
        </p>
        <p className="-mt-2 text-lg leading-snug" aria-live="polite">
          {briefing}
        </p>
        {!speechOk && <p className="text-sm text-bad">This browser can&apos;t speak. Read the text above.</p>}
        <RideMode briefing={briefing} onSpeaking={setSpeaking} />
      </Panel>

      <Navigate building={building} rules={rules} />

      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-semibold">Rules</h2>
        <span className="text-sm text-muted">Source · last seen · confidence</span>
      </div>
      <ul className="flex flex-col gap-3">
        {rules.map((r) => (
          <RuleCard key={r.id} rule={r} myVote={store.votes[r.id]} />
        ))}
        {!rules.length && (
          <li className="rounded-2xl border border-dashed border-line p-4 text-muted">
            Nothing known yet. Be the first: snap a sign or add a tip.
          </li>
        )}
      </ul>

      {added > 0 && (
        <button
          type="button"
          onClick={() =>
            // With the shared database: this phone's votes are removed there too; shared rules stay
            confirm("Remove the rules and votes added on this phone? Rules already shared with other riders stay.") &&
            resetLocal()
          }
          className="self-start text-sm text-muted underline"
        >
          Reset demo changes on this phone
        </button>
      )}

      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto grid max-w-md grid-cols-2 gap-3 px-4 py-3">
          <Link
            href={`/b/${building.id}/snap`}
            className="flex h-14 items-center justify-center gap-2 rounded-xl bg-panel-2 text-lg font-semibold active:bg-line"
          >
            📷 Snap a sign
          </Link>
          <Link
            href={`/b/${building.id}/tip`}
            className="flex h-14 items-center justify-center gap-2 rounded-xl bg-panel-2 text-lg font-semibold active:bg-line"
          >
            🎙️ Add a tip
          </Link>
        </div>
      </nav>
    </div>
  );
}

const CONF_TEXT = { high: "High confidence", medium: "Medium confidence", low: "Unconfirmed" } as const;

function RuleCard({ rule: r, myVote }: { rule: CurrentRule; myVote?: 1 | -1 }) {
  const tone = r.value.tone ?? "warn";
  return (
    <li className={`rounded-2xl border border-l-4 border-line bg-panel p-4 ${TONE_BORDER[tone]}`}>
      <div className="flex items-center gap-2">
        <span className="text-sm font-semibold uppercase tracking-wide text-muted">{FIELD_LABEL[r.field]}</span>
        {r.status === "disputed" && (
          <span className="rounded-full bg-bad/15 px-2 py-0.5 text-xs text-bad">Disputed</span>
        )}
        {r.changedFrom && (
          <span className="rounded-full bg-accent/15 px-2 py-0.5 text-xs text-accent">Changed</span>
        )}
      </div>
      <p className={`mt-1 text-lg font-medium leading-snug ${TONE_TEXT[tone]}`}>
        {r.value.text}
        {r.value.time_condition && <span className="text-muted"> ({r.value.time_condition})</span>}
      </p>
      {r.changedFrom && (
        <p className="mt-1 text-sm text-muted line-through decoration-muted/50">
          Before {shortDate(r.changedFrom.observed_at)}: {r.changedFrom.value.text}
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
        <SourceBadge source={r.source_type} />
        <span>seen {shortDate(r.observed_at)}</span>
        <span aria-hidden>·</span>
        <span className={r.confidenceLevel === "low" ? "text-bad" : ""}>{CONF_TEXT[r.confidenceLevel]}</span>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <VoteButton active={myVote === 1} onClick={() => vote(r.id, 1)} label={`Still true · ${r.confirmations}`} />
        <VoteButton active={myVote === -1} onClick={() => vote(r.id, -1)} label={`Wrong · ${r.disputes}`} bad />
      </div>
    </li>
  );
}

function VoteButton({ active, onClick, label, bad }: { active: boolean; onClick: () => void; label: string; bad?: boolean }) {
  const on = bad ? "border-bad bg-bad/15 text-bad" : "border-good bg-good/15 text-good";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`h-10 rounded-lg border px-3 text-sm font-medium ${active ? on : "border-line text-muted"}`}
    >
      {bad ? "👎" : "👍"} {label}
    </button>
  );
}

// ---- AI briefing: short spoken summary written by Gemini, template as fallback ----

const briefingCache = new Map<string, string | null>();

function useAiBriefing(name: string, rules: CurrentRule[]): string | null {
  const key = JSON.stringify({
    name,
    rules: rules.map((r) => ({
      field: r.field,
      value: r.value.text,
      time_condition: r.value.time_condition ?? undefined,
      source: r.source_type,
      seen: shortDate(r.observed_at), // spoken as a date; the exact time would only cause extra AI calls
      confirmations: r.confirmations,
      confidence: r.confidenceLevel,
      status: r.status,
      changed_from: r.changedFrom?.value.text,
    })),
  });
  // What the rules SAY. If only counts changed, the previous AI text is still true while the new one loads.
  const content = JSON.stringify([name, rules.map((r) => [r.field, r.value.text, r.value.time_condition, r.status])]);
  const [result, setResult] = useState<{ content: string; text: string | null } | null>(null);

  useEffect(() => {
    if (!rules.length || briefingCache.has(key)) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch("/api/briefing", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: key,
          signal: ctrl.signal,
        });
        const text = res.status === 200 ? ((await res.json()).briefing as string) : null;
        briefingCache.set(key, text);
        setResult({ content, text });
      } catch {
        /* aborted or offline: keep what we have */
      }
    }, 400);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [key, content, rules.length]);

  if (!rules.length) return null;
  if (briefingCache.has(key)) return briefingCache.get(key) ?? null;
  // While a new AI briefing loads: reuse the last one only if the rules still say the same thing
  // (e.g. a vote changed a count). If a rule changed, show the template, never an outdated briefing.
  return result?.content === content ? result.text : null;
}
