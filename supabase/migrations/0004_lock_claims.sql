-- Rider Copilot: 0004_lock_claims.sql
-- Stops the public (anon) key from forging trusted rules.
--
-- Before this, the "add claims" rule allowed ANY insert. The anon key ships inside the web app, so anyone
-- could add an "Official" (tier 1) rule dated in the future, and the trust merge would rank it above
-- every real rule forever.
--
-- After this, the anon key can only add what the app itself adds:
--   * rider tips  -> source_type 'rider_tip',  source_tier 3   (tip page, /b/[id]/tip)
--   * sign photos -> source_type 'sign_photo', source_tier 2   (snap-a-sign page, /b/[id]/snap)
--   * status 'active', dated "now" (up to 1 hour of phone clock error allowed), with the rider's
--     anonymous id (so supabase/reset_demo.sql can always find and remove app-added rules),
--     and a rule text and evidence of sensible length.
-- Official rules (tier 1) and default guesses (tier 4) can only be added from the SQL editor or with the
-- service key, never from a phone.
--
-- Run in the Supabase SQL editor AFTER 0001, 0002 and 0003. Safe to run more than once.
--
-- Not covered yet: votes. Without logins a rider id can't be proven, so the vote rules from 0002 stay open.
-- The real fix is Supabase anonymous sign-in, so each vote is tied to a session (auth.uid()).

drop policy if exists "add claims" on claims;
create policy "add claims" on claims
  for insert with check (
    (
      (source_type = 'rider_tip'  and source_tier = 3) or
      (source_type = 'sign_photo' and source_tier = 2)
    )
    and status = 'active'
    and observed_at between now() - interval '1 day' and now() + interval '1 hour'
    and created_by is not null
    and jsonb_typeof(value -> 'text') = 'string'
    and char_length(value ->> 'text') between 1 and 300
    and coalesce(char_length(value ->> 'evidence'), 0) <= 500
  );
