"use client";

import { useSyncExternalStore } from "react";
import { getSupabase, isUuid, RIDER_COOKIE } from "./supabase";
import type { Claim } from "./types";

// Rules and votes added on this phone.
//
// 1. They are saved in localStorage first, so the screen changes the instant the rider taps.
// 2. If Supabase keys are set, they are then sent to the shared database so other riders see them,
//    and the page reloads its server data (see components/sync-refresh.tsx).
// Without keys, step 2 is skipped and everything stays on this phone (the original demo mode).

type Store = {
  claims: Claim[]; // rules this phone added
  votes: Record<string, 1 | -1>; // this phone's vote per claim id: 1 = "Still true", -1 = "Wrong"
};

const KEY = "rider-copilot:local:v1";
const RIDER_KEY = "rider-copilot:rider-id";
const EMPTY: Store = { claims: [], votes: {} };
const listeners = new Set<() => void>();
let cache: Store | null = null;

// ---------------------------------------------------------------
// localStorage read / write + React subscription (unchanged from the local-only version)
// ---------------------------------------------------------------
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
  // Another tab on the same phone changed the store: re-read it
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

/** React hook: this phone's added rules and votes. Re-renders when they change. */
export function useLocalStore(): Store {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

// ---------------------------------------------------------------
// Anonymous rider id (no logins)
// A random UUID per phone, kept in localStorage AND a cookie.
// The database uses it for claims.created_by and votes.rider_id.
// The cookie lets the server (data.ts) find this rider's own votes so they aren't counted twice.
// ---------------------------------------------------------------
export function getRiderId(): string {
  const fromCookie = document.cookie.match(new RegExp(`(?:^|; )${RIDER_COOKIE}=([^;]+)`))?.[1];
  let id: string | null = null;
  try {
    id = localStorage.getItem(RIDER_KEY);
  } catch {
    /* storage blocked */
  }
  id = id && isUuid(id) ? id : fromCookie && isUuid(fromCookie) ? fromCookie : crypto.randomUUID();
  try {
    localStorage.setItem(RIDER_KEY, id);
  } catch {
    /* storage blocked: the cookie still keeps it */
  }
  // Refresh the cookie every time so it lasts a year from the last use
  document.cookie = `${RIDER_COOKIE}=${id}; path=/; max-age=31536000; samesite=lax`;
  return id;
}

// ---------------------------------------------------------------
// Sending changes to Supabase
// Writes go through one queue, one at a time, so a claim is always saved before votes on it,
// and fast "Still true" / "Wrong" taps reach the database in the order they were made.
// ---------------------------------------------------------------
type SyncEvent = { ok: true } | { ok: false; message: string };
const syncListeners = new Set<(e: SyncEvent) => void>();
let queue: Promise<void> = Promise.resolve();

/** Run after each database write finishes. Used by <SyncRefresh /> to reload server data. */
export function onSynced(l: (e: SyncEvent) => void) {
  syncListeners.add(l);
  return () => {
    syncListeners.delete(l);
  };
}

function enqueue(task: () => Promise<{ error: { message: string } | null } | void>) {
  queue = queue
    .then(task)
    .then((res) => {
      if (res && res.error) throw new Error(res.error.message);
      syncListeners.forEach((l) => l({ ok: true }));
    })
    .catch((e: unknown) => {
      console.error("Couldn't save to the database:", e);
      const message = e instanceof Error ? e.message : String(e);
      syncListeners.forEach((l) => l({ ok: false, message }));
    });
}

// ---------------------------------------------------------------
// Actions the UI calls
// ---------------------------------------------------------------

/**
 * Save rules the rider confirmed (from confirm-claims.tsx).
 * The rider who saves a rule also confirms it, so we record a "Still true" vote from them.
 */
export function addClaims(claims: Claim[]) {
  const s = read();
  // Counts start at 0: this rider's +1 comes from the vote below (so they can also undo it)
  const fresh = claims.map((c) => ({ ...c, confirmations: 0, disputes: 0 }));
  const votes = { ...s.votes };
  for (const c of fresh) votes[c.id] = 1;
  write({ claims: [...s.claims, ...fresh], votes });

  const db = getSupabase();
  const toSend = fresh.filter((c) => isUuid(c.building_id)); // sample buildings aren't in the database
  if (!db || !toSend.length) return;

  const riderId = getRiderId();
  enqueue(async () => {
    // 1. The rules themselves (vote counts are worked out by the claim_scores view, so not sent)
    const saved = await db.from("claims").insert(
      toSend.map((c) => ({
        id: c.id,
        building_id: c.building_id,
        field: c.field,
        value: c.value,
        source_tier: c.source_tier,
        source_type: c.source_type,
        source_ref: c.source_ref ?? null,
        observed_at: c.observed_at,
        confidence: c.confidence,
        status: c.status,
        created_by: riderId,
      })),
    );
    if (saved.error) return saved;
    // 2. This rider's "Still true" vote on each one
    return db.from("votes").insert(toSend.map((c) => ({ claim_id: c.id, rider_id: riderId, vote: 1 })));
  });
}

/** "Still true" (1) or "Wrong" (-1). Tap the same vote again to undo it. */
export function vote(claimId: string, v: 1 | -1) {
  const s = read();
  const votes = { ...s.votes };
  const undo = votes[claimId] === v;
  if (undo) delete votes[claimId];
  else votes[claimId] = v;
  write({ ...s, votes });

  const db = getSupabase();
  if (!db || !isUuid(claimId)) return; // sample claims ("sample-3") stay on this phone
  const riderId = getRiderId();
  enqueue(async () =>
    undo
      ? db.from("votes").delete().eq("claim_id", claimId).eq("rider_id", riderId)
      : // New vote or switched vote: insert, or update the existing (claim_id, rider_id) row
        db.from("votes").upsert({ claim_id: claimId, rider_id: riderId, vote: v }, { onConflict: "claim_id,rider_id" }),
  );
}

/**
 * "Reset demo changes on this phone": clears this phone's rules and votes.
 * With a database, this rider's votes are deleted there too so the counts match on every phone.
 * Rules already shared stay in the database (clean those with supabase/reset_demo.sql).
 */
export function resetLocal() {
  write(EMPTY);
  const db = getSupabase();
  if (!db) return;
  const riderId = getRiderId();
  enqueue(async () => db.from("votes").delete().eq("rider_id", riderId));
}

/**
 * Server claims + this phone's additions and votes, for one building.
 * - A rule this phone added that the server already returned is skipped (no duplicates after a reload).
 * - This phone's vote is added to the counts. The server left it out (see data.ts), so it's never counted twice.
 */
export function withLocal(base: Claim[], store: Store, buildingId: string): Claim[] {
  const onServer = new Set(base.map((c) => c.id));
  const mine = store.claims.filter((c) => c.building_id === buildingId && !onServer.has(c.id));
  return [...base, ...mine].map((c) => {
    const v = store.votes[c.id];
    if (!v) return c;
    return v === 1
      ? { ...c, confirmations: c.confirmations + 1 }
      : { ...c, disputes: c.disputes + 1 };
  });
}

/** Today's date in Singapore as YYYY-MM-DD. */
export function todayIso() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Singapore" }); // YYYY-MM-DD
}
