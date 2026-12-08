import { GoogleGenAI, type Part } from "@google/genai";

// Server-only Gemini helper. Never import this from a "use client" file: the key must stay on the server.
// Uses models.generateContent with a JSON schema, so the model can only answer in our shapes.

export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-flash-latest";

export function hasGemini() {
  return !!process.env.GEMINI_API_KEY;
}

let client: GoogleGenAI | null = null;
function ai() {
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
}

export class AiError extends Error {}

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
    const res = await ai().models.generateContent({
      model: GEMINI_MODEL,
      contents: [{ role: "user", parts }],
      config: {
        systemInstruction: system,
        responseMimeType: "application/json",
        responseJsonSchema: schema,
        temperature: 0.2,
      },
    });
    text = res.text;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[gemini]", msg);
    throw new AiError(
      /api key|permission|401|403/i.test(msg)
        ? "The AI key was rejected. Check GEMINI_API_KEY."
        : /quota|429|rate/i.test(msg)
          ? "The AI is busy (rate limit). Try again in a minute."
          : /not found|404/i.test(msg)
            ? `AI model "${GEMINI_MODEL}" not found. Set GEMINI_MODEL (run npm run ai:check).`
            : "The AI request failed. Try again.",
    );
  }
  if (!text) throw new AiError("The AI returned nothing (the photo or audio may have been blocked). Try again.");
  try {
    return JSON.parse(text) as T;
  } catch {
    console.error("[gemini] not JSON:", text.slice(0, 300));
    throw new AiError("The AI answer was garbled. Try again.");
  }
}
