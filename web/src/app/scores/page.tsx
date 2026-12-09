import { Suspense } from "react";
import type { Metadata } from "next";
import { getBuildings } from "@/lib/data";
import { ScoreRanking } from "@/components/score-ranking";
import { T } from "@/components/t";

// /scores: every building ranked by Delivery-Friendly Score.
// For riders (pick easy orders), condo managers (a public reason to improve) and agencies
// (which buildings are easy or hard to deliver to).

export const metadata: Metadata = { title: "Delivery-Friendly Scores · Rider Copilot" };

export default function ScoresPage() {
  return (
    <Suspense fallback={<p className="text-muted"><T k="Loading scores…" /></p>}>
      <Scores />
    </Suspense>
  );
}

async function Scores() {
  const buildings = await getBuildings();
  return <ScoreRanking buildings={buildings} />;
}
