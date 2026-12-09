# Rider Copilot: context for the database / backend work

Paste this whole file into Claude. It explains the project, what is already built, how the front end expects
data, and what is left: **database first, then UI/UX, then the "should have" features, top down.**

Repo: https://github.com/moririi/Hackrift-LARPis-Lazuli (the Next.js app lives in `web/`)

---

## 1. The project in 30 seconds

- HackRift 2026. Brief: "How might we harness AI to make the world more sustainable, inclusive, safe, and resilient".
- **Rider Copilot**: a voice-first web app (PWA) that tells delivery riders a building's rules
  (where to park, can I ride in, does the guardhouse take orders, which lift lobby) before they accept,
  as they arrive, and after drop-off.
- Riders add **5-second voice tips** and **sign photos**. Gemini turns them into structured "claims".
  A **deterministic trust merge** (not the AI) picks which claim wins per field.
- Field finding: most buildings **don't post delivery rules**, so **voice tips are the main input**
  and sign photos are a bonus.
- Deadlines: **Thu 10 Dec 08:00 feature freeze**, Devpost before 11:00, finals Fri 11 Dec.
  So the database should be live **by Wed night**.

## 2. What is already built (front end + AI, working)

| Area | Where |
| --- | --- |
| Search (name / area / postal), mic search, "Near me" sorted by distance | `web/src/components/search.tsx` |
| Building page: rule cards, source badge, date, confidence, "Changed", "Disputed", votes | `web/src/components/building-view.tsx` |
| Spoken briefing + AI short briefing, Ride mode (plays when you slow down, keeps screen on) | `building-view.tsx`, `ride-mode.tsx`, `lib/speech.ts` |
| Navigate (Google Maps / Waze deep links to parking spot / gate / building) | `navigate.tsx`, `lib/geo.ts` |
| Snap a sign → Gemini reads it → rider confirms → saved | `snap-sign.tsx`, `confirm-claims.tsx`, `app/api/extract-sign/route.ts` |
| Voice tip → Gemini transcribes + structures → rider confirms → saved | `tip-recorder.tsx`, `app/api/structure-tip/route.ts` |
| Trust merge (which claim wins) | `web/src/lib/trust.ts` (client copy of the SQL view) |
| Shared types (mirror the DB) | `web/src/lib/types.ts` |
| **Data source today: 4 made-up sample buildings** | `web/src/lib/sample-data.ts` via `web/src/lib/data.ts` |
| **Saved rules + votes today: only in the phone's localStorage** | `web/src/lib/local-store.ts` |

Stack: Next.js 16.5 (App Router, Turbopack, `cacheComponents: true`), React 19, Tailwind v4, `@google/genai`.
Deployed on Vercel (root directory `web`, `main` = production, branches get preview URLs).
Next 16 docs are bundled in `web/node_modules/next/dist/docs/`; read them, APIs changed from older versions.

Branches: the AI work is on `feature/gemini` (not merged to `main` yet at time of writing).
Branch off `main` after it's merged, otherwise off `feature/gemini`.

## 3. Database: what exists

Schema: `supabase/migrations/0001_init.sql` (run it in the Supabase SQL editor). Tables:

- `buildings` (id uuid, name, postal_code, building_type `hdb|condo|office|mall|other`, mcst_no, managing_agent,
  `location geography(point)`, outline, seed_source)
- `claims` (building_id, field, `value jsonb`, source_tier 1–4, source_type, source_ref, observed_at, confidence 0–1,
  status `active|superseded|disputed`, created_by)
- `votes` (claim_id, rider_id, vote ±1, PK (claim_id, rider_id))
- `sign_photos`, `tips` (raw AI output kept for the accuracy check)
- views `claim_scores` (claims + vote_score, confirmations, disputes) and `current_rules` (winner per field)
- RLS: anyone can read; anyone can insert claims / votes / photos / tips

Fields: `parking, ride_in, drop_off, guardhouse_accepts, access_steps, lift_access, lift_lobby, gate, grace_period, lockers, note`.
Tiers: 1 official > 2 sign photo > 3 rider tip > 4 inferred default.
Merge rule: not disputed first → lower tier → newer `observed_at` → higher vote score. **Keep it deterministic; the AI only extracts.**

`claims.value` jsonb shape the UI reads (see `ClaimValue` in `types.ts`):

```json
{ "text": "Park at visitor lots near Block B", "tone": "good|warn|bad", "time_condition": "after 10pm or null",
  "location": { "lat": 1.3153, "lng": 103.7638 } }
```

`location` inside a claim is the exact spot (rider parking, gate). It powers "Navigate to rider parking".

## 4. Gaps between the schema and the app (fix these in `0002_*.sql`)

1. **`buildings.area` is missing.** The UI shows and searches it ("Clementi"). Add `area text`.
2. **Location format.** The UI wants `{ lat, lng }`; the DB stores PostGIS geography. Expose plain numbers, e.g.:
   ```sql
   alter table buildings add column if not exists area text;

   create or replace view buildings_api with (security_invoker = true) as
   select id, name, postal_code, area, building_type, mcst_no,
          st_y(location::geometry) as lat, st_x(location::geometry) as lng
   from buildings;
   ```
   When inserting: `st_setsrid(st_makepoint(LNG, LAT), 4326)::geography`. **Longitude goes first.**
3. **Votes need update + delete.** The UI lets a rider switch Still true ↔ Wrong, and tap again to undo.
   Upsert on (claim_id, rider_id) needs an update policy; undo needs delete:
   ```sql
   create policy "change vote" on votes for update using (true) with check (true);
   create policy "undo vote"   on votes for delete using (true);
   ```
4. **Read all claims, not `current_rules`.** The UI runs `currentRules()` in `trust.ts` itself because it also needs the
   older claims to show "Changed on …". So fetch from `claim_scores`.
5. **The rider who saves a claim also confirms it.** The UI shows a new claim with `confirmations: 1`.
   In the DB, confirmations come from `votes`, so insert a `+1` vote from that rider along with the claim.
6. **Anonymous rider id.** There are no logins. Generate one with `crypto.randomUUID()`, keep it in
   localStorage (e.g. `rider-copilot:rider-id`), and use it for `created_by` and `votes.rider_id`.
7. Optional: nothing sets `status = 'disputed'` yet. You could compute it in `claim_scores`
   (e.g. disputes ≥ 2 and disputes > confirmations) so heavily disputed rules drop down automatically.

## 5. How to plug Supabase into the app (keep the UI untouched)

**Reads.** `web/src/lib/data.ts` is the **only** place the UI reads from. Replace its two functions:

```ts
getBuildings(): Promise<BuildingWithClaims[]>         // home page search + Near me
getBuilding(id: string): Promise<BuildingWithClaims | null>  // building / snap / tip pages
```

Map each row to the `Building` / `Claim` types in `types.ts`:
- `location` becomes `{ lat, lng }` or `null`.
- Use `Number()` on `confidence`, `confirmations` and `disputes`.
- `observed_at` is an ISO string; the UI uses the first 10 characters.

**Writes.** Two functions in `web/src/lib/local-store.ts` need to also write to Supabase:
- `addClaims(claims)` is called from `confirm-claims.tsx`. Claim ids are already `crypto.randomUUID()`, so they fit the uuid column.
- `vote(claimId, ±1)` is called from `building-view.tsx`. It toggles, and tapping the same vote again undoes it.

Keep the localStorage update so the screen changes instantly. Then:
- **Avoid double counting after a reload.** `withLocal()` currently appends local claims and local votes on top of server data. Skip local claims whose id the server already returned, and don't add a local vote to counts once it's in the DB.
- Call `router.refresh()` after a successful write so the server data reloads.

**Rules to keep:**
- **No keys → sample data.** If the `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` env vars are missing, fall back to `sample-data.ts` and localStorage. `main` must always run for everyone, including without keys. The Gemini routes already do the same thing with mocks.
- **Next 16 Cache Components.** Pages already read data inside `<Suspense>`, so a Supabase fetch there is fine. **Don't add `"use cache"`** to these reads, or new tips won't show up.
- **Keys.** Use only the anon key in the browser. Never import `SUPABASE_SERVICE_ROLE_KEY`, or `web/src/lib/ai/gemini.ts`, into a `"use client"` file.
- **Install.** `npm i @supabase/supabase-js` inside `web/`.
- **Vercel.** Add both `NEXT_PUBLIC_SUPABASE_*` vars with **Production + Preview** ticked, then redeploy.
- **Scale.** `getBuildings()` returns every building with its claims. That's fine for 10–30 demo buildings. Don't seed thousands of OSM buildings unless search moves to a DB query.

**Optional (nice for the accuracy check):**
- Upload sign photos and tip audio to Supabase Storage.
- Insert rows into `sign_photos` / `tips` with the raw AI output.
- Put the storage path in `claims.source_ref`.

## 6. Seed data

- `supabase/seed.sql` holds the **real buildings the field team visits** (10–20, near campus). For each:
  - name, postal code, area, type
  - the building location, plus a claim `location` for the rider parking spot and the gate. Long-press in Google Maps to copy lat,lng.
- What field members observed in person: `source_type 'rider_tip'`, tier 3.
- What came from a sign: `'sign_photo'`, tier 2.
- Optional defaults by building type, e.g. HDB "Motorcycle lots at the multi-storey carpark": `'inferred'`, tier 4. The UI labels these "Default guess".
- **Don't present the made-up sample buildings as real.** Remove them, or keep them flagged `sample: true`, once real data is in.
- Credit sources (OSM, data.gov.sg, OneMap) in the README if used.

## 7. After the DB: UI/UX pass

- Mobile first (`max-w-md`), dark theme, tokens in `web/src/app/globals.css` (accent `#ffb020`, good / warn / bad colours).
- Big tap targets: riders wear gloves and look at the phone for 2 seconds.
- **Make "🎙️ Add a tip" the main bottom button**, with "📷 Snap a sign" secondary. Tips are the main input (signs are rare).
- Riders hear the briefing rather than read it. Keep spoken text short: at most 5 sentences (template) or 25 words (AI).
- Known untested: iPhone Safari (ride mode speech, mic, camera). Test on a real iPhone.

## 8. Should-have features (top down, from `docs/project-plan.md`)

Pick what fits before Thu 08:00. Rough cost in brackets.

1. **Delivery-Friendly Score page** [small–medium]
   - Score each building from its current rules' tones (good / warn / bad) and confidence.
   - List page ranking buildings, plus a score badge on the building page.
   - Compute it in the UI from `currentRules()` or in a SQL view.
2. **Guardhouse-only customer message** [small]
   - When rules say riders can't go up / must drop at the guardhouse, show a "Message customer" button.
   - It copies or shares a ready text ("I'm at the guardhouse; riders aren't allowed in, please collect here").
   - Use `navigator.share` with a clipboard fallback.
3. **Malay + Mandarin briefings** [medium]
   - Pass `lang` to `/api/briefing` and have Gemini write in ms / zh.
   - Pick a matching `speechSynthesis` voice (ms-MY, zh-CN / zh-SG). Voice availability differs by phone, so fall back to English.
4. **Nearest motorcycle lot with spaces** [medium–large]
   - data.gov.sg HDB carpark availability API (motorcycle lots are lot type `Y`) plus the HDB Carpark Information dataset for locations.
   - That dataset's coordinates are **SVY21**, so convert them to WGS84 lat/lng before using them.
   - Show the nearest 1–2 with free lots and a Navigate button.

COULD, only if time remains:
- a management "publish rules" form (tier 1, verified badge via BCA MCST no.)
- a small pin map (Leaflet + OneMap tiles)
- a heat note when NEA WBGT is High

## 9. Team rules

- Work on a branch (`feature/<name>`), open a PR into `main`, and someone checks it runs before merging. `main` must always run.
- **Never commit keys or `.env*` files** (`.gitignore` already blocks them). Share keys privately.
- Keep the trust merge deterministic and in sync: SQL view ↔ `web/src/lib/trust.ts`.
- If types change, update `web/src/lib/types.ts` and the SQL together.
