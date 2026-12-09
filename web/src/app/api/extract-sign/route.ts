import { AiError, geminiJson, hasGemini, inline } from "@/lib/ai/gemini";
import { SIGN_PROMPT } from "@/lib/ai/prompts";
import { cleanSign, SIGN_SCHEMA } from "@/lib/ai/schemas";
import { MOCK_SIGN } from "@/lib/ai/mocks";

// POST /api/extract-sign   form-data: image (jpeg), building_id
// Returns SignExtraction (ai/schemas/sign_extraction.schema.json). Without GEMINI_API_KEY: a fixed mock.

export const maxDuration = 30;
const MAX_BYTES = 8 * 1024 * 1024;

export async function POST(req: Request) {
  const form = await req.formData();
  const image = form.get("image");
  if (!(image instanceof Blob) || image.size === 0) return new Response("No image uploaded", { status: 400 });
  if (image.size > MAX_BYTES) return new Response("Photo too large (max 8 MB)", { status: 413 });

  if (!hasGemini()) {
    await new Promise((r) => setTimeout(r, 900));
    return Response.json(MOCK_SIGN);
  }

  try {
    const raw = await geminiJson<Record<string, unknown>>({
      system: SIGN_PROMPT,
      schema: SIGN_SCHEMA,
      parts: [
        { text: "Read this sign and extract the rider rules." },
        inline(await image.arrayBuffer(), image.type || "image/jpeg"),
      ],
    });
    return Response.json(cleanSign(raw));
  } catch (e) {
    // JSON with a reason code: the phone shows a friendly message and lets the rider type the rule instead
    const err = e instanceof AiError ? e : new AiError("Couldn't read the sign");
    if (!(e instanceof AiError)) console.error("[extract-sign]", e);
    return Response.json({ error: err.code, message: err.message }, { status: 502 });
  }
}
