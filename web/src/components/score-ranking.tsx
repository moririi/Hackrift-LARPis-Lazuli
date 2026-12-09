"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { BuildingWithClaims } from "@/lib/types";
import { currentRules } from "@/lib/trust";
import { BAND_LABEL, deliveryScore } from "@/lib/score";
import { useLocalStore, withLocal } from "@/lib/local-store";
import { SampleBadge, ScoreBadge, TONE_BG, TONE_TEXT, TypeTile, typeLabel } from "./ui";

// Ranking list for /scores. Runs in the browser so this phone's own tips and votes count too,
// same as the home page.

export function ScoreRanking({ buildings }: { buildings: BuildingWithClaims[] }) {
  const store = useLocalStore();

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
      <Link
        href="/"
        className="flex h-10 items-center gap-1 self-start rounded-full border border-line bg-panel pl-3 pr-4 text-sm font-medium text-muted active:bg-panel-2"
      >
        <span aria-hidden>←</span> Search
      </Link>

      {/* Heading + summary card */}
      <div>
        <p className="text-sm font-medium text-accent-soft">Based on rider reports</p>
        <h1 className="text-[1.7rem] font-bold leading-tight">Delivery-Friendly Scores</h1>
      </div>
      <section className="rounded-3xl bg-gradient-to-br from-accent/70 via-accent-2/40 to-transparent p-[1.5px]">
        <div className="rounded-[calc(1.5rem-1.5px)] bg-panel p-4">
          <p className="text-4xl font-bold leading-none">
            {friendly}
            <span className="text-2xl text-muted"> / {scored.length}</span>
          </p>
          <p className="mt-1 font-medium">scored buildings are rider-friendly (70+)</p>
          <p className="mt-2 text-sm text-muted">
            Each building is checked against the LTA/URA delivery guide: rider parking, a 15-minute grace period,
            ride-in access, lift access, lockers or easy drop-off, and posted rules. Good = full marks, a hassle = half,
            a blocker = none. Checks with no report yet are left out.
          </p>
        </div>
      </section>

      {/* Ranked list */}
      <ol className="flex flex-col gap-3">
        {ranked.map(({ b, score }, i) => (
          <li key={b.id}>
            <Link href={`/b/${b.id}`} className="flex items-center gap-3 rounded-3xl border border-line bg-panel p-3 active:bg-panel-2">
              <span className="w-6 shrink-0 text-center text-lg font-bold text-muted">{score.score != null ? i + 1 : "–"}</span>
              <TypeTile type={b.building_type} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2">
                  <span className="text-lg font-semibold leading-tight">{b.name}</span>
                  {b.sample && <SampleBadge />}
                </div>
                <div className="text-sm text-muted">{[typeLabel(b.building_type), b.area].filter(Boolean).join(" · ")}</div>
                {score.band ? (
                  <div className={`text-sm font-medium ${TONE_TEXT[score.band]}`}>{BAND_LABEL[score.band]}</div>
                ) : (
                  <div className="text-sm text-muted">Not enough reports yet</div>
                )}
                {/* One dot per checklist item: coloured = reported, hollow = no report yet */}
                <div className="mt-1.5 flex gap-1" aria-label={`${score.known} of ${score.total} checks reported`}>
                  {score.items.map((it) => (
                    <span
                      key={it.key}
                      title={it.label}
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
