-- Rider Copilot: 0003_any_building.sql
-- Lets the app add ANY Singapore building found through OneMap search (by postal code).
-- Run in the Supabase SQL editor AFTER 0001 and 0002. Safe to run more than once.

-- One building per postal code, so two riders opening the same address don't create two rows.
-- (Partial index: buildings without a postal code, like the samples, are not affected.)
create unique index if not exists buildings_postal_unique
  on buildings (postal_code) where postal_code is not null;

-- The app (anon key) may add buildings, but only ones that came from a OneMap lookup.
-- Hackathon level, like the other insert rules. Tighten before any real launch.
drop policy if exists "add onemap buildings" on buildings;
create policy "add onemap buildings" on buildings
  for insert with check (seed_source = 'onemap');
