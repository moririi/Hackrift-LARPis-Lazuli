-- Rider Copilot: 0002_app_fit.sql
-- Makes the database match what the web app expects (web/src/lib/types.ts).
-- Run this in the Supabase SQL editor AFTER 0001_init.sql. It is safe to run more than once.

-- ---------------------------------------------------------------
-- 1. Missing building columns
-- ---------------------------------------------------------------

-- Neighbourhood name, shown under the building name and used by search (e.g. "Clementi")
alter table buildings add column if not exists area text;

-- true = made-up demo building. The UI shows a "Sample" badge so it's never passed off as real.
alter table buildings add column if not exists sample boolean not null default false;

-- ---------------------------------------------------------------
-- 2. Buildings with plain lat/lng numbers
-- PostGIS geography comes back from the API as an encoded string; the app wants { lat, lng }.
-- security_invoker = true: the view obeys the same row-level security as the buildings table.
-- ---------------------------------------------------------------
drop view if exists buildings_api;
create view buildings_api with (security_invoker = true) as
select id,
       name,
       postal_code,
       area,
       building_type,
       mcst_no,
       sample,
       st_y(location::geometry) as lat,   -- latitude  (Y)
       st_x(location::geometry) as lng    -- longitude (X)
from buildings;

-- ---------------------------------------------------------------
-- 3. Trust merge views, rebuilt with an automatic "disputed" status
-- A claim counts as disputed when at least 2 riders said "Wrong" AND more riders
-- said "Wrong" than "Still true". Disputed claims rank below undisputed ones.
-- MUST stay in sync with effectiveStatus() and compare() in web/src/lib/trust.ts.
-- Views are dropped and re-created because the column list changes
-- (current_rules depends on claim_scores, so it is dropped first).
-- ---------------------------------------------------------------
drop view if exists current_rules;
drop view if exists claim_scores;

-- One row per claim, plus its vote totals.
-- `status` is the raw value stored on the claim; `effective_status` adds the automatic dispute rule.
create view claim_scores with (security_invoker = true) as
with totals as (
  select c.*,
         coalesce(sum(v.vote), 0)::int              as vote_score,     -- confirmations minus disputes
         (count(v.*) filter (where v.vote = 1))::int  as confirmations,  -- "Still true" taps
         (count(v.*) filter (where v.vote = -1))::int as disputes        -- "Wrong" taps
  from claims c
  left join votes v on v.claim_id = c.id
  group by c.id
)
select totals.*,
       case
         when status = 'active' and disputes >= 2 and disputes > confirmations then 'disputed'
         else status
       end as effective_status
from totals;

-- The winning claim per building + field.
-- Order: not disputed first -> lower tier (more official) -> newer evidence -> higher vote score.
create view current_rules with (security_invoker = true) as
select distinct on (building_id, field) *
from claim_scores
where effective_status <> 'superseded'
order by building_id, field,
         (effective_status = 'disputed') asc,
         source_tier asc,
         observed_at desc,
         vote_score desc;

-- ---------------------------------------------------------------
-- 4. Vote policies
-- A rider can switch "Still true" <-> "Wrong" (upsert = needs UPDATE)
-- and tap the same button again to undo (needs DELETE).
-- Hackathon level: there are no logins, so this can't check whose vote it is.
-- ---------------------------------------------------------------
drop policy if exists "change vote" on votes;
create policy "change vote" on votes for update using (true) with check (true);

drop policy if exists "undo vote" on votes;
create policy "undo vote" on votes for delete using (true);

-- Make sure the public (anon) key can read the new views.
grant select on buildings_api, claim_scores, current_rules to anon, authenticated;
