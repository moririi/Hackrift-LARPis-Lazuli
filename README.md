# Rider Copilot · HackRift 2026

> Maps get riders to the building. We get them to the door: legally parked, let in, never riding blind.

Rider Copilot is a hands-free voice assistant that tells delivery riders a building's rules (where to park, whether they can ride in, whether the guardhouse accepts orders, which lift lobby to use) **before they accept an order, as they arrive, and after drop-off**. Riders add 5-second voice tips and photos of signs; an **AI trust engine** keeps every rule sourced, dated and rated for confidence.

## Repo layout

```
.
├── web/            # Next.js PWA (front end + voice). Create it with the command below.
├── supabase/       # SQL schema, migrations, seed data
├── ai/             # prompts and strict JSON schemas for the vision + LLM steps
├── data/           # seed data notes (OSM, BCA MCST list, OneMap)
├── docs/           # project plan, sources, pitch notes
├── scripts/        # helper scripts (e.g. create GitHub issues)
└── .env.example    # names of the keys we need. NEVER commit real keys.
```

## Getting started

```bash
git clone https://github.com/moririi/Hackrift-LARPis-Lazuli.git
cd Hackrift-LARPis-Lazuli
cp .env.example .env.local        # then fill in real keys (shared privately in the team chat)

# One-time: create the Next.js app (only ONE person does this, then commits it)
npx create-next-app@latest web --typescript --eslint --tailwind --app --src-dir --use-npm
cd web && npm run dev
```

Database: create a free Supabase project, enable PostGIS, then run `supabase/migrations/0001_init.sql` in the SQL editor (or `supabase db push` with the Supabase CLI).

## Team workflow

1. `main` must always run. Never push broken code to `main`.
2. Work on a branch: `git checkout -b feature/<short-name>` (e.g. `feature/snap-a-sign`).
3. Commit small and often, then open a pull request into `main`. Someone else glances at it (or at least confirms it runs) before merging.
4. Pull `main` before starting new work: `git checkout main && git pull`.
5. Track work on the GitHub Project board. Every task is an issue with an owner.

## Roles

| Role | Name | Owns |
| --- | --- | --- |
| Front end + voice | | Briefing playback, speed gating, tip recorder, confirm screens |
| Data + backend | | OSM/BCA seeding, OneMap, database, score calculation |
| AI | | Vision JSON, tip structuring, trust merge, briefing writer, accuracy script |
| Field + pitch | | Interviews, building photos, time trial, deck, video |

## Key dates

| When | Milestone |
| --- | --- |
| Wed 9 Dec | Time trial + accuracy check (afternoon), deck draft, Devpost project created |
| Thu 10 Dec, 08:00 | Feature freeze |
| Thu 10 Dec, before 11:00 | Submit on Devpost |
| Fri 11 Dec | Finals pitch (top 12) |

## Data credits

- © OpenStreetMap contributors (ODbL)
- BCA MCST list and other datasets from data.gov.sg (Singapore Open Data Licence)
- OneMap, Singapore Land Authority (map tiles on the building page)
- HDB Carpark Information and Carpark Availability from data.gov.sg (Singapore Open Data Licence): live free motorcycle lots
- MERaLiON speech models, A*STAR (credit required)
