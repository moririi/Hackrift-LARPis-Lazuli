import { AiError, geminiJson, hasGemini, inline } from "@/lib/ai/gemini";
import { TIP_PROMPT } from "@/lib/ai/prompts";
import { cleanTip, TIP_SCHEMA } from "@/lib/ai/schemas";
import { mockTip } from "@/lib/ai/mocks";

// POST /api/structure-tip   form-data: audio (wav, ~5 s) and/or text, building_id
// One Gemini call does both: speech-to-text and turning the tip into claims (ai/schemas/tip_claims.schema.json).
// Without GEMINI_API_KEY: a mock.

export const maxDuration = 30;
const MAX_BYTES = 4 * 1024 * 1024;

export async function POST(req: Request) {
  const form = await req.formData();
  const text = String(form.get("text") ?? "").trim().slice(0, 500);
  const audio = form.get("audio");
  const hasAudio = audio instanceof Blob && audio.size > 0;
  if (!text && !hasAudio) return new Response("Send audio or text", { status: 400 });
  if (hasAudio && audio.size > MAX_BYTES) return new Response("Recording too long", { status: 413 });

  if (!hasGemini()) {
    await new Promise((r) => setTimeout(r, 900));
    return Response.json(mockTip(text));
  }

  try {
    const raw = await geminiJson<Record<string, unknown>>({
      system: TIP_PROMPT,
      schema: TIP_SCHEMA,
      parts: hasAudio
        ? [{ text: "Here is the rider's voice tip." }, inline(await audio.arrayBuffer(), audio.type || "audio/wav")]
        : [{ text: `Rider's tip: ${text}` }],
    });
    const tip = cleanTip(raw);
    if (!hasAudio) tip.transcript = text;
    return Response.json(tip);
  } catch (e) {
    // JSON with a reason code: the phone shows a friendly message and lets the rider type the rule instead
    const err = e instanceof AiError ? e : new AiError("Couldn't process the tip");
    if (!(e instanceof AiError)) console.error("[structure-tip]", e);
    return Response.json({ error: err.code, message: err.message }, { status: 502 });
  }
}
