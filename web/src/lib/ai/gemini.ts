import { GoogleGenAI, type Part } from "@google/genai";

// Server-only Gemini helper. Never import this from a "use client" file: the key must stay on the server.
// Uses models.generateContent with a JSON schema, so the model can only answer in our shapes.

// Values pasted into a dashboard often pick up spaces, quotes or a copied "# comment": strip them.
const clean = (v?: string) => (v ?? "").split(" #")[0].trim().replace(/^["']|["']$/g, "").trim();

const API_KEY = clean(process.env.GEMINI_API_KEY);
export const GEMINI_MODEL = clean(process.env.GEMINI_MODEL) || "gemini-3.8-flash";

export function hasGemini() {
  return !!API_KEY;
}

let client: GoogleGenAI | null = null;
function ai() {
  client ??= new GoogleGenAI({ apiKey: API_KEY });
  return client;
}

/**
 * `strict`: enforce the schema with responseJsonSchema.
 * Otherwise a bare request (instructions + schema in the prompt) that any model / API version accepts:
 * the fallback when a request option is rejected.
 */
async function generate(system: string, parts: Part[], schema: object, strict: boolean) {
  const res = strict
    ? await ai().models.generateContent({
        model: GEMINI_MODEL,
        contents: [{ role: "user", parts }],
        config: {
          systemInstruction: system,
          responseMimeType: "application/json",
          responseJsonSchema: schema,
          temperature: 0.2,
        },
      })
    : await ai().models.generateContent({
        model: GEMINI_MODEL,
        contents: [
          {
            role: "user",
            parts: [
              { text: `${system}\n\nAnswer with ONLY a JSON object matching this JSON Schema:\n${JSON.stringify(schema)}` },
              ...parts,
            ],
          },
        ],
        config: { temperature: 0.2 },
      });
  return res.text;
}

export class AiError extends Error {}

/** A short, readable reason from an error message, shown on screen so problems can be diagnosed from the phone. */
function short(msg: string) {
  const m = msg.match(/"message":\s*"([^"]+)"/);
  return (m?.[1] ?? msg).replace(/\s+/g, " ").slice(0, 140);
}

export function inline(data: ArrayBuffer, mimeType: string): Part {
  return { inlineData: { data: Buffer.from(data).toString("base64"), mimeType } };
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
  let text: string | undefined;
  try {
    try {
      text = await generate(system, parts, schema, true);
    } catch (e) {
      // Some models reject parts of a response schema (400 INVALID_ARGUMENT). Retry once with the
      // schema in the prompt instead; cleanSign / cleanTip tidy whatever comes back.
      const msg = e instanceof Error ? e.message : String(e);
      if (!/400|INVALID_ARGUMENT|schema/i.test(msg) || /api key/i.test(msg)) throw e;
      console.error("[gemini] schema rejected, retrying without it:", msg.slice(0, 500));
      text = await generate(system, parts, schema, false);
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[gemini]", GEMINI_MODEL, msg);
    throw new AiError(
      /api key|permission|401|403/i.test(msg)
        ? "The AI key was rejected. Check GEMINI_API_KEY."
        : /quota|429|rate/i.test(msg)
          ? "The AI is busy (rate limit). Try again in a minute."
          : /not found|404/i.test(msg)
            ? `AI model "${GEMINI_MODEL}" not found. Set GEMINI_MODEL (run npm run ai:check).`
            : `The AI request failed (${short(msg)}). Try again.`,
    );
  }
  if (!text) throw new AiError("The AI returned nothing (the photo or audio may have been blocked). Try again.");
  try {
    return JSON.parse(text.replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, "")) as T;
  } catch {
    console.error("[gemini] not JSON:", text.slice(0, 300));
    throw new AiError("The AI answer was garbled. Try again.");
  }
}
