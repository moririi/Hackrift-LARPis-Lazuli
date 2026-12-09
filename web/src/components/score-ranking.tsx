"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { BuildingWithClaims } from "@/lib/types";
import { currentRules } from "@/lib/trust";
import { BAND_LABEL, deliveryScore } from "@/lib/score";
import { useLocalStore, withLocal } from "@/lib/local-store";
import { useT } from "@/lib/lang-store";
import { BackPill, PageTitle, SampleBadge, ScoreBadge, TONE_BG, TONE_TEXT, TypeTile, typeLabel } from "./ui";

// Ranking list for /scores. Runs in the browser so this phone's own tips and votes count too,
// same as the home page.

export function ScoreRanking({ buildings }: { buildings: BuildingWithClaims[] }) {
  const store = useLocalStore();
  const { t } = useT();

  // Score every building, then sort: highest score first, buildings without a score last
  const ranked = useMemo(
    () =>
      buildings
        .map((b) => ({ b, score: deliveryScore(currentRules(withLocal(b.claims, store, b.id))) }))
        .sort((x, y) => (y.score.score ?? -1) - (x.score.score ?? -1)),
    [buildings, store],
  );
  const scored = ranked.filter((r) => r.score.score != null);
  const friendly = scored.filter((r) => r.score.band === "good").length;

  return (
    <div className="flex flex-col gap-4">
      <BackPill href="/">{t("Search")}</BackPill>

      {/* Heading + summary card */}
      <PageTitle eyebrow={t("Based on rider reports")}>
        {t("Delivery-Friendly")} <span className="text-accent">{t("scores")}</span>
      </PageTitle>
      <section className="rounded-[28px] bg-panel p-[18px]">
        <div>
          <p className="font-display text-6xl font-semibold leading-none text-accent">
            {friendly}
            <span className="text-3xl text-muted"> / {scored.length}</span>
          </p>
          <p className="mt-2 text-xs font-semibold uppercase tracking-[0.16em]">{t("Scored buildings are rider-friendly (70+)")}</p>
          <p className="mt-2 text-sm text-muted">
            {t("Each building is checked against our delivery checklist: rider parking, a 15-minute grace period, ride-in access, lift access, lockers or easy drop-off, and posted rules. Good = full marks, a hassle = half, a blocker = none. Checks with no report yet are left out.")}
          </p>
        </div>
      </section>

      {/* Ranked list */}
      <ol className="flex flex-col gap-3">
        {ranked.map(({ b, score }, i) => (
          <li key={b.id}>
            <Link href={`/b/${b.id}`} className="flex items-center gap-3 rounded-[26px] bg-panel py-3 pl-2 pr-3.5 active:bg-line">
              <span className="w-6 shrink-0 text-center font-display text-xl font-semibold text-muted">
                {score.score != null ? String(i + 1).padStart(2, "0") : "–"}
              </span>
              <TypeTile type={b.building_type} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2">
                  <span className="font-bold uppercase leading-tight tracking-[0.04em]">{b.name}</span>
                  {b.sample && <SampleBadge />}
                </div>
                <div className="text-xs uppercase tracking-[0.14em] text-muted">{[t(typeLabel(b.building_type)), b.area].filter(Boolean).join(" · ")}</div>
                {score.band ? (
                  <div className={`text-sm font-semibold ${TONE_TEXT[score.band]}`}>{t(BAND_LABEL[score.band])}</div>
                ) : (
                  <div className="text-sm text-muted">{t("Not enough reports yet")}</div>
                )}
                {/* One dot per checklist item: coloured = reported, hollow = no report yet */}
                <div className="mt-1.5 flex gap-1" aria-label={t("{known} of {total} checks reported", { known: score.known, total: score.total })}>
                  {score.items.map((it) => (
                    <span
                      key={it.key}
                      title={t(it.label)}
                      className={`h-1.5 flex-1 rounded-full ${it.tone ? TONE_BG[it.tone] : "bg-line"}`}
                    />
                  ))}
                </div>
              </div>
              <ScoreBadge score={score} />
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
