import type { ReactNode } from "react";
import type { BuildingType, Field, SourceType, Tone } from "@/lib/types";
import { SOURCE_LABEL } from "@/lib/trust";
import type { DeliveryScore } from "@/lib/score";

// Small shared building blocks used across pages.

/** Text colour per tone (good / hassle / blocker). */
export const TONE_TEXT: Record<Tone, string> = {
  good: "text-good",
  warn: "text-warn",
  bad: "text-bad",
};

/** Left border colour per tone, for rule cards. */
export const TONE_BORDER: Record<Tone, string> = {
  good: "border-l-good",
  warn: "border-l-warn",
  bad: "border-l-bad",
};

/** Solid background per tone (dots, progress bars). */
export const TONE_BG: Record<Tone, string> = {
  good: "bg-good",
  warn: "bg-warn",
  bad: "bg-bad",
};

/** Small coloured dot in front of a verdict line. */
export function ToneDot({ tone = "warn" }: { tone?: Tone }) {
  return <span aria-hidden className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${TONE_BG[tone]}`} />;
}

// Where a rule came from. Violet is the app accent, so rider tips use pink to stay distinct.
const SOURCE_STYLE: Record<SourceType, string> = {
  official: "bg-good/15 text-good",
  sign_photo: "bg-sky-400/15 text-sky-300",
  rider_tip: "bg-fuchsia-400/15 text-fuchsia-300",
  inferred: "bg-white/10 text-muted",
};

export function SourceBadge({ source }: { source: SourceType }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${SOURCE_STYLE[source]}`}>
      {SOURCE_LABEL[source]}
    </span>
  );
}

/** "Sample" label on made-up demo buildings, so they're never passed off as real. */
export function SampleBadge() {
  return (
    <span
      title="Made-up demo building"
      className="rounded-full border border-dashed border-muted/60 px-2 py-0.5 text-xs text-muted"
    >
      Sample
    </span>
  );
}

/** Rounded card. */
export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-3xl border border-line bg-panel p-4 ${className}`}>{children}</section>;
}

export function MockNotice({ what }: { what: string }) {
  return (
    <p className="rounded-lg border border-dashed border-warn/50 bg-warn/10 px-3 py-2 text-sm text-warn">
      Mock AI result. {what} The AI teammate replaces the mock in the API route with Gemini.
    </p>
  );
}

// ---------------------------------------------------------------
// Building type tile: stands in for the food photos in delivery apps (we have no building photos)
// ---------------------------------------------------------------
const TYPE_ICON: Record<BuildingType, { icon: string; label: string; tint: string }> = {
  condo: { icon: "🏙️", label: "Condo", tint: "from-violet-500/30 to-fuchsia-500/20" },
  hdb: { icon: "🏢", label: "HDB", tint: "from-sky-500/30 to-violet-500/20" },
  office: { icon: "🏬", label: "Office", tint: "from-emerald-500/25 to-sky-500/20" },
  mall: { icon: "🛍️", label: "Mall", tint: "from-fuchsia-500/30 to-rose-500/20" },
  other: { icon: "📍", label: "Building", tint: "from-white/10 to-white/5" },
};

export function typeLabel(t: BuildingType) {
  return TYPE_ICON[t].label;
}

export function TypeTile({ type, size = "md" }: { type: BuildingType; size?: "md" | "lg" }) {
  const t = TYPE_ICON[type];
  const box = size === "lg" ? "h-16 w-16 text-4xl rounded-2xl" : "h-14 w-14 text-3xl rounded-2xl";
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center bg-gradient-to-br ${t.tint} ${box}`}>
      {t.icon}
    </span>
  );
}

// ---------------------------------------------------------------
// Delivery-Friendly Score badge (number in a ring coloured by band)
// ---------------------------------------------------------------
const BAND_RING: Record<Tone, string> = {
  good: "border-good text-good",
  warn: "border-warn text-warn",
  bad: "border-bad text-bad",
};

export function ScoreBadge({ score }: { score: DeliveryScore }) {
  if (score.score == null) {
    return (
      <span
        title="Not enough rider reports for a Delivery-Friendly Score yet"
        className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 border-dashed border-line text-xs text-muted"
      >
        ?
      </span>
    );
  }
  return (
    <span
      title={`Delivery-Friendly Score ${score.score} of 100, based on rider reports`}
      className={`grid h-12 w-12 shrink-0 place-items-center rounded-full border-[3px] bg-panel-2 text-base font-bold ${BAND_RING[score.band!]}`}
    >
      {score.score}
    </span>
  );
}

// ---------------------------------------------------------------
// Icon per rule field, shown on the rule cards
// ---------------------------------------------------------------
export const FIELD_ICON: Record<Field, string> = {
  parking: "🅿️",
  ride_in: "🛵",
  gate: "🚪",
  access_steps: "📝",
  drop_off: "📦",
  guardhouse_accepts: "🛡️",
  lockers: "🔐",
  lift_access: "🛗",
  lift_lobby: "🏢",
  grace_period: "⏱️",
  note: "💬",
};

/** Rounded filter chip (home page). */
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
      className={`h-10 shrink-0 rounded-full border px-4 text-sm font-semibold transition-colors ${
        active ? "border-accent bg-accent text-accent-ink" : "border-line bg-panel text-ink active:bg-panel-2"
      }`}
    >
      {children}
    </button>
  );
}
