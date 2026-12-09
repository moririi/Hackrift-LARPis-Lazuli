# Rider Copilot · HackRift 2026

> Maps get riders to the building. We get them to the door: legally parked, let in, never riding blind.

Rider Copilot is a hands-free voice assistant that tells delivery riders a building's rules (where to park, whether they can ride in, whether the guardhouse accepts orders, which lift lobby to use) **before they accept an order, as they arrive, and after drop-off**. Riders add 5-second voice tips and photos of signs; an **AI trust engine** keeps every rule sourced, dated and rated for confidence.

**Live app:** https://hackrift-larpis-lazuli.vercel.app (built for a phone; add it to your home screen to open it full-screen)

## What it does

**Before accepting an order** (home page)
- Search by building name, area or postal code, by typing or by voice.
- **Near me** sorts buildings by distance; when you're within 150 m of one, a "You're at" shortcut opens its briefing.
- Filter chips: Condo, HDB, Easy drop, Some hassle, Strict.
- Each building shows a one-line verdict ("Heads up: no riding in, walk in from Gate 2") and its **Delivery-Friendly Score**.
- Not in our list yet? **Anywhere in Singapore** searches every address through OneMap.

**On the way and at the building** (building page)
- **Spoken briefing** in English, Malay or Mandarin, written by Gemini from the current rules (a built-in template is used when the AI is unavailable).
- **Ride mode**: while riding, the briefing waits; it plays by itself when GPS shows you slowing down. The screen stays on.
- **Delivery-Friendly Score** (0–100) with the checklist behind it: rider parking, 15-min grace period, ride-in access, lift access, lockers or easy drop-off, posted rules.
- **Map** with the building, rider parking, gate and drop-off pins, and **Navigate** buttons that send Google Maps or Waze to the rider entrance, not the middle of the building.
- **Free motorcycle lots nearby**: live from HDB carparks within 1.5 km.
- **Message the customer**: ready-made text when riders can't go up (for example, the guardhouse holds orders).
- **Rules**, each with its source (official, sign photo, rider tip), when it was last seen, a confidence level, and **Still true / Wrong** votes.

**After drop-off**
- **Add a tip**: a 5-second voice note in any language (Singlish OK). Gemini turns it into structured rules, and the rider checks them before saving.
- **Snap a sign**: Gemini reads a photo of a site plan or rules board, flags parts it couldn't read, and the rider confirms each rule.

**Trust engine**: when rules disagree, the app picks the current one by source (official > sign photo > rider tip), then the newest evidence, then votes. Changed rules show what they were before. A rule with at least 2 "Wrong" votes, and more "Wrong" than "Still true", is marked disputed and drops behind the others.

**Scores page** (`/scores`): every building ranked by Delivery-Friendly Score, for riders (pick easy orders), building managers (a public reason to improve) and delivery platforms.

The app still runs with **no keys at all**: it shows the four made-up "Sample" buildings, keeps tips and votes on the phone, and uses mock AI results.

## Tech stack

| Part | What we use |
| --- | --- |
| App | Next.js 16 (App Router), React 19, Tailwind CSS v4, TypeScript. Installable web app (PWA). |
| Database | Supabase (Postgres + PostGIS). Riders have no logins: each phone gets a random rider id. |
| AI | Google Gemini (Flash models, structured JSON output): sign reading, voice-tip structuring and transcription, briefings. Falls back to other Flash models when one is busy. |
| Voice | The browser's own speech recognition and text-to-speech (free, no key). |
| Maps and data | OneMap (tiles + address search), data.gov.sg HDB carpark availability, Google Maps / Waze links. |
| Hosting | Vercel. Every push to `main` goes live; every pull request gets a preview link. |

## Repo layout

```
.
├── web/            # The Next.js app (everything that runs). Deployed from here.
│   ├── src/app/        # pages (/, /scores, /b/[id], /b/[id]/tip, /b/[id]/snap) and API routes
│   ├── src/components/ # screens and UI pieces
│   ├── src/lib/        # trust engine, score, briefing, Supabase reads/writes, OneMap, speech, AI
│   └── scripts/        # ai-check.mjs (test the Gemini key), build-hdb-carparks.mjs (carpark data)
├── supabase/       # SQL migrations, seed data, reset_demo.sql. See supabase/README.md
├── ai/             # Prompts and JSON schemas for the AI steps (copied into web/src/lib/ai)
├── data/           # Seed data notes and sources
├── docs/           # Project plan, sources, database handoff
├── scripts/        # Helper scripts (e.g. create GitHub issues)
└── .env.example    # Names of the keys we use. NEVER commit real keys.
```

## Getting started

You need Node.js 20 or newer. (GitHub Codespaces works too.)

```bash
git clone https://github.com/moririi/Hackrift-LARPis-Lazuli.git
cd Hackrift-LARPis-Lazuli/web
npm install
cp ../.env.example .env.local     # optional: fill in keys (shared privately in the team chat)
npm run dev                       # open http://localhost:3000
```

Every key is optional. Without keys, the app uses sample buildings, saves on the phone only, and shows mock AI results.

| Key (in `web/.env.local`, and in Vercel for Production **and** Preview) | Turns on |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Shared database: real buildings, tips and votes shared between riders |
| `GEMINI_API_KEY` (+ optional `GEMINI_MODEL`, `GEMINI_FALLBACK_MODELS`) | Real AI for signs, voice tips and Malay/Mandarin briefings |
| `ONEMAP_EMAIL` + `ONEMAP_PASSWORD` (or `ONEMAP_TOKEN`) | "Anywhere in Singapore" address search |
| `DATA_GOV_SG_API_KEY` | Optional: higher rate limits for live carpark data |
| `NEXT_PUBLIC_DEMO_MODE` | `true` (default) shows the "simulate slowing down" button in Ride mode |

Only the `anon` Supabase key goes in the browser. Never put the `service_role` key in a `NEXT_PUBLIC_` variable.

**Database:** follow [`supabase/README.md`](supabase/README.md) (create the project, enable PostGIS, run the three migrations and `seed.sql`). **Before a demo**, run `supabase/reset_demo.sql` to clear test tips and votes.

Useful commands (inside `web/`):

```bash
npm run dev        # local dev server
npm run build      # production build: run before opening a pull request
npm run lint       # eslint
npm run ai:check   # test the Gemini key and list the models it can use
```

## Team workflow

1. `main` must always run. Never push broken code to `main`.
2. Work on a branch: `git checkout -b feature/<short-name>` (e.g. `feature/snap-a-sign`).
3. Commit small and often, then open a pull request into `main`. Check the Vercel preview link on a phone, and have someone else glance at it before merging.
4. Pull `main` before starting new work: `git checkout main && git pull`.
5. Never commit keys or `.env*` files.

## Team

| Role | Name | Owns |
| --- | --- | --- |
| Repo owner, front end, deployment | mori ([@moririi](https://github.com/moririi)) | App front end, voice, Ride mode, navigation, Vercel |
| AI | Trav | Gemini sign reading, tip structuring, briefings |
| Database, backend, UI/UX | Johoo | Supabase, trust engine wiring, scores, languages, motorcycle lots, design |
| Field + pitch | _to fill in_ | Interviews, building photos, time trial, deck, video |

## Key dates

| When (SGT) | Milestone |
| --- | --- |
| Thu 10 Dec, 08:00 | Feature freeze |
| Thu 10 Dec, before 11:00 | Submit on Devpost |
| Fri 11 Dec | Finals pitch (top 12) |

## Data credits

- Map tiles and address search: OneMap, Singapore Land Authority
- HDB Carpark Information and Carpark Availability: data.gov.sg (Singapore Open Data Licence), for live free motorcycle lots
- BCA MCST list and other datasets: data.gov.sg (Singapore Open Data Licence)
- © OpenStreetMap contributors (ODbL), where used for building data
- AI: Google Gemini
