# Rider Copilot: context for the pitch deck

Paste this whole file into Claude to build the deck, Devpost text and demo script.
Everything below matches the app as built (live: https://hackrift-larpis-lazuli.vercel.app).
**Numbers marked [SOURCE NEEDED] must get a real source before they go on a slide**: don't invent statistics.

---

## 1. The hackathon

- **HackRift 2026.** Brief: *"How might we harness AI to make the world more sustainable, inclusive, safe, and resilient?"* Meaningful AI is required.
- **Judging:**

  | Criterion | Weight |
  | --- | --- |
  | Problem & Impact | 25% |
  | Prototype | 25% |
  | Innovation | 20% |
  | Feasibility | 15% |
  | Demo & Pitch | 15% |

- **Deadlines:** Thu 10 Dec 08:00 feature freeze → **Devpost before 11:00 Thu** → Fri 11 Dec finals (top 12 pitch).

## 2. One-liners

- **Tagline:** *Maps get riders to the building. We get them to the door.*
- **What it is:** a voice-first web app that tells delivery riders a building's rules (where to park, can I ride in, will the guardhouse take the order, which lift) **before they accept the order, as they arrive, and after drop-off**. Riders keep it up to date with 5-second voice tips and sign photos. AI turns those into structured rules, and a transparent trust engine decides which rule is current.

## 3. The problem (Problem & Impact, 25%)

The last 100 metres are the hardest part of a delivery:
- Riders arrive at a condo or HDB estate and don't know where they may park, which gate to use, whether they can ride in, whether the guard will hold the food, or which lift lobby serves the unit.
- **Most buildings don't post these rules anywhere.** Riders learn them by trial and error, or from other riders in chat groups. We found this ourselves: when we looked for signs to photograph (including on Street View), there were very few.
- **Costs:**
  - **Time:** circling, asking guards, wrong lobbies, which means fewer jobs per hour.
  - **Fines and conflict:** wrong parking, wheel clamps, arguments with guards.
  - **Safety:** riders look at their phone while riding to find the entrance.
  - **Inclusion:** many riders are more comfortable in Malay or Mandarin than English.

Stats to find (use real sources only):
- number of food/parcel delivery riders in Singapore [SOURCE NEEDED]
- typical deliveries per rider per day / time lost at buildings [SOURCE NEEDED]
- the language mix of riders. The code comment cites "a 2022 survey: 52% Chinese, 42% Malay". Find the actual survey and link it, or drop the number [SOURCE NEEDED]
- if we have any rider interviews, quote them (with permission), anonymised

**Fit with the brief:**
- **Safe:** hands-free voice, no phone-checking while riding.
- **Inclusive:** English, Malay and Mandarin briefings, Singlish voice tips.
- **Resilient:** rules stay current through the community; the app still works when the AI or database is down.
- **Sustainable:** less circling and idling.

## 4. The solution: three moments

1. **Before accepting the order.** Search any building (name, postal code, or by voice). Each result shows a one-line verdict ("Heads up: no riding in · guardhouse won't hold food") and a **Delivery-Friendly Score**. This tells riders what they're signing up for.
2. **Arriving.** **Ride mode:**
   - keeps the screen on and watches GPS speed
   - **speaks the briefing automatically when the rider slows down**, with no need to look at the phone
   - offers **Navigate** buttons (Google Maps / Waze) straight to the rider parking spot or gate, not just the building
   - shows a mini map with pins (building, parking, gate, drop-off)
   - shows the **nearest HDB motorcycle lots with free spaces**, live from data.gov.sg
3. **After drop-off.**
   - **Add a tip**: a 5-second voice note, any language, Singlish fine.
   - Or **snap a sign**.
   - The AI proposes structured rules, and **the rider confirms or edits them before anything is saved**.
   - Other riders vote **Still true / Wrong**.
   - A **Message customer** card sends a ready-made message when riders can't go up ("I'm at the guardhouse, please come down").

## 5. Where the AI is (meaningful AI; Innovation 20%)

| Step | AI (Google Gemini) | Why it matters |
| --- | --- | --- |
| Voice tip | Listens to the audio and turns rambling Singlish into structured rules, e.g. *"guard say cannot leave at guardhouse, must go up"* → `guardhouse_accepts: No, deliver to door` | Riders can contribute in 5 s, hands-free, in their own words |
| Sign photo | Reads the sign and extracts rules, with the exact words it read as evidence and a confidence score per rule | Turns rare printed rules into data |
| Briefing | Writes a ≤25-word spoken briefing in **English, Malay or Mandarin** | Short enough to hear while riding |

**What makes it trustworthy (a key point for judges):**
- **The AI only extracts; it never decides.** A deterministic **trust engine** picks the current rule per topic:
  1. official > sign photo > rider tip > default guess
  2. then the newest evidence wins
  3. then the most votes
- **Human in the loop:** the rider confirms or edits every AI result before it's saved. Low-confidence items start unticked.
- **Transparency on every rule:** source badge, "last seen" date, confidence level, **"Changed on …"** with the old rule crossed out, and **"Disputed"** when riders vote it wrong.
- **Resilience:**
  - If Gemini is busy, the app automatically falls back to other Gemini models.
  - If the AI is down, a plain template briefing still plays.
  - If the database is down, the app still opens.

## 6. How it's built (Prototype 25%, Feasibility 15%)

- **App:** Next.js web app (installable PWA), deployed on Vercel. Works on any phone browser, with nothing to install from an app store.
- **AI:** Google Gemini (vision + audio + text, strict JSON output).
- **Database:** Supabase (Postgres + PostGIS) holds buildings, rules, votes, sign photos and tips. The trust engine is a SQL view, mirrored in the app.
- **Every address in Singapore:** OneMap search (Singapore Land Authority). Any postal code or block opens a building page that riders can fill in.
- **Open data:** data.gov.sg live carpark availability (motorcycle lots), OneMap map tiles.
- **Voice:** the browser's built-in speech recognition and text-to-speech. No extra cost.
- **Riders stay anonymous:** no login, just a random id per phone.
- **Cost to run:** mostly free tiers. AI is pay-per-use, a fraction of a cent per tip or photo [check current Gemini pricing before quoting a number].
- **Scales:** a new building costs nothing to add, because riders create it by using it.

## 7. Evidence. Be honest: what we actually have

**We did NOT run field tests with riders, and there was no field team.** Don't claim rider testing. What we can show:
- **A working live prototype:** search, briefing, ride mode, voice tips, sign photos, votes, shared database, any Singapore address.
- **Automated QA:** 31 automated click-through checks covering double taps, going back, permission denied, AI errors, small phones and desktop. Every bug found was fixed.
- **AI accuracy check** (to do): run 10–20 **Street View screenshots of real signs** through Snap a sign and score the % of rules read correctly. Write it as **"X of Y sign rules read correctly; Z low-confidence ones flagged for the rider to check"** [FILL IN].
- **Desk time trial** (to do): for 3 buildings, time how long it takes to find the rider parking and entrance using Google Maps + Street View, versus opening the app's briefing. Present it as "about N min vs 5 s" [FILL IN].
- **Seed data:** the 4 demo buildings are **made up** and labelled "Sample" in the app. Say so if asked. Any real buildings came from Street View and our own knowledge, and are labelled by source.

## 8. Suggested deck (8–10 slides, about 3 minutes)

1. **Title:** Rider Copilot. Tagline. Team name.
2. **Problem:** the last 100 m. Photo of a confusing condo entrance (our own photo, or Street View with "Image © Google"). 3 pain points: time, fines/conflict, safety.
3. **Insight:** rules exist but aren't written down. They live in riders' heads, so let riders share them in 5 seconds, by voice.
4. **Solution:** the three moments (before accepting → arriving → after drop-off), one phone screenshot each.
5. **AI:** voice tip → structured rules → rider confirms. Show the confirm screen (audio "Heard: …" plus rule cards with % sure).
6. **Trust engine:** a rule card with source badge, date, "Changed", votes. *"The AI extracts; the rules engine decides; riders confirm."*
7. **Inclusive and safe:** EN / BM / 中文 briefings, hands-free ride mode, nearest motorcycle lots, message customer.
8. **Live demo** (or video).
9. **Feasibility:** architecture (Next.js · Gemini · Supabase · OneMap · data.gov.sg), cost, works for every SG address, no app-store install.
10. **Impact and next steps:** pilot with a rider community, condo management "publish your rules" (verified, official tier), delivery platforms showing the verdict on the order offer screen.

## 9. Demo script (about 2 min, on the live site)

**Before the demo:**
- Run `supabase/reset_demo.sql` and tap "Reset demo changes on this phone".
- Make sure the Gemini key has quota (see section 11).

**Steps:**
1. **Home:** "Where are you delivering?" Search a building by voice (tap 🎤, say the name).
2. **Before accepting:** point at the verdict line and score. "Before accepting, I already know it's strict."
3. **Building page:** tap **Play briefing**. Switch to **BM** or **中文** to show languages.
4. **Ride mode:** tap Start, then **"Demo: simulate slowing down"**, and the briefing speaks by itself.
5. **Navigate:** show that the button goes to the rider parking spot, not just the building.
6. **Add a tip:** say *"Guard say cannot leave at guardhouse, must go up, lift lobby B"*. The AI shows the transcript and 2 rules. Confirm, Save.
7. Back on the building, the rule shows **Changed** with the old rule crossed out, and the briefing is updated.
8. **Any address:** type a random postal code. It finds the building under "Anywhere in Singapore", and riders can fill it in.

**Have a backup screen recording of this exact flow**, in case of venue wifi problems or Google AI outages.

## 10. Judge Q&A prep

- **"What if a rider submits a wrong or malicious rule?"** Every rule shows its source and date. Other riders vote Wrong, and after 2+ Wrong votes outnumbering Still true it becomes **Disputed** and drops below other rules. Official or sign rules outrank rider tips. Next step: per-rider reputation.
- **"Why not just use Google Maps?"** Maps stops at the building. Nobody maps where riders may park, which gate, guard rules or lift lobbies, and those change often. We complement Maps: our Navigate buttons open Google Maps or Waze to the right spot.
- **"Why would riders contribute?"** It takes 5 seconds by voice, right after drop-off, and it helps their own community. Future: rewards from platforms or tips leaderboards.
- **"How accurate is the AI?"** Quote the accuracy check. Plus: low confidence is flagged, the rider confirms before saving, and the AI never decides which rule wins.
- **"Privacy?"**
  - No accounts or personal data, just an anonymous id per phone.
  - Photos are of signs, not people.
  - Voice tips are turned into text rules.
- **"Cost / business model?"** Pay-per-use AI is cheap per tip. Possible models: delivery platforms (fewer failed or late deliveries), condo managing agents (publish verified rules, fewer guard disputes).
- **"Does it scale beyond Singapore?"** The engine is generic. Only the address search (OneMap) and carpark data are Singapore-specific.
- **"Did you test with riders?"** Be honest: not yet, so this is the next step. We validated the build with automated tests and an AI accuracy check on real sign images.

## 11. Demo-day risks (tell the team)

- **Gemini free quota.** The free key ran out on Wed night: the app said "usage limit is used up". Before Friday:
  - turn on **billing** for the key's Google project, with a budget alert, or
  - make a new key under a new Google project, which gets a fresh free quota.

  When AI briefings fail, the app falls back to the template briefing automatically, but tips and signs need the AI.
- **Wifi:** have the backup video.
- **Sample data:** don't present the 4 sample buildings as real.
- **Street View images:** use them only in slides, marked "Image © Google".

## 12. Credits (put on the last slide or in Devpost)

- AI: Google Gemini
- Addresses and map tiles: OneMap, Singapore Land Authority
- Carpark availability: data.gov.sg (Singapore Open Data Licence)
- Database: Supabase · Hosting: Vercel
- Built with help from Claude Code
