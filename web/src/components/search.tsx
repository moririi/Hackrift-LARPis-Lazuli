"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { BuildingWithClaims } from "@/lib/types";
import { currentRules } from "@/lib/trust";
import { verdict } from "@/lib/briefing";
import { useLocalStore, withLocal } from "@/lib/local-store";
import { canListen, listenOnce } from "@/lib/speech";
import { useClientValue } from "@/lib/use-client";
import { SampleBadge, TONE_TEXT, ToneDot } from "./ui";

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

export function Search({ buildings }: { buildings: BuildingWithClaims[] }) {
  const [q, setQ] = useState("");
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const store = useLocalStore();
  const micSupported = useClientValue(canListen, false);

  const results = useMemo(() => {
    const n = norm(q);
    return buildings
      .filter((b) => !n || norm(`${b.name} ${b.area ?? ""} ${b.postal_code ?? ""}`).includes(n))
      .map((b) => ({ b, v: verdict(currentRules(withLocal(b.claims, store, b.id))) }));
  }, [q, buildings, store]);

  async function onMic() {
    setError(null);
    setListening(true);
    try {
      const text = await listenOnce();
      if (text) setQ(text.replace(/[.?!]$/, ""));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't hear that");
    } finally {
      setListening(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold leading-tight">Where are you delivering?</h1>
        <p className="mt-1 text-muted">Check a building before you accept the order.</p>
      </div>

      <div className="flex gap-2">
        <label className="sr-only" htmlFor="q">
          Building name or postal code
        </label>
        <input
          id="q"
          type="search"
          inputMode="search"
          autoComplete="off"
          placeholder="Condo name or postal code"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="h-14 min-w-0 flex-1 rounded-xl border border-line bg-panel px-4 text-lg placeholder:text-muted/70 focus:border-accent focus:outline-none"
        />
        {micSupported && (
          <button
            type="button"
            onClick={onMic}
            disabled={listening}
            aria-label={listening ? "Listening" : "Say the building name"}
            className={`grid h-14 w-14 shrink-0 place-items-center rounded-xl text-2xl ${
              listening ? "animate-pulse bg-bad text-white" : "bg-accent text-accent-ink"
            }`}
          >
            🎤
          </button>
        )}
      </div>
      {error && <p className="text-sm text-bad">Voice input: {error}</p>}

      <ul className="flex flex-col gap-3">
        {results.map(({ b, v }) => (
          <li key={b.id}>
            <Link
              href={`/b/${b.id}`}
              className="block rounded-2xl border border-line bg-panel p-4 active:bg-panel-2"
            >
              <div className="flex items-center gap-2">
                <span className="text-lg font-semibold">{b.name}</span>
                {b.sample && <SampleBadge />}
                <span className="ml-auto text-sm uppercase text-muted">{b.building_type}</span>
              </div>
              {b.area && <div className="text-sm text-muted">{b.area}</div>}
              <div className={`mt-2 flex items-start gap-2 text-sm ${TONE_TEXT[v.tone]}`}>
                <span className="mt-1.5">
                  <ToneDot tone={v.tone} />
                </span>
                <span className="line-clamp-2">{v.text}</span>
              </div>
            </Link>
          </li>
        ))}
        {!results.length && (
          <li className="rounded-2xl border border-dashed border-line p-4 text-muted">
            No building matches &ldquo;{q}&rdquo; yet.
          </li>
        )}
      </ul>
    </div>
  );
}
