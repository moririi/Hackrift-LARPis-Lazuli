"use client";

import { useSyncExternalStore } from "react";
import type { Claim } from "./types";

// Rules and votes added on this phone, kept in localStorage so the demo works before Supabase is ready.
// When the database is live, addClaims / vote should also POST to it (or be replaced by it).

type Store = { claims: Claim[]; votes: Record<string, 1 | -1> };

const KEY = "rider-copilot:local:v1";
const EMPTY: Store = { claims: [], votes: {} };
const listeners = new Set<() => void>();
let cache: Store | null = null;

function read(): Store {
  if (cache) return cache;
  try {
    cache = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    cache = EMPTY;
  }
  return cache!;
}

function write(next: Store) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* private mode / storage full: keep it in memory for this visit */
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export function useLocalStore(): Store {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function addClaims(claims: Claim[]) {
  const s = read();
  write({ ...s, claims: [...s.claims, ...claims] });
}

/** Tap the same vote again to undo it. */
export function vote(claimId: string, v: 1 | -1) {
  const s = read();
  const votes = { ...s.votes };
  if (votes[claimId] === v) delete votes[claimId];
  else votes[claimId] = v;
  write({ ...s, votes });
}

export function resetLocal() {
  write(EMPTY);
}

/** Base claims + this phone's additions and votes, for one building. */
export function withLocal(base: Claim[], store: Store, buildingId: string): Claim[] {
  return [...base, ...store.claims.filter((c) => c.building_id === buildingId)].map((c) => {
    const v = store.votes[c.id];
    if (!v) return c;
    return v === 1
      ? { ...c, confirmations: c.confirmations + 1 }
      : { ...c, disputes: c.disputes + 1 };
  });
}

export function todayIso() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Singapore" }); // YYYY-MM-DD
}
