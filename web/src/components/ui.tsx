import type { ReactNode } from "react";
import type { SourceType, Tone } from "@/lib/types";
import { SOURCE_LABEL } from "@/lib/trust";

export const TONE_TEXT: Record<Tone, string> = {
  good: "text-good",
  warn: "text-warn",
  bad: "text-bad",
};

export const TONE_BORDER: Record<Tone, string> = {
  good: "border-l-good",
  warn: "border-l-warn",
  bad: "border-l-bad",
};

export function ToneDot({ tone = "warn" }: { tone?: Tone }) {
  const bg = { good: "bg-good", warn: "bg-warn", bad: "bg-bad" }[tone];
  return <span aria-hidden className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${bg}`} />;
}

const SOURCE_STYLE: Record<SourceType, string> = {
  official: "bg-good/15 text-good",
  sign_photo: "bg-sky-400/15 text-sky-300",
  rider_tip: "bg-violet-400/15 text-violet-300",
  inferred: "bg-white/10 text-muted",
};

export function SourceBadge({ source }: { source: SourceType }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${SOURCE_STYLE[source]}`}>
      {SOURCE_LABEL[source]}
    </span>
  );
}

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

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-line bg-panel p-4 ${className}`}>{children}</section>;
}

export function MockNotice({ what }: { what: string }) {
  return (
    <p className="rounded-lg border border-dashed border-warn/50 bg-warn/10 px-3 py-2 text-sm text-warn">
      Mock AI result. {what} The AI teammate replaces the mock in the API route with Gemini.
    </p>
  );
}
