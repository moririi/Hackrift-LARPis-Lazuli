#!/usr/bin/env bash
# Creates labels and the starting issue list on GitHub.
# Needs the GitHub CLI: https://cli.github.com  (run `gh auth login` first)
# Usage: bash scripts/create_issues.sh
set -euo pipefail

label() { gh label create "$1" --color "$2" --force >/dev/null; }

label "must"     "2ea043"
label "should"   "1f6feb"
label "could"    "8250df"
label "frontend" "fbca04"
label "backend"  "d93f0b"
label "ai"       "0e8a16"
label "field"    "c5def5"
label "setup"    "ededed"

issue() { gh issue create --title "$1" --label "$2" --body "$3" >/dev/null && echo "created: $1"; }

# Setup
issue "Scaffold Next.js PWA in web/"                    "setup,frontend" "Run the create-next-app command from the README, commit, push."
issue "Create Supabase project and run 0001_init.sql"   "setup,backend"  "Enable PostGIS, run the migration, share URL + anon key privately."
issue "Get API keys: Gemini, MERaLiON, OneMap, data.gov.sg" "setup"      "Request extra MERaLiON quota today (free tier is 1 hr/month)."

# MUST
issue "Postal-code / name lookup"                       "must,backend"   "OneMap search → match to buildings table. Typed and spoken input."
issue "Seed buildings from OSM + BCA MCST list"         "must,backend"   "Load HDB blocks + condo outlines; link MCST numbers; defaults as tier-4 inferred claims."
issue "Speed-aware spoken briefing"                     "must,frontend"  "Play only when slowing/stopped (GPS speed), else chime. Add demo toggle to simulate slowing. Use Wake Lock."
issue "Snap-a-sign → confirmed record"                  "must,ai"        "Photo → Gemini JSON (ai/schemas/sign_extraction.schema.json) → rider confirm screen → claims (tier 2)."
issue "Voice tip → structured claims"                   "must,ai"        "Record 5 s → speech-to-text → ai/schemas/tip_claims.schema.json → claims (tier 3)."
issue "Trust merge + confidence"                        "must,ai"        "current_rules view (tier > recency > votes). Briefing says 'changed' and 'unconfirmed'."
issue "\"Before accepting\" check"                      "must,frontend"  "Say/type condo name → 1-line verdict in under 3 s."
issue "Briefing writer"                                 "must,ai"        "current_rules → max 25-word spoken briefing (ai/prompts/tip_structuring.md)."

# SHOULD
issue "Delivery-Friendly Score page"                    "should,backend" "Score against the LTA/URA guide checklist. Label as based on rider reports."
issue "Guardhouse-only customer message"                "should,frontend" "Draft the 'please come down' message when drop_off = guardhouse."
issue "Malay + Mandarin briefings"                      "should,ai"      "Translate briefing; TTS voices for ms + zh."
issue "Nearest motorcycle lot with spaces"              "should,backend" "HDB Carpark Information + Availability (lot type Y)."

# COULD
issue "Condo management 'publish rules' form"           "could,backend"  "Verified badge via BCA MCST number; claims at tier 1."
issue "Small map with pins"                             "could,frontend" "Gate, parking, guardhouse, lift lobby pins."
issue "Heat note when WBGT is High"                     "could,backend"  "NEA WBGT API on data.gov.sg."

# Field + pitch
issue "Rider interviews (8–10)"                         "field"          "Key question: would knowing the rules at the offer screen make you accept more condo orders?"
issue "Photograph 10–20 demo buildings"                 "field"          "Site plans, lift-lobby signs, parking signs, guardhouse rules."
issue "Time trial + accuracy check"                     "field,ai"       "3 buildings Google Maps vs 3 with app; % of sign fields read correctly."
issue "Pitch deck, demo video, Devpost write-up"        "field"          "Feature freeze Thu 08:00, submit before 11:00."
