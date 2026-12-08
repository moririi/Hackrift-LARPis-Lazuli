-- Rider Copilot: initial schema
-- Run in the Supabase SQL editor, or `supabase db push` with the CLI.

create extension if not exists postgis;

-- ---------------------------------------------------------------
-- Buildings: HDB blocks and condos seeded from OSM / BCA / OneMap
-- ---------------------------------------------------------------
create table if not exists buildings (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,                 -- e.g. "The Scala", "Blk 123"
  postal_code     text,
  building_type   text not null default 'other'
                  check (building_type in ('hdb', 'condo', 'office', 'mall', 'other')),
  mcst_no         text,                          -- BCA MCST number, powers the "verified" badge
  managing_agent  text,
  location        geography(point, 4326),        -- entrance / centroid
  outline         geography(multipolygon, 4326), -- footprint from OSM
  seed_source     text,                          -- 'osm', 'bca', 'onemap', 'manual'
  created_at      timestamptz not null default now()
);

create index if not exists buildings_postal_idx   on buildings (postal_code);
create index if not exists buildings_name_idx     on buildings using gin (to_tsvector('simple', name));
create index if not exists buildings_location_idx on buildings using gist (location);

-- ---------------------------------------------------------------
-- Claims: every fact about a building, with source tier, date and confidence
-- Tier: 1 official (management, OneMap bays) > 2 sign photo > 3 rider tip > 4 inferred default
-- ---------------------------------------------------------------
create table if not exists claims (
  id            uuid primary key default gen_random_uuid(),
  building_id   uuid not null references buildings (id) on delete cascade,
  field         text not null check (field in (
                  'parking',             -- where riders may park
                  'ride_in',             -- can riders ride into the compound
                  'drop_off',            -- door / guardhouse / lobby
                  'guardhouse_accepts',  -- will the guardhouse hold orders
                  'access_steps',        -- register, intercom, visitor QR
                  'lift_access',         -- can riders use residents' lifts
                  'lift_lobby',          -- which lobby serves which units
                  'gate',                -- which gate to use
                  'grace_period',        -- minutes of free parking
                  'lockers',             -- parcel / food lockers
                  'note'                 -- free-text tip
                )),
  value         jsonb not null,             -- e.g. {"text": "Park outside, 6-min walk"}
  source_tier   smallint not null check (source_tier between 1 and 4),
  source_type   text not null check (source_type in ('official', 'sign_photo', 'rider_tip', 'inferred')),
  source_ref    text,                       -- photo path, tip id, URL, etc.
  observed_at   timestamptz not null default now(),  -- when the evidence was seen
  confidence    numeric(3, 2) not null default 0.50 check (confidence between 0 and 1),
  status        text not null default 'active' check (status in ('active', 'superseded', 'disputed')),
  created_by    text,                       -- anonymous rider id
  created_at    timestamptz not null default now()
);

create index if not exists claims_building_field_idx on claims (building_id, field);

-- Rider confirms (+1) or disputes (-1) a claim
create table if not exists votes (
  claim_id    uuid not null references claims (id) on delete cascade,
  rider_id    text not null,
  vote        smallint not null check (vote in (-1, 1)),
  created_at  timestamptz not null default now(),
  primary key (claim_id, rider_id)
);

-- Sign photos (snap-a-sign): raw extraction kept for the accuracy check
create table if not exists sign_photos (
  id            uuid primary key default gen_random_uuid(),
  building_id   uuid references buildings (id) on delete set null,
  storage_path  text not null,           -- Supabase Storage path
  extracted     jsonb,                   -- model output (ai/schemas/sign_extraction.schema.json)
  confirmed     boolean not null default false,
  created_by    text,
  created_at    timestamptz not null default now()
);

-- Voice tips after drop-off
create table if not exists tips (
  id            uuid primary key default gen_random_uuid(),
  building_id   uuid references buildings (id) on delete set null,
  audio_path    text,
  transcript    text,
  language      text,                    -- 'en', 'zh', 'ms', 'ta', mixed
  structured    jsonb,                   -- model output (ai/schemas/tip_claims.schema.json)
  created_by    text,
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------
-- Trust merge v1: one winning claim per building + field.
-- Rule: lower tier wins, then newer evidence, then higher vote score.
-- Disputed claims stay visible but rank after active ones.
-- Keep this deterministic; the LLM only extracts, it never decides.
-- ---------------------------------------------------------------
create or replace view claim_scores as
select c.*,
       coalesce(sum(v.vote), 0)                         as vote_score,
       count(v.*) filter (where v.vote = 1)             as confirmations,
       count(v.*) filter (where v.vote = -1)            as disputes
from claims c
left join votes v on v.claim_id = c.id
group by c.id;

create or replace view current_rules as
select distinct on (building_id, field) *
from claim_scores
where status <> 'superseded'
order by building_id, field,
         (status = 'disputed') asc,
         source_tier asc,
         observed_at desc,
         vote_score desc;

-- ---------------------------------------------------------------
-- Row level security (hackathon level): anyone can read; anyone can add
-- tips, photos, claims and votes. Tighten before any real launch.
-- ---------------------------------------------------------------
alter table buildings   enable row level security;
alter table claims      enable row level security;
alter table votes       enable row level security;
alter table sign_photos enable row level security;
alter table tips        enable row level security;

create policy "read buildings"   on buildings   for select using (true);
create policy "read claims"      on claims      for select using (true);
create policy "read votes"       on votes       for select using (true);
create policy "read photos"      on sign_photos for select using (true);
create policy "read tips"        on tips        for select using (true);

create policy "add claims"       on claims      for insert with check (true);
create policy "add votes"        on votes       for insert with check (true);
create policy "add photos"       on sign_photos for insert with check (true);
create policy "add tips"         on tips        for insert with check (true);
