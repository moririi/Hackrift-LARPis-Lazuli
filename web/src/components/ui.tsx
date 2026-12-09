"use client";

import type { ComponentType, ReactNode } from "react";
import Link from "next/link";
import type { BuildingType, Field, SourceType, Tone } from "@/lib/types";
import { SOURCE_LABEL } from "@/lib/trust";
import type { DeliveryScore } from "@/lib/score";
import type { VerdictLine } from "@/lib/briefing";
import type { TKey } from "@/lib/i18n";
import { useT } from "@/lib/lang-store";
import {
  IconBack,
  IconBag,
  IconBlock,
  IconBox,
  IconChat,
  IconClock,
  IconCondo,
  IconGate,
  IconLift,
  IconLock,
  IconOffice,
  IconParking,
  IconPin,
  IconScooter,
  IconShield,
  IconSteps,
} from "./icons";

// Small shared building blocks used across pages. Client components, so they can show text
// in the language picked in the header (useT).

/** Text colour per tone (good / hassle / blocker). */
export const TONE_TEXT: Record<Tone, string> = {
  good: "text-good",
  warn: "text-warn",
  bad: "text-bad",
};

/** Solid background per tone (dots, progress bars). */
export const TONE_BG: Record<Tone, string> = {
  good: "bg-good",
  warn: "bg-warn",
  bad: "bg-bad",
};

/** Small coloured dot in front of a verdict line or checklist item. */
export function ToneDot({ tone = "warn" }: { tone?: Tone }) {
  return <span aria-hidden className={`inline-block h-2 w-2 shrink-0 rounded-full ${TONE_BG[tone]}`} />;
}

/**
 * Verdict line, e.g. "SOME HASSLE · Park opposite Block A".
 * Used on: home list (/), building page (/b/[id]).
 * The lead ("SOME HASSLE") is in the tone colour and the app language; the rule texts stay light grey
 * so they're easy to read. With no rules, just the lead ("No info yet").
 */
export function Verdict({ verdict: v, clamp }: { verdict: VerdictLine; clamp?: boolean }) {
  const { t } = useT();
  return (
    <span className="flex items-start gap-2">
      <span className="mt-[0.45em]">
        <ToneDot tone={v.tone} />
      </span>
      <span className={clamp ? "line-clamp-2" : ""}>
        {v.details.length ? (
          <>
            <strong className={`font-bold uppercase tracking-wide ${TONE_TEXT[v.tone]}`}>{t(v.lead)} · </strong>
            <span className="text-ink/85">{v.details.join(" · ")}</span>
          </>
        ) : (
          <span className="text-ink/85">{t(v.lead)}</span>
        )}
      </span>
    </span>
  );
}

// Where a rule came from (rule cards on /b/[id]). Rider tips use the orange accent: they're the app's main source.
const SOURCE_STYLE: Record<SourceType, string> = {
  official: "bg-good/15 text-good",
  sign_photo: "bg-sky-400/15 text-sky-300",
  rider_tip: "bg-accent/15 text-accent-soft",
  inferred: "bg-white/10 text-muted",
};

export function SourceBadge({ source }: { source: SourceType }) {
  const { t } = useT();
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${SOURCE_STYLE[source]}`}>
      {t(SOURCE_LABEL[source])}
    </span>
  );
}

/** "Sample" label on made-up demo buildings, so they're never passed off as real. */
export function SampleBadge() {
  const { t } = useT();
  return (
    <span
      title={t("Made-up demo building")}
      className="rounded-full border border-dashed border-muted/60 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted"
    >
      {t("Sample")}
    </span>
  );
}

/** Rounded graphite card. Used on: building page (map, motorcycle lots). */
export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-[28px] bg-panel p-4 ${className}`}>{children}</section>;
}

/** Small uppercase section heading, e.g. "BUILDINGS", "RULES". Used on: every page. */
export function SectionTitle({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <h2 id={id} className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em]">
      {children}
    </h2>
  );
}

/**
 * Big condensed uppercase page title with a small grey line above it.
 * Used on: home (/), /scores, tip and sign pages, 404.
 */
export function PageTitle({ eyebrow, children }: { eyebrow?: ReactNode; children: ReactNode }) {
  return (
    <div>
      {eyebrow && <p className="text-xs font-medium uppercase tracking-[0.22em] text-muted">{eyebrow}</p>}
      <h1 className="mt-1.5 font-display text-[2.6rem] font-semibold uppercase leading-[0.96]">{children}</h1>
    </div>
  );
}

/** "< Search" pill at the top of inner pages. Used on: /scores, /b/[id], tip and sign pages. */
export function BackPill({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="flex h-11 max-w-full items-center gap-1.5 self-start rounded-full bg-panel pl-3 pr-5 text-xs font-semibold uppercase tracking-[0.18em] active:bg-line"
    >
      <IconBack className="h-4 w-4" strokeWidth={2.4} />
      <span className="truncate">{children}</span>
    </Link>
  );
}

/** Shown on the tip and sign pages when there's no AI key and the answer is a fixed example. */
export function MockNotice({ what }: { what: TKey }) {
  const { t } = useT();
  return (
    <p className="rounded-2xl border border-dashed border-warn/50 bg-warn/10 px-3 py-2 text-sm text-warn">
      {t("Mock AI result.")} {t(what)} {t("Add a Gemini key on the server for real AI answers.")}
    </p>
  );
}

// ---------------------------------------------------------------
// Building type tile: round black tile with an orange line icon (we have no building photos)
// Used on: home list (/), /scores, building page header (/b/[id])
// ---------------------------------------------------------------
const TYPE_ICON: Record<BuildingType, { Icon: ComponentType<{ className?: string }>; label: TKey }> = {
  condo: { Icon: IconCondo, label: "Condo" },
  hdb: { Icon: IconBlock, label: "HDB" },
  office: { Icon: IconOffice, label: "Office" },
  mall: { Icon: IconBag, label: "Mall" },
  other: { Icon: IconPin, label: "Building" },
};

/** "Condo", "HDB"... in English: show it with t(typeLabel(type)). */
export function typeLabel(type: BuildingType): TKey {
  return TYPE_ICON[type].label;
}

export function TypeTile({ type }: { type: BuildingType }) {
  const { Icon } = TYPE_ICON[type];
  return (
    <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-bg text-accent">
      <Icon className="h-[22px] w-[22px]" />
    </span>
  );
}

// ---------------------------------------------------------------
// Delivery-Friendly Score
// ScoreBadge: small black pill with the number in the band colour. Used on: home list (/), /scores.
// ScoreRing: big orange ring that fills up to the score. Used on: building page header (/b/[id]).
// ---------------------------------------------------------------
export function ScoreBadge({ score }: { score: DeliveryScore }) {
  const { t } = useT();
  if (score.score == null) {
    return (
      <span
        title={t("Not enough rider reports for a Delivery-Friendly Score yet")}
        className="grid h-10 min-w-12 shrink-0 place-items-center rounded-2xl border border-dashed border-line px-3 font-display text-xl text-muted"
      >
        ?
      </span>
    );
  }
  return (
    <span
      title={t("Delivery-Friendly Score {n} of 100, based on rider reports", { n: score.score })}
      className={`grid h-10 min-w-12 shrink-0 place-items-center rounded-2xl bg-bg px-3 font-display text-[1.4rem] font-semibold ${TONE_TEXT[score.band!]}`}
    >
      {score.score}
    </span>
  );
}

export function ScoreRing({ score, inside = "bg-panel" }: { score: DeliveryScore; inside?: string }) {
  const { t } = useT();
  const pct = score.score ?? 0;
  return (
    <span
      role="img"
      aria-label={
        score.score != null
          ? t("Delivery-Friendly Score {n} of 100", { n: score.score })
          : t("No Delivery-Friendly Score yet")
      }
      className="grid h-20 w-20 shrink-0 place-items-center rounded-full"
      // Orange part = the score, grey part = what's missing
      style={{ background: `conic-gradient(var(--color-accent) 0 ${pct}%, #2e2e2e ${pct}% 100%)` }}
    >
      <span className={`flex h-16 w-16 flex-col items-center justify-center rounded-full leading-none ${inside}`}>
        <span className="font-display text-[1.75rem] font-semibold">{score.score ?? "?"}</span>
        <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-muted">{t("Score")}</span>
      </span>
    </span>
  );
}

// ---------------------------------------------------------------
// Icon per rule field, shown on the rule cards (building page /b/[id])
// ---------------------------------------------------------------
export const FIELD_ICON: Record<Field, ComponentType<{ className?: string }>> = {
  parking: IconParking,
  ride_in: IconScooter,
  gate: IconGate,
  access_steps: IconSteps,
  drop_off: IconBox,
  guardhouse_accepts: IconShield,
  lockers: IconLock,
  lift_access: IconLift,
  lift_lobby: IconBlock,
  grace_period: IconClock,
  note: IconChat,
};

/** Pill filter chip. Used on: home page (/). Selected = white, others = graphite. */
export function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex h-11 shrink-0 items-center gap-1.5 rounded-full px-[18px] text-xs font-semibold uppercase tracking-[0.14em] transition-colors ${
        active ? "bg-ink text-bg" : "bg-panel text-ink active:bg-line"
      }`}
    >
      {children}
    </button>
  );
}
