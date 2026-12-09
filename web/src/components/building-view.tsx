"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { BuildingWithClaims } from "@/lib/types";
import { currentRules, FIELD_LABEL, shortDate, type CurrentRule } from "@/lib/trust";
import { templateBriefing, verdict } from "@/lib/briefing";
import { BAND_LABEL, deliveryScore, type DeliveryScore } from "@/lib/score";
import { customerMessage } from "@/lib/customer-message";
import { resetLocal, useLocalStore, vote, withLocal } from "@/lib/local-store";
import { canSpeak, speak, stopSpeaking } from "@/lib/speech";
import { useClientValue } from "@/lib/use-client";
import { LANGS, type Lang } from "@/lib/lang";
import { useHasVoice, useLang } from "@/lib/lang-store";
import { BuildingMap, mapPins, type Pin } from "./building-map";
import { MessageCustomer } from "./message-customer";
import { MotoLots } from "./moto-lots";
import { Navigate } from "./navigate";
import { RideMode } from "./ride-mode";
import {
  FIELD_ICON,
  Panel,
  SampleBadge,
  ScoreBadge,
  SourceBadge,
  TONE_BG,
  TONE_BORDER,
  TONE_TEXT,
  ToneDot,
  TypeTile,
  typeLabel,
} from "./ui";

export function BuildingView({ building }: { building: BuildingWithClaims }) {
  const store = useLocalStore();
  // Current rules after the trust merge, including this phone's own tips and votes
  const rules = useMemo(
    () => currentRules(withLocal(building.claims, store, building.id)),
    [building, store],
  );
  const score = useMemo(() => deliveryScore(rules), [rules]);
  const pins = useMemo(() => mapPins(building, rules), [building, rules]);
  const message = useMemo(() => customerMessage(building.name, rules), [building.name, rules]);
  const v = verdict(rules);
  const template = templateBriefing(building.name, rules);
  const [lang, setLang] = useLang(); // briefing language picked on this phone
  const ai = useAiBriefing(building.name, rules, lang);
  const aiBriefing = ai.text;
  const briefing = aiBriefing ?? template;
  // The template is English, so it's read in English even when another language is picked
  const briefingLang: Lang = aiBriefing ? lang : "en";
  const voiceOk = useHasVoice(briefingLang);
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
      speak(briefing, () => setSpeaking(false), briefingLang);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Back button */}
      <Link
        href="/"
        className="flex h-10 items-center gap-1 self-start rounded-full border border-line bg-panel pl-3 pr-4 text-sm font-medium text-muted active:bg-panel-2"
      >
        <span aria-hidden>←</span> All buildings
      </Link>

      {/* Header card: who, the verdict, the score, and the spoken briefing.
          Violet glow border, like the "estimated arrival" card in delivery apps. */}
      <section className="rounded-3xl bg-gradient-to-br from-accent/70 via-accent-2/40 to-transparent p-[1.5px] shadow-xl shadow-accent/10">
        <div className="flex flex-col gap-4 rounded-[calc(1.5rem-1.5px)] bg-panel p-4">
          <div className="flex gap-3">
            <TypeTile type={building.building_type} size="lg" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold leading-tight">{building.name}</h1>
                {building.sample && <SampleBadge />}
              </div>
              <p className="text-sm text-muted">
                {[typeLabel(building.building_type), building.area, building.postal_code].filter(Boolean).join(" · ")}
              </p>
            </div>
          </div>

          {/* One-line verdict, coloured by the worst rule */}
          <p className={`flex items-start gap-2 rounded-2xl bg-panel-2 px-3 py-2.5 text-base font-medium ${TONE_TEXT[v.tone]}`}>
            <span className="mt-2">
              <ToneDot tone={v.tone} />
            </span>
            <span>{v.text}</span>
          </p>

          <ScoreBar score={score} />

          {/* Briefing language switch: English / Malay / Mandarin */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted">Briefing in</span>
            <div role="group" aria-label="Briefing language" className="flex flex-1 gap-1 rounded-2xl bg-panel-2 p-1">
              {(Object.keys(LANGS) as Lang[]).map((l) => (
                <button
                  key={l}
                  type="button"
                  aria-pressed={lang === l}
                  onClick={() => {
                    stopSpeaking();
                    setSpeaking(false);
                    setLang(l);
                  }}
                  className={`h-10 flex-1 rounded-xl text-sm font-semibold ${
                    lang === l ? "bg-accent text-accent-ink" : "text-muted active:bg-line"
                  }`}
                >
                  {LANGS[l].short}
                </button>
              ))}
            </div>
          </div>

          {/* Spoken briefing */}
          <button
            type="button"
            onClick={toggleBriefing}
            disabled={!speechOk}
            className="flex h-16 items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-accent to-accent-2 text-xl font-bold text-accent-ink shadow-lg shadow-accent/30 active:opacity-90 disabled:opacity-50"
          >
            {speaking ? "■ Stop" : "▶ Play briefing"}
          </button>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-accent-soft">
              {aiBriefing ? `AI briefing · ${LANGS[lang].name}` : "Briefing"}
            </p>
            <p className="mt-1 text-lg leading-snug" aria-live="polite">
              {briefing}
            </p>
          </div>
          {/* Picked Malay/Mandarin but only the English template is available */}
          {lang !== "en" && !aiBriefing && (
            <p className="text-sm text-warn">
              {ai.settled
                ? `${LANGS[lang].name} briefing needs the AI, which isn't available right now. Showing English.`
                : `Writing the ${LANGS[lang].name} briefing…`}
            </p>
          )}
          {speechOk && !voiceOk && (
            <p className="text-sm text-warn">
              This phone has no {LANGS[briefingLang].name} voice. It may read with another voice; the text above is correct.
            </p>
          )}
          {!speechOk && <p className="text-sm text-bad">This browser can&apos;t speak. Read the text above.</p>}
          <RideMode briefing={briefing} lang={briefingLang} onSpeaking={setSpeaking} />
        </div>
      </section>

      {/* Ready-made message for the customer, only when riders can't go up */}
      {message && <MessageCustomer message={message} />}

      {/* Getting there: mini map + Google Maps / Waze buttons */}
      <Panel className="flex flex-col gap-3">
        <BuildingMap pins={pins} />
        {pins.length > 1 && (
          <p className="-mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
            {pins.map((p) => (
              <span key={p.kind}>
                <span aria-hidden className={`mr-1.5 inline-block h-2.5 w-2.5 rounded-full ${LEGEND_DOT[p.kind]}`} />
                {p.kind === "building" ? "Building" : p.label}
              </span>
            ))}
          </p>
        )}
        <Navigate building={building} rules={rules} />
      </Panel>

      {/* Live free motorcycle lots at nearby HDB carparks */}
      {building.location && (
        <Panel>
          <MotoLots at={building.location} />
        </Panel>
      )}

      {/* Rules */}
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-semibold">Rules</h2>
        <span className="text-sm text-muted">Source · last seen · confidence</span>
      </div>
      <ul className="flex flex-col gap-3">
        {rules.map((r) => (
          <RuleCard key={r.id} rule={r} myVote={store.votes[r.id]} />
        ))}
        {!rules.length && (
          <li className="rounded-3xl border border-dashed border-line p-4 text-muted">
            Nothing known yet. Be the first: add a tip after your drop-off.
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

      {/* Sticky bottom bar. "Add a tip" is the main action: most buildings post no rules,
          so riders' voice tips are the main source. "Sign" is secondary (signs are rare). */}
      {/* z-40: stays above the map and cards while scrolling (same layer as the header) */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/90 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto flex max-w-md gap-3 px-4 py-3">
          <Link
            href={`/b/${building.id}/snap`}
            aria-label="Snap a sign"
            className="flex h-16 w-24 shrink-0 flex-col items-center justify-center rounded-2xl border border-line bg-panel-2 text-sm font-semibold active:bg-line"
          >
            <span className="text-2xl leading-none" aria-hidden>
              📷
            </span>
            Sign
          </Link>
          <Link
            href={`/b/${building.id}/tip`}
            className="flex h-16 flex-1 items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-accent to-accent-2 px-4 text-accent-ink shadow-lg shadow-accent/30 active:opacity-90"
          >
            <span className="text-3xl leading-none" aria-hidden>
              🎙️
            </span>
            <span className="flex flex-col items-start leading-tight">
              <span className="text-xl font-bold">Add a tip</span>
              <span className="text-xs font-medium opacity-85">After drop-off · 5 seconds</span>
            </span>
          </Link>
        </div>
      </nav>
    </div>
  );
}

// Map legend dot colours: same colours as the map pins in globals.css (.rc-pin--*)
const LEGEND_DOT: Record<Pin["kind"], string> = {
  building: "bg-accent",
  parking: "bg-emerald-500",
  gate: "bg-sky-500",
  drop: "bg-accent-2",
};

// Delivery-Friendly Score: number, band, progress bar, and a tap-to-open checklist
function ScoreBar({ score }: { score: DeliveryScore }) {
  return (
    <details className="group rounded-2xl bg-panel-2 px-3 py-2.5">
      <summary className="flex cursor-pointer list-none items-center gap-3">
        <ScoreBadge score={score} />
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-semibold uppercase tracking-wide text-muted">Delivery-Friendly Score</span>
          {score.score != null ? (
            <>
              <span className={`block font-semibold ${TONE_TEXT[score.band!]}`}>
                {score.score}/100 · {BAND_LABEL[score.band!]}
              </span>
              <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-line">
                <span className={`block h-full rounded-full ${TONE_BG[score.band!]}`} style={{ width: `${score.score}%` }} />
              </span>
            </>
          ) : (
            <span className="block text-sm text-muted">Not enough rider reports yet</span>
          )}
        </span>
        <span aria-hidden className="text-muted transition-transform group-open:rotate-180">
          ⌄
        </span>
      </summary>
      {/* Our delivery checklist (lib/score.ts) */}
      <ul className="mt-3 flex flex-col gap-1.5 border-t border-line pt-3 text-sm">
        {score.items.map((i) => (
          <li key={i.key} className="flex items-center gap-2">
            {i.tone ? <ToneDot tone={i.tone} /> : <span aria-hidden className="h-2.5 w-2.5 rounded-full border border-muted" />}
            <span className={i.tone ? "" : "text-muted"}>{i.label}</span>
            {!i.tone && <span className="ml-auto text-xs text-muted">no report</span>}
          </li>
        ))}
        <li className="pt-1 text-xs text-muted">
          Based on rider reports · {score.known} of {score.total} checks known
        </li>
        <li>
          <Link href="/scores" className="text-sm font-semibold text-accent-soft">
            See all buildings ranked →
          </Link>
        </li>
      </ul>
    </details>
  );
}

const CONF_TEXT = { high: "High confidence", medium: "Medium confidence", low: "Unconfirmed" } as const;

// One rule: icon + field name, the rule text in its tone colour, what it was before, source/date/confidence, votes
function RuleCard({ rule: r, myVote }: { rule: CurrentRule; myVote?: 1 | -1 }) {
  const tone = r.value.tone ?? "warn";
  return (
    <li className={`rounded-3xl border border-l-4 border-line bg-panel p-4 ${TONE_BORDER[tone]}`}>
      <div className="flex items-center gap-2">
        <span aria-hidden className="grid h-8 w-8 place-items-center rounded-xl bg-panel-2 text-base">
          {FIELD_ICON[r.field]}
        </span>
        <span className="text-sm font-semibold uppercase tracking-wide text-muted">{FIELD_LABEL[r.field]}</span>
        {r.status === "disputed" && (
          <span className="rounded-full bg-bad/15 px-2 py-0.5 text-xs font-medium text-bad">Disputed</span>
        )}
        {r.changedFrom && (
          <span className="rounded-full bg-accent/20 px-2 py-0.5 text-xs font-medium text-accent-soft">Changed</span>
        )}
      </div>
      <p className={`mt-2 text-lg font-medium leading-snug ${TONE_TEXT[tone]}`}>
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
      className={`h-11 flex-1 rounded-xl border px-3 text-sm font-semibold ${active ? on : "border-line bg-panel-2 text-muted"}`}
    >
      {bad ? "👎" : "👍"} {label}
    </button>
  );
}

// ---- AI briefing: short spoken summary written by Gemini, template as fallback ----

const briefingCache = new Map<string, string | null>();

// Returns the AI text (or null) and `settled`: false while a request for these rules + language is still running.
function useAiBriefing(name: string, rules: CurrentRule[], lang: Lang): { text: string | null; settled: boolean } {
  const key = JSON.stringify({
    name,
    lang,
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
  const content = JSON.stringify([name, lang, rules.map((r) => [r.field, r.value.text, r.value.time_condition, r.status])]);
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
      } catch (e) {
        // Leaving the page / rules changed (abort): ignore. Offline or server error: give up on AI for
        // these rules, so the screen stops saying "Writing…" and keeps the template briefing.
        if (e instanceof DOMException && e.name === "AbortError") return;
        briefingCache.set(key, null);
        setResult({ content, text: null });
      }
    }, 400);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [key, content, rules.length]);

  if (!rules.length) return { text: null, settled: true };
  if (briefingCache.has(key)) return { text: briefingCache.get(key) ?? null, settled: true };
  // While a new AI briefing loads: reuse the last one only if the rules still say the same thing
  // (e.g. a vote changed a count). If a rule changed, show the template, never an outdated briefing.
  return { text: result?.content === content ? result.text : null, settled: false };
}
