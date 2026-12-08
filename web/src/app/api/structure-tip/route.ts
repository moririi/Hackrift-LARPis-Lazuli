import type { Field, TipClaims } from "@/lib/types";

// POST /api/structure-tip   form-data: audio (webm/mp4) and/or text, building_id
// Returns TipClaims (ai/schemas/tip_claims.schema.json) plus `transcript`.
//
// AI teammate: replace the MOCK below.
//   1. audio -> transcript: Gemini accepts audio directly (or MERaLiON if the key is ready)
//   2. transcript -> claims: prompt = ai/prompts/tip_structuring.md, schema = ai/schemas/tip_claims.schema.json
//   Keep the response shape and drop `mock`.

const KEYWORDS: [RegExp, Field][] = [
  [/guard/i, "guardhouse_accepts"],
  [/lift|lobby/i, "lift_lobby"],
  [/park|lot/i, "parking"],
  [/ride in|ride inside|riding/i, "ride_in"],
  [/gate/i, "gate"],
  [/locker/i, "lockers"],
  [/register|intercom|qr/i, "access_steps"],
];

export async function POST(req: Request) {
  const form = await req.formData();
  const text = String(form.get("text") ?? "").trim();
  const audio = form.get("audio");
  if (!text && !(audio instanceof Blob && audio.size > 0)) {
    return new Response("Send audio or text", { status: 400 });
  }

  await new Promise((r) => setTimeout(r, 900));

  if (!text) {
    // audio path: pretend we transcribed it
    const MOCK: TipClaims = {
      transcript: "Guard say cannot leave at guardhouse, must go up",
      language: "en",
      claims: [{ field: "guardhouse_accepts", value: "Guardhouse won't hold orders. Deliver to the door", confidence: 0.85 }],
      mock: true,
    };
    return Response.json(MOCK);
  }

  const field = KEYWORDS.find(([re]) => re.test(text))?.[1];
  const result: TipClaims = {
    transcript: text,
    language: "en",
    claims: field ? [{ field, value: text, confidence: 0.6 }] : [],
    not_a_rule: !field,
    mock: true,
  };
  return Response.json(result);
}
