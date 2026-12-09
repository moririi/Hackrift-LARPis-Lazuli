"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { BuildingWithClaims, LatLng } from "@/lib/types";
import { currentRules, FIELD_LABEL, shortDate, type CurrentRule } from "@/lib/trust";
import { templateBriefing, verdict } from "@/lib/briefing";
import { BAND_LABEL, deliveryScore, type DeliveryScore } from "@/lib/score";
import { customerMessage } from "@/lib/customer-message";
import { resetLocal, useLocalStore, vote, withLocal } from "@/lib/local-store";
import { canSpeak, speak, stopSpeaking } from "@/lib/speech";
import { useClientValue } from "@/lib/use-client";
import { LANGS, type Lang } from "@/lib/lang";
import { useHasVoice, useT } from "@/lib/lang-store";
import type { TKey } from "@/lib/i18n";
import { BuildingMap, mapPins, type Pin } from "./building-map";
import { MessageCustomer } from "./message-customer";
import { MotoLots } from "./moto-lots";
import { Navigate } from "./navigate";
import { RideMode } from "./ride-mode";
import {
  BackPill,
  FIELD_ICON,
  Panel,
  SampleBadge,
  ScoreRing,
  SectionTitle,
  SourceBadge,
  TONE_BG,
  TONE_TEXT,
  ToneDot,
  Verdict,
  typeLabel,
} from "./ui";
import { IconArrow, IconCamera, IconCheck, IconChevronDown, IconMic, IconPlay, IconStop, IconX } from "./icons";

export function BuildingView({ building }: { building: BuildingWithClaims }) {
  const store = useLocalStore();
  // Current rules after the trust merge, including this phone's own tips and votes
  const rules = useMemo(
    () => currentRules(withLocal(building.claims, store, building.id)),
    [building, store],
  );
  const score = useMemo(() => deliveryScore(rules), [rules]);
  const { lang, t } = useT(); // app language (header picker): screen text and the briefing
  const pins = useMemo(() => mapPins(building, rules, t), [building, rules, t]);
  // Where ride mode counts as "arrived": the building and any rule with a spot (rider parking, gate...)
  const rideTargets = useMemo(
    () => [building.location, ...rules.map((r) => r.value.location)].filter((p): p is LatLng => !!p),
    [building.location, rules],
  );
  const message = useMemo(() => customerMessage(building.name, rules), [building.name, rules]);
  const v = verdict(rules);
  const template = templateBriefing(building.name, rules);
  const ai = useAiBriefing(building.name, rules, lang);
  const aiBriefing = ai.text;
  const briefing = aiBriefing ?? template;
  // The template is English, so it's read in English even when another language is picked
  const briefingLang: Lang = aiBriefing ? lang : "en";
  const voiceOk = useHasVoice(briefingLang);
  // Which briefing text is being read out. Comparing it with the current text means a language
  // change (new text) shows "Play" again by itself; the header picker also stops the voice.
  const [speakingText, setSpeakingText] = useState<string | null>(null);
  const speaking = speakingText === briefing;
  const setSpeaking = (on: boolean) => setSpeakingText(on ? briefing : null);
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
      <BackPill href="/">{t("All buildings")}</BackPill>

      {/* Header card: who, the score ring, the verdict, and the spoken briefing (Mission + Treat design) */}
      <section className="flex flex-col gap-4 rounded-[30px] bg-panel p-[18px]">
          <div className="flex items-center gap-3.5">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted">
                {[t(typeLabel(building.building_type)), building.area, building.postal_code].filter(Boolean).join(" · ")}
              </p>
              <h1 className="mt-1 font-display text-[2.4rem] font-semibold uppercase leading-[0.95]">{building.name}</h1>
              {building.sample && (
                <span className="mt-2 inline-block">
                  <SampleBadge />
                </span>
              )}
            </div>
            <ScoreRing score={score} />
          </div>

          <ScoreBar score={score} />

          {/* One-line verdict, coloured by the worst rule */}
          <p className="rounded-[20px] bg-bg px-3.5 py-3 text-[15px] leading-snug">
            <Verdict verdict={v} />
          </p>

          {/* Spoken briefing */}
          <button
            type="button"
            onClick={toggleBriefing}
            disabled={!speechOk}
            className="flex h-14 items-center justify-center gap-3 rounded-full bg-accent text-sm font-bold uppercase tracking-[0.2em] text-accent-ink active:opacity-90 disabled:opacity-50"
          >
            {/* Black circle with the orange play/stop symbol */}
            <span aria-hidden className="grid h-7 w-7 place-items-center rounded-full bg-bg text-accent">
              {speaking ? <IconStop className="h-3 w-3" /> : <IconPlay className="h-[11px] w-[11px]" />}
            </span>
            {speaking ? t("Stop") : t("Play briefing")}
          </button>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent-soft">
              {aiBriefing ? `${t("AI briefing")} · ${LANGS[lang].name}` : t("Briefing")}
            </p>
            <p className="mt-1 text-[17px] leading-normal text-ink/90" aria-live="polite">
              {briefing}
            </p>
          </div>
          {/* Picked Malay/Mandarin but only the English template is available (the rules are stored in English) */}
          {lang !== "en" && !aiBriefing && (
            <p className="text-sm text-warn">
              {ai.settled
                ? t("The briefing in this language needs the AI, which isn't available right now. Showing English.")
                : t("Writing the briefing in this language…")}
            </p>
          )}
          {speechOk && !voiceOk && (
            <p className="text-sm text-warn">{t("This phone has no {lang} voice. It may read with another voice; the text above is correct.", { lang: LANGS[briefingLang].name })}</p>
          )}
          {!speechOk && <p className="text-sm text-bad">{t("This browser can't speak. Read the text above.")}</p>}
          <RideMode briefing={briefing} lang={briefingLang} targets={rideTargets} onSpeaking={setSpeaking} />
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
                {p.kind === "building" ? t("Building") : p.label}
              </span>
            ))}
          </p>
        )}
        <Navigate building={building} rules={rules} />
      </Panel>

      {/* Live open motorcycle lots at nearby HDB carparks */}
      {building.location && (
        <Panel>
          <MotoLots at={building.location} />
        </Panel>
      )}

      {/* Rules */}
      <div className="flex items-baseline justify-between pt-1">
        <SectionTitle>{t("Rules")}</SectionTitle>
        <span className="text-xs text-muted">{t("Source · last seen · confidence")}</span>
      </div>
      <ul className="flex flex-col gap-3">
        {rules.map((r) => (
          <RuleCard key={r.id} rule={r} myVote={store.votes[r.id]} />
        ))}
        {!rules.length && (
          <li className="rounded-[26px] border border-dashed border-line p-4 text-muted">
            {t("Nothing known yet. Be the first: add a tip after your drop-off.")}
          </li>
        )}
      </ul>

      {added > 0 && (
        <button
          type="button"
          onClick={() =>
            // With the shared database: this phone's votes are removed there too; shared rules stay
            confirm(t("Remove the rules and votes added on this phone? Rules already shared with other riders stay.")) &&
            resetLocal()
          }
          className="self-start text-sm text-muted underline"
        >
          {t("Reset demo changes on this phone")}
        </button>
      )}

      {/* Sticky bottom bar. "Add a tip" is the main action: most buildings post no rules,
          so riders' voice tips are the main source. "Sign" is secondary (signs are rare). */}
      {/* z-40: stays above the map and cards while scrolling (same layer as the header) */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto flex max-w-md gap-2.5 px-4 py-3">
          <Link
            href={`/b/${building.id}/snap`}
            aria-label={t("Snap a sign")}
            className="flex h-14 w-24 shrink-0 items-center justify-center gap-1.5 rounded-full bg-panel text-xs font-bold uppercase tracking-[0.16em] active:bg-line"
          >
            <IconCamera className="h-4 w-4" />
            {t("Sign")}
          </Link>
          <Link
            href={`/b/${building.id}/tip`}
            className="flex h-14 flex-1 items-center justify-center gap-2.5 rounded-full bg-accent px-4 text-accent-ink active:opacity-90"
          >
            <IconMic className="h-[18px] w-[18px]" strokeWidth={2.2} />
            <span className="flex flex-col items-start leading-tight">
              <span className="text-sm font-bold uppercase tracking-[0.18em]">{t("Add a tip")}</span>
              {/* #262626 on orange: dark enough to pass contrast at this small size */}
              <span className="text-xs font-medium text-[#262626]">{t("After drop-off · 5 seconds")}</span>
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
  parking: "bg-ink",
  gate: "bg-sky-500",
  drop: "bg-green-600",
};

// Delivery-Friendly Score details: band pill + "5 of 6 checks known", tap to open the checklist.
// The number itself is in the ScoreRing next to the building name.
function ScoreBar({ score }: { score: DeliveryScore }) {
  const { t } = useT();
  const knownText = t("{known} of {total} checks known", { known: score.known, total: score.total });
  return (
    <details className="group">
      {/* One row, never wraps: the grey text shrinks onto two lines instead, so the chevron stays on the right */}
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2">
        {score.band ? (
          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-bg px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em]">
            <ToneDot tone={score.band} />
            <span className={TONE_TEXT[score.band]}>{t(BAND_LABEL[score.band])}</span>
          </span>
        ) : (
          <span className="shrink-0 rounded-full bg-bg px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-muted">{t("No score yet")}</span>
        )}
        <span className="min-w-0 flex-1 text-sm leading-tight text-muted">
          {score.score != null ? knownText : t("Not enough rider reports yet")}
        </span>
        <IconChevronDown className="h-5 w-5 text-muted transition-transform group-open:rotate-180" />
      </summary>
      {/* Our delivery checklist (lib/score.ts) */}
      <ul className="mt-2 flex flex-col gap-2 rounded-[20px] bg-bg p-3.5 text-sm">
        <li className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{t("Delivery-Friendly Score")}</li>
        {score.score != null && (
          <li className="h-1.5 overflow-hidden rounded-full bg-line">
            <span className={`block h-full rounded-full ${TONE_BG[score.band!]}`} style={{ width: `${score.score}%` }} />
          </li>
        )}
        {score.items.map((i) => (
          <li key={i.key} className="flex items-center gap-2">
            {i.tone ? <ToneDot tone={i.tone} /> : <span aria-hidden className="h-2 w-2 rounded-full border border-muted" />}
            <span className={i.tone ? "" : "text-muted"}>{t(i.label)}</span>
            {!i.tone && <span className="ml-auto text-xs text-muted">{t("no report")}</span>}
          </li>
        ))}
        <li className="pt-1 text-xs text-muted">
          {t("Based on rider reports")} · {knownText}
        </li>
        <li>
          <Link href="/scores" className="flex h-11 items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em] text-accent-soft">
            {t("See all buildings ranked")} <IconArrow className="h-4 w-4" />
          </Link>
        </li>
      </ul>
    </details>
  );
}

const CONF_TEXT: Record<CurrentRule["confidenceLevel"], TKey> = {
  high: "High confidence",
  medium: "Medium confidence",
  low: "Unconfirmed",
};

/** Same words, ignoring case, spaces and full stops: then "Rider said" would only repeat the rule. */
const sameWords = (a: string, b: string) => a.toLowerCase().replace(/[\s.]+/g, "") === b.toLowerCase().replace(/[\s.]+/g, "");

// One rule: icon + field name, the rule text in its tone colour, what it was before, source/date/confidence, votes.
// The rule text is shown as riders wrote it (not translated); everything around it is in the app language.
function RuleCard({ rule: r, myVote }: { rule: CurrentRule; myVote?: 1 | -1 }) {
  const { lang, t } = useT();
  const tone = r.value.tone ?? "warn";
  const Icon = FIELD_ICON[r.field];
  const evidence = r.value.evidence && !sameWords(r.value.evidence, r.value.text) ? r.value.evidence : null;
  return (
    <li className="rounded-[26px] bg-panel p-4">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
        {/* Round black tile; the icon takes the rule's tone colour (green / amber / red) */}
        <span aria-hidden className={`grid h-9 w-9 place-items-center rounded-full bg-bg ${TONE_TEXT[tone]}`}>
          <Icon className="h-[18px] w-[18px]" />
        </span>
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">{t(FIELD_LABEL[r.field])}</span>
        {r.status === "disputed" && (
          <span className="rounded-full bg-bad/15 px-2 py-0.5 text-xs font-medium text-bad">{t("Disputed")}</span>
        )}
        {r.changedFrom && (
          <span className="rounded-full bg-accent/20 px-2 py-0.5 text-xs font-medium text-accent-soft">{t("Changed")}</span>
        )}
        {/* Evidence older than 6 months (lib/trust.ts STALE_DAYS) */}
        {r.stale && (
          <span className="rounded-full bg-warn/15 px-2 py-0.5 text-xs font-medium text-warn">{t("May be outdated")}</span>
        )}
      </div>
      <p className="mt-2.5 text-[17px] font-medium leading-snug">
        {r.value.text}
        {r.value.time_condition && <span className="text-muted"> ({r.value.time_condition})</span>}
      </p>
      {r.changedFrom && (
        <p className="mt-1 text-sm text-muted line-through decoration-muted/50">
          {t("Before {date}", { date: shortDate(r.changedFrom.observed_at, lang) })}: {r.changedFrom.value.text}
        </p>
      )}
      {/* The evidence behind the rule, saved when it was added: the sign's words or the rider's own words.
          Hidden when it's the same as the rule text (a typed tip saved as written). */}
      {evidence && (
        <p className="mt-1.5 line-clamp-2 text-sm text-muted">
          {r.source_type === "sign_photo" ? t("Sign says") : t("Rider said")}:{" "}
          <q className="italic text-ink/80">{evidence}</q>
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
        <SourceBadge source={r.source_type} />
        <span className={r.stale ? "text-warn" : ""}>{t("seen {date}", { date: shortDate(r.observed_at, lang) })}</span>
        <span aria-hidden>·</span>
        <span className={r.confidenceLevel === "low" ? "text-bad" : ""}>{t(CONF_TEXT[r.confidenceLevel])}</span>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <VoteButton active={myVote === 1} onClick={() => vote(r.id, 1)} label={`${t("Still true")} · ${r.confirmations}`} />
        <VoteButton active={myVote === -1} onClick={() => vote(r.id, -1)} label={`${t("Wrong")} · ${r.disputes}`} bad />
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
      className={`flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full border px-3 text-sm font-semibold ${
        active ? on : "border-transparent bg-bg text-muted"
      }`}
    >
      {bad ? <IconX className="h-4 w-4" /> : <IconCheck className="h-4 w-4" />} {label}
    </button>
  );
}

// ---- AI briefing: short spoken summary written by Gemini, template as fallback ----

const briefingCache = new Map<string, string | null>();

// Returns the AI text (or null) and `settled`: false while a request for these rules + language is still running.
function useAiBriefing(name: string, rules: CurrentRule[], lang: Lang): { text: string | null; settled: boolean } {
  // Only what the rules SAY goes in, so every rider viewing the same rules shares one AI call (the
  // server's CDN caches by this exact request). Vote counts and "last seen" would make a new call per
  // vote; a changed rule keeps its change date, which only moves when the rule itself changes.
  const key = JSON.stringify({
    name,
    lang,
    rules: rules.map((r) => ({
      field: r.field,
      value: r.value.text,
      time_condition: r.value.time_condition ?? undefined,
      source: r.source_type,
      confidence: r.confidenceLevel,
      status: r.status,
      changed_from: r.changedFrom?.value.text,
      changed_on: r.changedFrom ? shortDate(r.observed_at) : undefined,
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
        // GET, so Vercel's CDN can answer repeat requests without calling Gemini again
        const res = await fetch(`/api/briefing?q=${encodeURIComponent(key)}`, { signal: ctrl.signal });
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
