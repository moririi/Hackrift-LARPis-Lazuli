-- Rider Copilot: reset_demo.sql
-- Run in the Supabase SQL editor before the live demo / after a rehearsal.
-- Removes everything riders added through the app, and keeps the seeded data.
--
-- How it tells them apart:
--   * claims added in the app always have created_by = the rider's anonymous id;
--     seeded claims have created_by = null.
--   * votes from the seed use rider ids starting with 'seed-'.
--
-- After running it, tap "Reset demo changes on this phone" on each test phone too
-- (that clears the copies kept in the phone's own storage).

-- Rider-added rules (their votes go too, via on delete cascade)
delete from claims where created_by is not null;

-- Rider votes on the seeded rules
delete from votes where rider_id not like 'seed-%';

-- Raw AI output saved for the accuracy check (only if you want a clean slate; comment out to keep it)
-- delete from tips;
-- delete from sign_photos;
