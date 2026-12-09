-- Rider Copilot: seed.sql
-- Demo data for the shared database. Run in the Supabase SQL editor AFTER both migrations.
-- Safe to run again: it first deletes the buildings it created before (seed_source = 'sample' / 'field'),
-- which also deletes their claims and votes (on delete cascade).
--
-- REMINDER: st_makepoint takes LONGITUDE first, then LATITUDE.
--
-- Part A = the 4 MADE-UP sample buildings (same as web/src/lib/sample-data.ts), marked sample = true
--          so the app shows a "Sample" badge. Never present these as real.
-- Part B = template for the REAL buildings the field team visited. Fill it in and un-comment it.

-- Start clean: remove anything this file added on an earlier run.
delete from buildings where seed_source in ('sample', 'field');

-- ---------------------------------------------------------------
-- Part A: sample buildings
-- Fixed ids so demo links stay the same every time the seed is re-run.
-- ---------------------------------------------------------------
insert into buildings (id, name, postal_code, area, building_type, location, seed_source, sample) values
  ('5a3e0000-0000-4000-8000-000000000001', 'Parc Meridian',        null, 'Clementi',    'condo',
     st_setsrid(st_makepoint(103.7644, 1.3149), 4326)::geography, 'sample', true),
  ('5a3e0000-0000-4000-8000-000000000002', 'The Coralis',          null, 'Dover',       'condo',
     st_setsrid(st_makepoint(103.7790, 1.3110), 4326)::geography, 'sample', true),
  ('5a3e0000-0000-4000-8000-000000000003', 'Blk 412 (sample HDB)', null, 'Clementi',    'hdb',
     st_setsrid(st_makepoint(103.7660, 1.3165), 4326)::geography, 'sample', true),
  ('5a3e0000-0000-4000-8000-000000000004', 'Vista Heights',        null, 'Buona Vista', 'condo',
     st_setsrid(st_makepoint(103.7900, 1.3075), 4326)::geography, 'sample', true);

-- Claims are listed in a temporary table first, with how many fake riders confirm (ups)
-- or dispute (downs) each one. Confirmations in the app come from the votes table,
-- so we create that many seed votes below.
drop table if exists seed_claims;
create temp table seed_claims (
  id          uuid default gen_random_uuid(),
  building_id uuid,
  field       text,
  value       jsonb,      -- {"text": ..., "tone": good|warn|bad, "location": {"lat", "lng"}}
  tier        smallint,   -- 1 official, 2 sign photo, 3 rider tip, 4 inferred default
  type        text,       -- official | sign_photo | rider_tip | inferred
  observed    timestamptz,-- when the evidence was seen (newer wins inside the same tier)
  confidence  numeric,
  ups         int,        -- seed "Still true" votes
  downs       int         -- seed "Wrong" votes
);

insert into seed_claims (building_id, field, value, tier, type, observed, confidence, ups, downs) values
  -- Parc Meridian (strict condo). Has an old vs new guardhouse rule to show the "Changed" tag.
  ('5a3e0000-0000-4000-8000-000000000001', 'parking',
     '{"text":"Park at the motorcycle lots outside Gate 2","tone":"warn","location":{"lat":1.3153,"lng":103.7638}}',
     2, 'sign_photo', '2026-11-28', 0.92, 4, 0),
  ('5a3e0000-0000-4000-8000-000000000001', 'ride_in',
     '{"text":"No riding in. Walk in from Gate 2","tone":"bad"}',
     2, 'sign_photo', '2026-11-28', 0.90, 3, 0),
  ('5a3e0000-0000-4000-8000-000000000001', 'guardhouse_accepts',
     '{"text":"Guardhouse won''t hold food. Go up to the door","tone":"bad"}',
     3, 'rider_tip', '2026-12-05', 0.80, 5, 0),
  ('5a3e0000-0000-4000-8000-000000000001', 'guardhouse_accepts',   -- older, loses to the one above
     '{"text":"Guardhouse holds orders","tone":"good"}',
     3, 'rider_tip', '2026-10-02', 0.60, 1, 0),
  ('5a3e0000-0000-4000-8000-000000000001', 'access_steps',
     '{"text":"Register at the guardhouse tablet first","tone":"warn"}',
     3, 'rider_tip', '2026-12-01', 0.70, 2, 0),
  ('5a3e0000-0000-4000-8000-000000000001', 'lift_lobby',
     '{"text":"Lobby B for units 11 to 20"}',
     2, 'sign_photo', '2026-11-28', 0.95, 2, 0),

  -- The Coralis (friendly condo, official rules)
  ('5a3e0000-0000-4000-8000-000000000002', 'parking',
     '{"text":"Free drop-off bay at the main lobby, 10 minutes","tone":"good","location":{"lat":1.3112,"lng":103.7786}}',
     1, 'official', '2026-11-15', 0.98, 6, 0),
  ('5a3e0000-0000-4000-8000-000000000002', 'ride_in',
     '{"text":"Ride in through the main gate","tone":"good"}',
     1, 'official', '2026-11-15', 0.98, 0, 0),
  ('5a3e0000-0000-4000-8000-000000000002', 'drop_off',
     '{"text":"Food lockers at the lobby. Code goes to the customer","tone":"good"}',
     1, 'official', '2026-11-15', 0.98, 3, 0),
  ('5a3e0000-0000-4000-8000-000000000002', 'lift_access',
     '{"text":"Lifts need a resident card after 10pm","tone":"warn"}',
     3, 'rider_tip', '2026-12-03', 0.45, 0, 0),

  -- Blk 412 (sample HDB): mostly default guesses
  ('5a3e0000-0000-4000-8000-000000000003', 'parking',
     '{"text":"Motorcycle lots at the multi-storey carpark, level 1","tone":"warn","location":{"lat":1.3170,"lng":103.7666}}',
     4, 'inferred', '2026-12-01', 0.50, 0, 0),
  ('5a3e0000-0000-4000-8000-000000000003', 'drop_off',
     '{"text":"Deliver to the door"}',
     4, 'inferred', '2026-12-01', 0.50, 0, 0),
  ('5a3e0000-0000-4000-8000-000000000003', 'lift_lobby',
     '{"text":"Odd floors from lift A, even floors from lift B"}',
     3, 'rider_tip', '2026-11-20', 0.75, 2, 0),

  -- Vista Heights (no rider parking). The grace period rule has 2 "Wrong" vs 1 "Still true",
  -- so the automatic rule marks it disputed.
  ('5a3e0000-0000-4000-8000-000000000004', 'parking',
     '{"text":"No rider parking. Nearest lots are 6 minutes'' walk","tone":"bad","location":{"lat":1.3090,"lng":103.7912}}',
     3, 'rider_tip', '2026-12-06', 0.85, 7, 0),
  ('5a3e0000-0000-4000-8000-000000000004', 'guardhouse_accepts',
     '{"text":"Guardhouse holds orders","tone":"good"}',
     3, 'rider_tip', '2026-12-04', 0.80, 3, 0),
  ('5a3e0000-0000-4000-8000-000000000004', 'grace_period',
     '{"text":"Cars and bikes get 5 minutes at the drop-off point","tone":"warn"}',
     3, 'rider_tip', '2026-12-01', 0.40, 1, 2);

-- ---------------------------------------------------------------
-- Part B: REAL buildings from the field team (un-comment and fill in)
-- For each building: name, postal code, area, type, building location,
-- and claims with the exact rider-parking / gate spot (long-press in Google Maps to copy lat,lng).
-- Seen in person -> 'rider_tip' tier 3. Read off a sign -> 'sign_photo' tier 2.
-- Use seed_source 'field' so a re-run of this file replaces them cleanly.
-- ---------------------------------------------------------------
-- insert into buildings (id, name, postal_code, area, building_type, location, seed_source, sample) values
--   ('f1e1d000-0000-4000-8000-000000000001', 'REAL CONDO NAME', '123456', 'Clementi', 'condo',
--      st_setsrid(st_makepoint(103.0000 /* LNG */, 1.0000 /* LAT */), 4326)::geography, 'field', false);
--
-- insert into seed_claims (building_id, field, value, tier, type, observed, confidence, ups, downs) values
--   ('f1e1d000-0000-4000-8000-000000000001', 'parking',
--      '{"text":"Park at ...","tone":"warn","location":{"lat":1.0000,"lng":103.0000}}',
--      3, 'rider_tip', '2026-12-09', 0.80, 1, 0);

-- ---------------------------------------------------------------
-- Copy the listed claims into the real table, then add the seed votes.
-- Fake rider ids are 'seed-1', 'seed-2', ... (the reset script never deletes these).
-- ---------------------------------------------------------------
insert into claims (id, building_id, field, value, source_tier, source_type, observed_at, confidence)
select id, building_id, field, value, tier, type, observed, confidence
from seed_claims;

-- "Still true" votes: seed-1 .. seed-N
insert into votes (claim_id, rider_id, vote)
select s.id, 'seed-' || n, 1
from seed_claims s, generate_series(1, s.ups) as n;

-- "Wrong" votes: use different ids (seed-d1 ..) so they never clash with the "Still true" ones
insert into votes (claim_id, rider_id, vote)
select s.id, 'seed-d' || n, -1
from seed_claims s, generate_series(1, s.downs) as n;

drop table if exists seed_claims;
