# Seed data

Raw downloads go in `data/raw/` (git-ignored). Commit only scripts and small samples.

| Source | What we take | Licence / credit |
| --- | --- | --- |
| OpenStreetMap (Overpass API or Geofabrik extract) | HDB blocks, condo outlines, gates, entrances | ODbL, credit "© OpenStreetMap contributors" |
| BCA MCST list (data.gov.sg) | Condo management bodies + managing agents, for the "verified" badge | Singapore Open Data Licence |
| OneMap API (free token) | Postal code → building + coordinates | OneMap / SLA terms |
| HDB Carpark Information + Carpark Availability (data.gov.sg) | Nearest motorcycle lot with spaces (SHOULD) | Singapore Open Data Licence |
| NEA WBGT API (data.gov.sg) | Heat note when WBGT is High (COULD) | Singapore Open Data Licence |
| Team field work | 10–20 hand-curated demo buildings near campus | Ours |

Seeded defaults are stored as claims with `source_tier = 4` and `source_type = 'inferred'`.
