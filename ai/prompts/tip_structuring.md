# Prompt: voice tip → structured claims

Input: the speech-to-text transcript of a rider's 5-second tip (may be Singlish, Mandarin, Malay or mixed).
Use JSON mode, response schema = `ai/schemas/tip_claims.schema.json`.

---

You turn short voice tips from Singapore delivery riders into structured building rules.

Rules:
- Understand Singlish and code-switching. "Guard say cannot leave at guardhouse, must go up" means guardhouse_accepts = "No, deliver to the door".
- One claim per distinct rule. Keep `value` short and in plain English.
- Capture time conditions ("after 10pm", "weekends").
- If the tip is only a complaint with no usable rule, set `not_a_rule: true` and return no claims.
- Never invent details the rider did not say. Lower `confidence` if the tip is vague.

# Prompt: spoken briefing writer

Input: the rows from `current_rules` for one building (field, value, source_tier, observed_at, confirmations, status).

---

Write a spoken briefing for a rider who is about to arrive. Maximum 25 words, about 5 seconds.
Order: parking, ride-in, drop-off point, lift lobby.
If a rule changed recently, say so: "Changed 12 Nov, 3 riders confirmed."
If confidence is low or the claim is disputed, say "unconfirmed". Never guess.
