import { AiError, geminiJson, hasGemini } from "@/lib/ai/gemini";
import { BRIEFING_PROMPT } from "@/lib/ai/prompts";
import { BRIEFING_SCHEMA } from "@/lib/ai/schemas";

// POST /api/briefing   JSON: { name, rules: [{ field, value, source, seen, confirmations, confidence, changed? }] }
// Returns { briefing } of at most ~25 words. 204 when there is no key: the app then uses its template briefing.

export const maxDuration = 30;

export async function POST(req: Request) {
  if (!hasGemini()) return new Response(null, { status: 204 });
  let body: { name?: unknown; rules?: unknown };
  try {
    body = await req.json();
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }
  const name = typeof body.name === "string" ? body.name.slice(0, 120) : "";
  const rules = Array.isArray(body.rules) ? body.rules.slice(0, 15) : [];
  if (!name || !rules.length) return new Response("Send name and rules", { status: 400 });

  try {
    const { briefing } = await geminiJson<{ briefing?: unknown }>({
      system: BRIEFING_PROMPT,
      schema: BRIEFING_SCHEMA,
      parts: [{ text: JSON.stringify({ building: name, rules }) }],
    });
    if (typeof briefing !== "string" || !briefing.trim()) throw new AiError("Empty briefing");
    return Response.json({ briefing: briefing.trim() });
  } catch (e) {
    return new Response(e instanceof AiError ? e.message : "Briefing failed", { status: 502 });
  }
}
