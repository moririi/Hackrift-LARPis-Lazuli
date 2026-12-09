import { GoogleGenAI, ThinkingLevel, type Part } from "@google/genai";

// Server-only Gemini helper. Never import this from a "use client" file: the key must stay on the server.
// Uses models.generateContent with a JSON schema, so the model can only answer in our shapes.
// Resilient on purpose: if a model is busy (Google returns 503 "high demand" / 429), the next model in
// GEMINI_FALLBACK_MODELS is tried, so a demo never depends on one model being free.

// Values pasted into a dashboard often pick up spaces, quotes or a copied "# comment": strip them.
const clean = (v?: string) => (v ?? "").split(" #")[0].trim().replace(/^["']|["']$/g, "").trim();

const API_KEY = clean(process.env.GEMINI_API_KEY);
export const GEMINI_MODEL = clean(process.env.GEMINI_MODEL) || "gemini-3.8-flash";
const FALLBACKS = (clean(process.env.GEMINI_FALLBACK_MODELS) || "gemini-3.7-flash,gemini-3.5-flash")
  .split(",")
  .map((m) => m.trim())
  .filter(Boolean);
const MODELS = [GEMINI_MODEL, ...FALLBACKS.filter((m) => m !== GEMINI_MODEL)];

const BUDGET_MS = 25_000; // the API routes allow 30 s
// The main model gets most of the budget (a slow answer beats none); a fallback gets what is left
const FIRST_ATTEMPT_MS = 18_000;
const ATTEMPT_MS = 12_000;

export function hasGemini() {
  return !!API_KEY;
}

let client: GoogleGenAI | null = null;
function ai() {
  client ??= new GoogleGenAI({ apiKey: API_KEY });
  return client;
}

/**
 * Why the AI failed. The API routes send this to the phone, which shows a friendly message in the
 * rider's language and offers to type the rule instead (never Google's raw error text).
 */
export type AiErrorCode = "key" | "model" | "quota" | "busy" | "blocked" | "garbled" | "failed";

export class AiError extends Error {
  code: AiErrorCode;
  constructor(message: string, code: AiErrorCode = "failed") {
    super(message); // detailed message: for the server log and the API response, not shown to riders
    this.code = code;
  }
}

export function inline(data: ArrayBuffer, mimeType: string): Part {
  return { inlineData: { data: Buffer.from(data).toString("base64"), mimeType } };
}

const KEY_REJECTED = /api key|permission|401|403/i;
const QUOTA = /429|resource_exhausted|quota|rate limit/i;
const BUSY = /503|unavailable|overloaded|high demand|429|resource_exhausted|quota|rate limit|500|internal|timeout|timed out|abort|fetch failed|ECONNRESET/i;
const MISSING = /404|not found/i;
const BAD_REQUEST = /400|invalid_argument|schema/i;

const errText = (e: unknown) => (e instanceof Error ? `${e.name}: ${e.message}` : String(e));

/** A short, readable reason from an error message, shown on screen so problems can be diagnosed from the phone. */
function short(msg: string) {
  const m = msg.match(/"message":\s*"([^"]+)"/);
  return (m?.[1] ?? msg).replace(/\s+/g, " ").slice(0, 140);
}

/**
 * `strict`: enforce the schema with responseJsonSchema.
 * Otherwise a bare request (instructions + schema in the prompt) that any model / API version accepts:
 * the fallback when a request option is rejected.
 */
async function generate(model: string, system: string, parts: Part[], schema: object, strict: boolean, ms: number) {
  const abortSignal = AbortSignal.timeout(ms);
  const res = strict
    ? await ai().models.generateContent({
        model,
        contents: [{ role: "user", parts }],
        config: {
          systemInstruction: system,
          responseMimeType: "application/json",
          responseJsonSchema: schema,
          temperature: 0.2,
          // Extracting a rule needs little reasoning; low thinking answers in seconds instead of timing out.
          // A model that rejects this gets the bare request below (400 -> retry without options).
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          abortSignal,
        },
      })
    : await ai().models.generateContent({
        model,
        contents: [
          {
            role: "user",
            parts: [
              { text: `${system}\n\nAnswer with ONLY a JSON object matching this JSON Schema:\n${JSON.stringify(schema)}` },
              ...parts,
            ],
          },
        ],
        config: { temperature: 0.2, abortSignal },
      });
  return res.text;
}

/** One model: strict schema first; if the request itself is rejected (400), once more without it. */
async function tryModel(model: string, system: string, parts: Part[], schema: object, ms: number) {
  try {
    return await generate(model, system, parts, schema, true, ms);
  } catch (e) {
    const msg = errText(e);
    if (!BAD_REQUEST.test(msg) || KEY_REJECTED.test(msg)) throw e;
    console.error(`[gemini] ${model} rejected the request, retrying without the schema:`, msg.slice(0, 500));
    return await generate(model, system, parts, schema, false, ms);
  }
}

/** Ask Gemini for JSON that matches `schema`. Throws AiError with a readable message. */
export async function geminiJson<T>({
  system,
  parts,
  schema,
}: {
  system: string;
  parts: Part[];
  schema: object;
}): Promise<T> {
  const deadline = Date.now() + BUDGET_MS;
  let text: string | undefined;
  let lastError = "";
  let allMissing = true;
  let quotaHit = false;

  for (const model of MODELS) {
    const left = deadline - Date.now();
    if (left < 2_000) break;
    try {
      text = await tryModel(model, system, parts, schema, Math.min(model === MODELS[0] ? FIRST_ATTEMPT_MS : ATTEMPT_MS, left));
      if (model !== GEMINI_MODEL) console.warn(`[gemini] answered by fallback model ${model}`);
      break;
    } catch (e) {
      lastError = errText(e);
      console.error(`[gemini] ${model} failed:`, lastError.slice(0, 500));
      if (KEY_REJECTED.test(lastError)) throw new AiError("The AI key was rejected. Check GEMINI_API_KEY.", "key");
      if (!MISSING.test(lastError)) allMissing = false;
      if (QUOTA.test(lastError)) quotaHit = true;
      if (!BUSY.test(lastError) && !MISSING.test(lastError)) {
        throw new AiError(`The AI request failed (${short(lastError)}). Try again.`, "failed");
      }
      // busy / rate-limited / unknown model: try the next one
    }
  }

  if (text === undefined) {
    if (lastError && allMissing) {
      throw new AiError(`AI model "${GEMINI_MODEL}" not found. Set GEMINI_MODEL (run npm run ai:check).`, "model");
    }
    if (quotaHit) {
      throw new AiError(
        `The AI's usage limit is used up for now (Google quota: ${short(lastError)}). Wait a minute and try again; if it keeps happening, the daily free limit is reached.`,
        "quota",
      );
    }
    throw new AiError(`The AI is very busy right now (${short(lastError)}). Try again in a minute, or type the tip.`, "busy");
  }
  if (!text) throw new AiError("The AI returned nothing (the photo or audio may have been blocked). Try again.", "blocked");
  try {
    return JSON.parse(text.replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, "")) as T;
  } catch {
    console.error("[gemini] not JSON:", text.slice(0, 300));
    throw new AiError("The AI answer was garbled. Try again.", "garbled");
  }
}
