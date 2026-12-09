# Supabase setup (shared database)

Without these steps the app still runs: it shows the made-up sample buildings and keeps tips and votes on each phone only.

## 1. Create the database (once)
1. Create a free project at supabase.com (region: Singapore if offered).
2. **Database → Extensions** → enable **postgis**.
3. **SQL editor** → paste and run, in this order:
   1. `migrations/0001_init.sql`: tables, views, read/insert rules
   2. `migrations/0002_app_fit.sql`: `area` + `sample` columns, `buildings_api` view (plain lat/lng), automatic "disputed" status, vote change/undo rules
   3. `migrations/0003_any_building.sql`: lets the app add any Singapore building found through OneMap search (one row per postal code)
   4. `migrations/0004_lock_claims.sql`: the app's public key can only add rider tips (tier 3) and sign photos (tier 2), dated now; official rules only from the SQL editor
   5. `seed.sql`: the 4 sample buildings (still labelled "Sample") + seeded votes. Fill in Part B with the real buildings from the field team.

## 2. Connect the app
**Project Settings → API**: copy the Project URL and the `anon` `public` key.

- **Local:** put them in `web/.env.local` (never commit this file):
  ```
  NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
  NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
  ```
- **Vercel:** Project → Settings → Environment Variables → add both, tick **Production** and **Preview**, then redeploy.

Never put the `service_role` key in a `NEXT_PUBLIC_` variable.

## 3. Before a demo
- Run `reset_demo.sql` to remove everything riders added through the app (seeded data stays).
- On each test phone, tap **Reset demo changes on this phone** (or clear the site's data).
- Re-running `seed.sql` resets the seeded buildings to their starting state.

## How the app uses it
| What | Where in the code |
| --- | --- |
| Reads buildings (`buildings_api`) + all claims with vote counts (`claim_scores`) | `web/src/lib/data.ts` |
| Saves rules + the saving rider's "Still true" vote; saves/switches/undoes votes | `web/src/lib/local-store.ts` |
| Reloads the page after a save, shows a notice if a save fails | `web/src/components/sync-refresh.tsx` |
| Trust merge (which rule wins). **Must match `current_rules` + `effective_status` in SQL** | `web/src/lib/trust.ts` |

Riders have no logins: each phone gets a random rider id (localStorage + an `rc_rider` cookie). The server uses the cookie to leave this rider's own votes out of the counts, because the phone adds them back itself. That way the screen updates instantly and nothing is counted twice.
