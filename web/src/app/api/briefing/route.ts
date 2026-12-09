import { AiError, geminiJson, hasGemini } from "@/lib/ai/gemini";
import { BRIEFING_PROMPT } from "@/lib/ai/prompts";
import { BRIEFING_SCHEMA } from "@/lib/ai/schemas";
import { isLang, LANGS } from "@/lib/lang";

// GET /api/briefing?q=<JSON>   (POST with the same JSON as the body also works)
// JSON: { name, lang?: "en" | "ms" | "zh", rules: [{ field, value, source, confidence, status, changed_from?, changed_on? }] }
// Returns { briefing } of at most ~25 words. 204 when there is no key: the app then uses its template briefing.

export const maxDuration = 30;

// Save Gemini quota for tips and signs, which matter more than the briefing wording:
// - the same rules get the same briefing: a GET answer is cached by Vercel's CDN for a week, shared by
//   every rider and kept across cold starts (the request only holds what the rules say, so it can't go stale)
// - and reused per server instance too (newest 300 kept), for POST and for CDN misses
// - after a quota error, skip AI briefings for 2 minutes; the app shows its template briefing instead
const cache = new Map<string, string>();
let pausedUntil = 0;

type Body = { name?: unknown; rules?: unknown; lang?: unknown };

// Only a real briefing may be cached: a 204 or an error must be retried later, not served for a week
const CACHED = {
  "Cache-Control": "public, max-age=0, s-maxage=604800, stale-while-revalidate=86400",
  "CDN-Cache-Control": "public, s-maxage=604800, stale-while-revalidate=86400",
};
const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q");
  let body: Body;
  try {
    body = JSON.parse(q ?? "");
  } catch {
    return new Response("Bad JSON", { status: 400, headers: NO_STORE });
  }
  return briefingFor(body, CACHED);
}

export async function POST(req: Request) {
  let body: Body;
  try {
    body = await req.json();
  } catch {
    return new Response("Bad JSON", { status: 400 });
  }
  return briefingFor(body, NO_STORE);
}

async function briefingFor(body: Body, okHeaders: Record<string, string>) {
  if (!hasGemini()) return new Response(null, { status: 204, headers: NO_STORE });
  if (!body || typeof body !== "object") return new Response("Bad JSON", { status: 400, headers: NO_STORE });
  const name = typeof body.name === "string" ? body.name.slice(0, 120) : "";
  const rules = Array.isArray(body.rules) ? body.rules.slice(0, 15) : [];
  if (!name || !rules.length) return new Response("Send name and rules", { status: 400, headers: NO_STORE });
  // Language of the briefing (English if missing or unknown)
  const lang = isLang(body.lang) ? body.lang : "en";
  const languageRule =
    lang === "en"
      ? ""
      : `\n- Write the briefing in ${LANGS[lang].aiName}. ${LANGS[lang].lengthRule}. ` +
        "Keep building names, block numbers and gate or lobby letters exactly as they are.";

  const cacheKey = JSON.stringify({ name, lang, rules });
  const cached = cache.get(cacheKey);
  if (cached) return Response.json({ briefing: cached }, { headers: okHeaders });
  if (Date.now() < pausedUntil) return new Response(null, { status: 204, headers: NO_STORE });

  try {
    const { briefing } = await geminiJson<{ briefing?: unknown }>({
      system: BRIEFING_PROMPT + languageRule,
      schema: BRIEFING_SCHEMA,
      parts: [{ text: JSON.stringify({ building: name, rules }) }],
    });
    if (typeof briefing !== "string" || !briefing.trim()) throw new AiError("Empty briefing");
    if (cache.size >= 300) cache.delete(cache.keys().next().value!);
    cache.set(cacheKey, briefing.trim());
    return Response.json({ briefing: briefing.trim() }, { headers: okHeaders });
  } catch (e) {
    if (e instanceof AiError && e.code === "quota") pausedUntil = Date.now() + 2 * 60 * 1000;
    return new Response(e instanceof AiError ? e.message : "Briefing failed", { status: 502, headers: NO_STORE });
  }
}
