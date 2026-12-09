import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Shared Supabase connection, used by the server (data.ts reads) and the browser (local-store.ts writes).
// Only the PUBLIC anon key lives here. Never import SUPABASE_SERVICE_ROLE_KEY into this file:
// it is bundled into the browser.
//
// No keys set? getSupabase() returns null and the app falls back to sample data + localStorage,
// so it still runs for anyone who clones the repo without keys.

// Written out in full (not process.env[name]) so Next.js can bake the values into the browser bundle.
// .trim() guards against a stray space or newline pasted into Vercel / .env.local.
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

/** Name of the cookie that carries this phone's anonymous rider id (read on the server, see data.ts). */
export const RIDER_COOKIE = "rc_rider";

/** true when both Supabase keys are set. */
export function hasSupabase(): boolean {
  return Boolean(URL && ANON_KEY);
}

let client: SupabaseClient | null = null;

/** The Supabase client, created once and reused. null when the keys are missing. */
export function getSupabase(): SupabaseClient | null {
  if (!hasSupabase()) return null;
  client ??= createClient(URL!, ANON_KEY!, {
    // No rider logins: don't try to store or refresh a login session.
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

/** Database ids are UUIDs. Sample-data ids ("parc-meridian", "sample-3") are not, so they never get sent. */
export function isUuid(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}
