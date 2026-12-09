import { AiError, geminiJson, hasGemini } from "@/lib/ai/gemini";
import { BRIEFING_PROMPT } from "@/lib/ai/prompts";
import { BRIEFING_SCHEMA } from "@/lib/ai/schemas";
import { isLang, LANGS } from "@/lib/lang";

// POST /api/briefing   JSON: { name, lang?: "en" | "ms" | "zh", rules: [{ field, value, source, seen, confirmations, confidence, changed? }] }
// Returns { briefing } of at most ~25 words. 204 when there is no key: the app then uses its template briefing.

export const maxDuration = 30;

// Save Gemini quota for tips and signs, which matter more than the briefing wording:
// - the same rules get the same briefing, so reuse it (per server instance, newest 300 kept)
// - after a quota error, skip AI briefings for 2 minutes; the app shows its template briefing instead
const cache = new Map<string, string>();
let pausedUntil = 0;

export async function POST(req: Request) {
  if (!hasGemini()) return new Response(null, { status: 204 });
  let body: { name?: unknown; rules?: unknown; lang?: unknown };
  try {
    body = await req.json();
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }
  const name = typeof body.name === "string" ? body.name.slice(0, 120) : "";
  const rules = Array.isArray(body.rules) ? body.rules.slice(0, 15) : [];
  if (!name || !rules.length) return new Response("Send name and rules", { status: 400 });
  // Language of the briefing (English if missing or unknown)
  const lang = isLang(body.lang) ? body.lang : "en";
  const languageRule =
    lang === "en"
      ? ""
      : `\n- Write the briefing in ${LANGS[lang].aiName}. ${LANGS[lang].lengthRule}. ` +
        "Keep building names, block numbers and gate or lobby letters exactly as they are.";

  const cacheKey = JSON.stringify({ name, lang, rules });
  const cached = cache.get(cacheKey);
  if (cached) return Response.json({ briefing: cached });
  if (Date.now() < pausedUntil) return new Response(null, { status: 204 });

  try {
    const { briefing } = await geminiJson<{ briefing?: unknown }>({
      system: BRIEFING_PROMPT + languageRule,
      schema: BRIEFING_SCHEMA,
      parts: [{ text: JSON.stringify({ building: name, rules }) }],
    });
    if (typeof briefing !== "string" || !briefing.trim()) throw new AiError("Empty briefing");
    if (cache.size >= 300) cache.delete(cache.keys().next().value!);
    cache.set(cacheKey, briefing.trim());
    return Response.json({ briefing: briefing.trim() });
  } catch (e) {
    if (e instanceof AiError && /quota|usage limit/i.test(e.message)) pausedUntil = Date.now() + 2 * 60 * 1000;
    return new Response(e instanceof AiError ? e.message : "Briefing failed", { status: 502 });
  }
}
